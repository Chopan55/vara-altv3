/**
 * Prepara las fotos del aviso para el video: las trae y calcula su profundidad en el dispositivo de la persona
 * (Depth Anything V2 Small en un worker). Las fotos no se mandan a ningún servicio de IA.
 */
import { roomDepth, type DepthMap, type ShowcasePhoto } from './photo'

export const MAX_PHOTOS = 5
const MODEL = '/video/profundidad-v1.onnx'
const SIDE = 518, MAX_SIDE = 1600
/** Pasado este tiempo, las fotos que faltan usan una profundidad aproximada: mejor eso que una espera eterna. */
const BUDGET = 75_000

async function fetchPhoto(url: string, signal: AbortSignal): Promise<HTMLCanvasElement | null> {
  try {
    const res = await fetch(`/api/listing-photo?u=${encodeURIComponent(url)}`, { signal })
    if (!res.ok) return null
    const bitmap = await createImageBitmap(await res.blob())
    // Miniaturas y banners no sirven a pantalla completa.
    if (Math.min(bitmap.width, bitmap.height) < 360 || Math.max(bitmap.width / bitmap.height, bitmap.height / bitmap.width) > 2.4) return null
    const k = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
    const c = document.createElement('canvas')
    c.width = Math.round(bitmap.width * k); c.height = Math.round(bitmap.height * k)
    c.getContext('2d')!.drawImage(bitmap, 0, 0, c.width, c.height)
    bitmap.close()
    return c
  } catch { return null }
}

/** De la salida del modelo a 0–1, recortando extremos. */
export function normalizeDepth(raw: ArrayLike<number>, width: number, height: number): DepthMap {
  const sorted = Float32Array.from(raw).sort()
  const lo = sorted[Math.floor(sorted.length * 0.01)], hi = sorted[Math.floor(sorted.length * 0.99)]
  const span = Math.max(1e-6, hi - lo)
  return { width, height, data: Float32Array.from(raw, v => Math.max(0, Math.min(1, (v - lo) / span))) }
}

async function depthModel() {
  const ort = await import('onnxruntime-web/wasm')
  ort.env.wasm.wasmPaths = '/video/ort/'
  ort.env.wasm.numThreads = 1
  ort.env.wasm.proxy = true
  const session = await ort.InferenceSession.create(MODEL)
  return {
    async run(image: HTMLCanvasElement): Promise<DepthMap> {
      const c = document.createElement('canvas'); c.width = c.height = SIDE
      const g = c.getContext('2d', { willReadFrequently: true })!
      g.drawImage(image, 0, 0, SIDE, SIDE)
      const px = g.getImageData(0, 0, SIDE, SIDE).data, n = SIDE * SIDE, x = new Float32Array(n * 3)
      const mean = [0.485, 0.456, 0.406], std = [0.229, 0.224, 0.225]
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) x[k * n + i] = (px[i * 4 + k] / 255 - mean[k]) / std[k]
      const out = await session.run({ [session.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, SIDE, SIDE]) })
      return normalizeDepth(out[session.outputNames[0]].data as Float32Array, SIDE, SIDE)
    },
    close: () => session.release(),
  }
}

export async function loadShowcasePhotos(urls: string[], o: { signal: AbortSignal; onProgress?: (done: number, total: number) => void }): Promise<ShowcasePhoto[]> {
  const images = (await Promise.all([...new Set(urls)].slice(0, MAX_PHOTOS).map(u => fetchPhoto(u, o.signal)))).filter((x): x is HTMLCanvasElement => !!x)
  if (!images.length || o.signal.aborted) return []
  o.onProgress?.(0, images.length)
  const until = performance.now() + BUDGET
  const late = <T>(p: Promise<T>) => Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error('tarde')), Math.max(0, until - performance.now())))])
  let model: Awaited<ReturnType<typeof depthModel>> | null = null
  try { model = await late(depthModel()) } catch { /* sin modelo se usa la profundidad aproximada */ }
  const photos: ShowcasePhoto[] = []
  for (const image of images) {
    if (o.signal.aborted) break
    let depth: DepthMap | null = null
    if (model) try { depth = await late(model.run(image)) } catch { model = null }
    photos.push({ image, depth: depth ?? roomDepth() })
    o.onProgress?.(photos.length, images.length)
  }
  void model?.close().catch(() => {})
  return o.signal.aborted ? [] : photos
}
