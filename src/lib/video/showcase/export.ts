/**
 * Descarga del video en MP4, hecha en el navegador (WebCodecs): nada se sube a ningún servidor.
 * Dibuja cuadro por cuadro, así que el archivo sale fluido aunque el equipo sea lento.
 */
import { planScenes, type ShowcaseData } from './data'
import { createShowcase, SIZES, type ShowcaseFormat, type ShowcasePhoto } from './index'

export const FPS = 30
const TRACK = '/video/analisis-3d.mp3'
export const UNSUPPORTED = 'Este navegador no puede crear el MP4. Prueba con la última versión de Chrome, Edge o Safari.'

/** La pista del video. Si el video es más corto, saltea compases enteros con un cruce breve para terminar igual, en el golpe final. */
export async function soundtrack(data: ShowcaseData): Promise<AudioBuffer> {
  const { duration, skip } = planScenes(data)
  const rate = 48000
  const res = await fetch(TRACK)
  if (!res.ok) throw new Error('No se pudo cargar la música.')
  const ctx = new OfflineAudioContext(2, Math.ceil(duration * rate), rate)
  const track = await ctx.decodeAudioData(await res.arrayBuffer())
  const play = (at: number, from: number, until: number) => {
    const src = ctx.createBufferSource(), gain = ctx.createGain(), X = 0.03
    src.buffer = track
    src.connect(gain).connect(ctx.destination)
    gain.gain.setValueAtTime(at ? 0 : 1, 0)
    if (at) { gain.gain.setValueAtTime(0, at - X); gain.gain.linearRampToValueAtTime(1, at) }
    gain.gain.setValueAtTime(1, until - X)
    gain.gain.linearRampToValueAtTime(0, until)
    src.start(Math.max(0, at - X), at ? from - X : from)
    src.stop(until)
  }
  if (skip) { play(0, 0, skip.at); play(skip.at, skip.to, duration) } else play(0, 0, duration)
  return ctx.startRendering()
}

export interface ExportOptions { format: ShowcaseFormat; music: boolean; photos?: ShowcasePhoto[]; font?: string; onProgress?: (p: number) => void; signal?: AbortSignal }

export async function exportShowcase(data: ShowcaseData, o: ExportOptions): Promise<Blob> {
  if (typeof VideoEncoder === 'undefined') throw new Error(UNSUPPORTED)
  const mb = await import('mediabunny')
  const [width, height] = SIZES[o.format]
  const quality = new mb.Quality('medium')
  // H.264 primero: es el que abre en cualquier celular y en WhatsApp.
  const codec = await mb.getFirstEncodableVideoCodec(['avc', 'hevc', 'vp9', 'av1'], { width, height, quality })
  if (!codec) throw new Error(UNSUPPORTED)
  const audioCodec = o.music ? await mb.getFirstEncodableAudioCodec(['aac', 'opus'], { numberOfChannels: 2, sampleRate: 48000, quality }) : null

  const video = await createShowcase(data, o.format, { font: o.font, photos: o.photos })
  const target = new mb.BufferTarget()
  const output = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: 'in-memory' }), target })
  try {
    const frames = new mb.CanvasSource(video.canvas, { codec, quality })
    output.addVideoTrack(frames, { frameRate: FPS })
    const sound = audioCodec ? new mb.AudioBufferSource({ codec: audioCodec, quality }) : null
    if (sound) output.addAudioTrack(sound)
    await output.start()
    if (sound) await sound.add(await soundtrack(data))
    const total = Math.round(video.duration * FPS)
    for (let i = 0; i < total; i++) {
      o.signal?.throwIfAborted()
      video.draw(i / FPS)
      await frames.add(i / FPS, 1 / FPS)
      o.onProgress?.((i + 1) / total)
      // Deja respirar a la página para que la barra avance y «Cancelar» responda.
      if (i % 5 === 0) await new Promise(r => setTimeout(r))
    }
    await output.finalize()
    return new Blob([target.buffer!], { type: 'video/mp4' })
  } catch (e) {
    if (output.state !== 'finalized') await output.cancel().catch(() => {})
    throw e
  } finally {
    video.dispose()
  }
}
