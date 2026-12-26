/**
 * Capturas del aviso desde el navegador de la persona.
 *
 * Los portales le muestran un muro a los servidores de VARA, pero no a quien ya tiene el aviso abierto. Con su permiso
 * (el navegador le pide elegir la pestaña) se toma una imagen cada vez que la página cambia mientras la recorre.
 * Las imágenes no salen del navegador: las lee el mismo OCR local que las capturas subidas a mano.
 */

export const MAX_TAB_SHOTS = 8
const SAMPLE_MS = 400
const MAX_WIDTH = 1920
const THUMB = 96
/** Parte de la miniatura que tiene que cambiar para que cuente como otra vista del aviso. */
const NEW_VIEW = 0.06
/** En una vista casi en blanco (solo la ubicación, por ejemplo) alcanza con que cambie esta parte de lo escrito. */
const NEW_INK = 0.25
const MIN_CHANGE = 0.003
/** Por debajo de esto la página está quieta: así no se guardan imágenes a mitad del desplazamiento. */
const STILL = 0.01

export function canCaptureTab(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getDisplayMedia === 'function'
}

/** Proporción de puntos (0 a 1) que cambiaron entre dos miniaturas en grises del mismo tamaño. */
export function changedRatio(a: Uint8Array, b: Uint8Array): number {
  let changed = 0
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 16) changed++
  return a.length ? changed / a.length : 0
}

/** Proporción de puntos que no son del color de fondo. */
function inkRatio(view: Uint8Array): number {
  const counts = new Uint32Array(256)
  for (const value of view) counts[value]++
  const background = counts.indexOf(Math.max(...counts))
  return changedRatio(view, new Uint8Array(view.length).fill(background))
}

/** Una vista se guarda si la página está quieta y no se parece a ninguna de las guardadas. */
export function isNewView(current: Uint8Array, previous: Uint8Array | null, kept: Uint8Array[]): boolean {
  if (!previous || changedRatio(current, previous) > STILL) return false
  const ink = inkRatio(current)
  return kept.every(view => {
    const enough = Math.max(MIN_CHANGE, Math.min(NEW_VIEW, NEW_INK * Math.max(ink, inkRatio(view))))
    return changedRatio(current, view) > enough
  })
}

export interface TabCapture {
  /** Se resuelve con las imágenes al terminar: al volver a VARA, al dejar de compartir, con `finish` o al llegar al tope. */
  files: Promise<File[]>
  finish: () => void
  cancel: () => void
}

type DisplayOptions = DisplayMediaStreamOptions & {
  controller?: unknown; selfBrowserSurface?: string; surfaceSwitching?: string; monitorTypeSurfaces?: string
}
type FocusController = { setFocusBehavior?: (behavior: string) => void }

/** Hay que llamarla directo desde un clic: el navegador lo exige para mostrar el selector de pestañas. */
export async function startTabCapture(onShot: (count: number) => void): Promise<TabCapture> {
  const Controller = (window as unknown as { CaptureController?: new () => FocusController }).CaptureController
  const controller = Controller ? new Controller() : undefined
  // Al elegir la pestaña, el navegador lleva a la persona al aviso.
  try { controller?.setFocusBehavior?.('focus-captured-surface') } catch { /* opcional */ }
  const options: DisplayOptions = {
    video: { displaySurface: 'browser', frameRate: 5 }, audio: false,
    selfBrowserSurface: 'exclude', surfaceSwitching: 'exclude', monitorTypeSurfaces: 'exclude',
    ...(controller ? { controller } : {}),
  }
  const stream = await navigator.mediaDevices.getDisplayMedia(options)
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.srcObject = stream

  const thumb = document.createElement('canvas')
  thumb.width = thumb.height = THUMB
  const thumbContext = thumb.getContext('2d', { willReadFrequently: true })
  const shots: HTMLCanvasElement[] = []
  const kept: Uint8Array[] = []
  let previous: Uint8Array | null = null
  let left = document.visibilityState === 'hidden'
  let done = false
  let settle: (files: File[]) => void = () => undefined
  const files = new Promise<File[]>(resolve => { settle = resolve })

  function shoot(view: Uint8Array) {
    const scale = Math.min(1, MAX_WIDTH / video.videoWidth)
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(video.videoWidth * scale)
    canvas.height = Math.round(video.videoHeight * scale)
    canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height)
    shots.push(canvas)
    kept.push(view)
    onShot(shots.length)
    if (shots.length >= MAX_TAB_SHOTS) void stop(true)
  }

  function sample(): Uint8Array | null {
    if (!thumbContext || !video.videoWidth) return null
    thumbContext.imageSmoothingQuality = 'high'
    thumbContext.drawImage(video, 0, 0, THUMB, THUMB)
    const { data } = thumbContext.getImageData(0, 0, THUMB, THUMB)
    const gray = new Uint8Array(THUMB * THUMB)
    for (let i = 0; i < gray.length; i++) gray[i] = (data[i * 4] + data[i * 4 + 1] * 2 + data[i * 4 + 2]) >> 2
    return gray
  }

  function tick() {
    const current = sample()
    if (!current) return
    if (isNewView(current, previous, kept)) shoot(current)
    previous = current
  }

  async function stop(keep: boolean) {
    if (done) return
    // Si vuelve muy rápido puede no haber una vista quieta todavía: vale la última.
    if (keep && !shots.length) {
      const last = sample()
      if (last) { shoot(last); if (done) return }
    }
    done = true
    clearInterval(timer)
    document.removeEventListener('visibilitychange', onVisibility)
    stream.getTracks().forEach(track => track.stop())
    video.srcObject = null
    const blobs = keep
      ? await Promise.all(shots.map(canvas => new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'))))
      : []
    settle(blobs.flatMap((blob, i) => (blob ? [new File([blob], `aviso-${i + 1}.png`, { type: 'image/png' })] : [])))
  }

  function onVisibility() {
    if (document.visibilityState === 'hidden') left = true
    else if (left) void stop(true)
  }

  document.addEventListener('visibilitychange', onVisibility)
  stream.getVideoTracks()[0]?.addEventListener('ended', () => void stop(true))
  const timer = setInterval(tick, SAMPLE_MS)
  void video.play().catch(() => undefined)
  return { files, finish: () => void stop(true), cancel: () => void stop(false) }
}
