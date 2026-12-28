/**
 * Descarga del video en MP4, hecha en el navegador (WebCodecs): nada se sube a ningún servidor.
 * Dibuja cuadro por cuadro, así que el archivo sale fluido aunque el equipo sea lento.
 */
import { BEAT, DROP, planScenes, towerTimes, type ShowcaseData } from './data'
import { createShowcase, SIZES, type ShowcaseFormat, type ShowcasePhoto } from './index'

export const FPS = 30
const AUDIO = '/video/audio-v3/'
export const UNSUPPORTED = 'Este navegador no puede crear el MP4. Prueba con la última versión de Chrome, Edge o Safari.'

export interface Cue { sound: 'golpe' | 'paso' | 'nota' | 'subida'; at: number; gain: number; /** Semitonos. */ pitch?: number }

/** Escala de la pista (mi menor pentatónica), desde la altura original de la nota. */
const SCALE = [-9, -6, -4, -2, 1, 3, 6, 8, 10, 13]

/** Efectos en cada golpe del guion: cada corte tiene su paso, cada torre su nota. */
export function cues(data: ShowcaseData): Cue[] {
  const { scenes } = planScenes(data), out: Cue[] = [{ sound: 'golpe', at: 0, gain: 0.55 }]
  for (const [i, s] of scenes.entries()) {
    if (s.id === 'shot' && i) out.push({ sound: 'paso', at: s.start, gain: 0.5 })
    if (s.start === DROP) out.push({ sound: 'subida', at: DROP, gain: 0.4 }, { sound: 'golpe', at: DROP, gain: 0.8 })
    if (s.id === 'market') out.push({ sound: 'paso', at: s.start, gain: 0.5 }, { sound: 'nota', at: s.start + BEAT * 2, gain: 0.3 })
    if (s.id === 'compare') {
      const times = towerTimes(data)
      times.forEach((at, k) => out.push({ sound: 'nota', at: s.start + at, gain: 0.26, pitch: SCALE[Math.floor((k * SCALE.length) / Math.max(SCALE.length, times.length))] }))
      out.push({ sound: 'paso', at: s.start + (s.end - s.start) * 0.6, gain: 0.45 })
    }
    if (s.id === 'number') out.push({ sound: 'golpe', at: s.start, gain: 0.6 })
    if (s.id === 'stats') out.push({ sound: 'paso', at: s.start, gain: 0.45 })
    if (s.id === 'verdict') out.push({ sound: 'subida', at: s.start, gain: 0.3 }, { sound: 'golpe', at: s.start, gain: 0.8 })
    if (s.id === 'outro') out.push({ sound: 'paso', at: s.start, gain: 0.5 }, { sound: 'golpe', at: s.start, gain: 0.5 })
  }
  return out
}

/** Dónde está el instante que cae en el pulso dentro de cada sonido: el paso y la subida llegan a él, no salen de él. */
const PEAK = { golpe: 0.03, paso: 0.4, nota: 0.01, subida: 0 }

/** Música y efectos. Si el video es más corto, la pista saltea compases enteros con un cruce breve para terminar igual, en el golpe final. */
export async function soundtrack(data: ShowcaseData): Promise<AudioBuffer> {
  const { duration, skip } = planScenes(data)
  const rate = 48000
  const ctx = new OfflineAudioContext(2, Math.ceil(duration * rate), rate)
  const load = async (name: string) => {
    const res = await fetch(`${AUDIO}${name}.mp3`)
    if (!res.ok) throw new Error('No se pudo cargar la música.')
    return ctx.decodeAudioData(await res.arrayBuffer())
  }
  const [track, golpe, paso, nota, subida] = await Promise.all(['musica', 'golpe', 'paso', 'nota', 'subida'].map(load))
  const sounds = { golpe, paso, nota, subida }
  // Techo suave: los golpes suman presencia sin saturar.
  const limit = ctx.createDynamicsCompressor(), master = ctx.createGain()
  limit.threshold.value = -5; limit.knee.value = 4; limit.ratio.value = 16; limit.attack.value = 0.002; limit.release.value = 0.14
  master.gain.value = 0.8
  limit.connect(master).connect(ctx.destination)

  const play = (at: number, from: number, until: number) => {
    const src = ctx.createBufferSource(), gain = ctx.createGain(), X = 0.03
    src.buffer = track
    src.connect(gain).connect(limit)
    gain.gain.setValueAtTime(at ? 0 : 1, 0)
    if (at) { gain.gain.setValueAtTime(0, at - X); gain.gain.linearRampToValueAtTime(1, at) }
    gain.gain.setValueAtTime(1, until - X)
    gain.gain.linearRampToValueAtTime(0, until)
    src.start(Math.max(0, at - X), at ? from - X : from)
    src.stop(until)
  }
  if (skip) { play(0, 0, skip.at); play(skip.at, skip.to, duration) } else play(0, 0, duration)

  for (const c of cues(data)) {
    const src = ctx.createBufferSource(), gain = ctx.createGain(), pan = ctx.createStereoPanner()
    src.buffer = sounds[c.sound]
    src.playbackRate.value = 2 ** ((c.pitch ?? 0) / 12)
    gain.gain.value = c.gain
    pan.pan.value = c.sound === 'nota' && c.pitch !== undefined ? ((c.pitch - 2) / 11) * 0.6 : 0
    src.connect(gain).connect(pan).connect(limit)
    const start = c.at - (c.sound === 'subida' ? src.buffer.duration : PEAK[c.sound])
    if (start >= 0) src.start(start); else src.start(0, -start)
  }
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
