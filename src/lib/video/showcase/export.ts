/**
 * Descarga del video en MP4, hecha en el navegador (WebCodecs): nada se sube a ningún servidor.
 * Dibuja cuadro por cuadro, así que el archivo sale fluido aunque el equipo sea lento.
 */
import { MUSIC_STYLES, buildEvents, playEvents } from '@/lib/video/music'
import type { ShowcaseData } from './data'
import { createShowcase, SIZES, type ShowcaseFormat } from './index'

export const FPS = 30
/** El sintetizador está pensado como fondo de una voz; acá la música va sola. */
const LEVEL = 2.4
export const UNSUPPORTED = 'Este navegador no puede crear el MP4. Prueba con la última versión de Chrome, Edge o Safari.'

/** Música propia de VARA (sintetizada, sin derechos de terceros), con entrada y salida suaves. */
export async function soundtrack(seconds: number): Promise<AudioBuffer> {
  const rate = 48000
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate)
  const out = ctx.createGain()
  out.gain.setValueAtTime(0, 0)
  out.gain.linearRampToValueAtTime(LEVEL, 0.8)
  out.gain.setValueAtTime(LEVEL, Math.max(0.8, seconds - 1.6))
  out.gain.linearRampToValueAtTime(0, seconds)
  out.connect(ctx.destination)
  playEvents(ctx, out, buildEvents(MUSIC_STYLES.find(s => s.id === 'moderna')!, seconds), 0)
  return ctx.startRendering()
}

export interface ExportOptions { format: ShowcaseFormat; music: boolean; font?: string; onProgress?: (p: number) => void; signal?: AbortSignal }

export async function exportShowcase(data: ShowcaseData, o: ExportOptions): Promise<Blob> {
  if (typeof VideoEncoder === 'undefined') throw new Error(UNSUPPORTED)
  const mb = await import('mediabunny')
  const [width, height] = SIZES[o.format]
  const quality = new mb.Quality('medium')
  // H.264 primero: es el que abre en cualquier celular y en WhatsApp.
  const codec = await mb.getFirstEncodableVideoCodec(['avc', 'hevc', 'vp9', 'av1'], { width, height, quality })
  if (!codec) throw new Error(UNSUPPORTED)
  const audioCodec = o.music ? await mb.getFirstEncodableAudioCodec(['aac', 'opus'], { numberOfChannels: 2, sampleRate: 48000, quality }) : null

  const video = await createShowcase(data, o.format, { font: o.font })
  const target = new mb.BufferTarget()
  const output = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: 'in-memory' }), target })
  try {
    const frames = new mb.CanvasSource(video.canvas, { codec, quality })
    output.addVideoTrack(frames, { frameRate: FPS })
    const sound = audioCodec ? new mb.AudioBufferSource({ codec: audioCodec, quality }) : null
    if (sound) output.addAudioTrack(sound)
    await output.start()
    if (sound) await sound.add(await soundtrack(video.duration))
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
