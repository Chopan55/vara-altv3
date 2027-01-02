/** Reproductor del video 3D: junta escena y textos en un solo canvas, listo para mostrar o exportar. Se carga a demanda. */
import { planScenes, type ShowcaseData } from './data'
import { Overlay } from './overlay'
import type { ShowcasePhoto } from './photo'
import { ShowcaseScene } from './scene'

export type { ShowcasePhoto } from './photo'
export type ShowcaseFormat = 'vertical' | 'horizontal'
export const SIZES: Record<ShowcaseFormat, [number, number]> = { vertical: [1080, 1920], horizontal: [1920, 1080] }

export interface ShowcaseRenderer { canvas: HTMLCanvasElement; duration: number; draw(t: number): void; dispose(): void }
export interface ShowcaseOptions { photos?: ShowcasePhoto[]; scale?: number; canvas?: HTMLCanvasElement; font?: string }

/** `scale` achica la imagen sin cambiar la composición (vista previa liviana en el celular). */
export async function createShowcase(data: ShowcaseData, format: ShowcaseFormat, opts: ShowcaseOptions = {}): Promise<ShowcaseRenderer> {
  // Los códecs piden medidas pares.
  const [w, h] = SIZES[format].map(n => Math.round((n * (opts.scale ?? 1)) / 2) * 2)
  const canvas = opts.canvas ?? document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) throw new Error('No se pudo preparar el video.')
  const font = opts.font ?? getComputedStyle(document.body).fontFamily
  await Promise.all([600, 700, 800, 900].map(x => document.fonts.load(`${x} 40px ${font}`, 'Áñ0'))).catch(() => {})
  const scene = new ShowcaseScene(data, w, h, opts.photos ?? [], font)
  const overlay = new Overlay(ctx, data, w, h, font, !scene.hasPhotos)
  return {
    canvas,
    duration: planScenes(data).duration,
    draw(t) {
      const city = scene.draw(t)
      ctx.drawImage(scene.canvas, 0, 0)
      overlay.draw(t, city)
    },
    dispose: () => scene.dispose(),
  }
}
