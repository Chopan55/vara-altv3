/**
 * La foto con la que la persona reconoce la publicación.
 *
 * Una captura es la página entera: acá se busca la foto grande del aviso y se recorta. Todo pasa en el navegador.
 * Se guarda chica (un JPEG de pocos KB) junto con la propiedad, así se sigue viendo aunque el portal baje el aviso.
 */

export interface PhotoBox { x: number; y: number; width: number; height: number }

const CELL = 6
const SCAN_WIDTH = 480
const SAVED_WIDTH = 640
const MAX_SAVED = 120_000

/** Encuentra la zona más grande que parece una foto: no tiene el fondo liso de la página y sí muchos colores. */
export function findPhotoBox(rgba: Uint8ClampedArray, width: number, height: number): PhotoBox | null {
  const total = width * height
  const color = (i: number) => ((rgba[i * 4] >> 2) << 12) | ((rgba[i * 4 + 1] >> 2) << 6) | (rgba[i * 4 + 2] >> 2)
  const counts = new Map<number, number>()
  for (let i = 0; i < total; i++) counts.set(color(i), (counts.get(color(i)) ?? 0) + 1)
  const background = new Set([...counts].sort((a, b) => b[1] - a[1]).slice(0, 3).filter(([, n]) => n > total * 0.04).map(([c]) => c))

  const cols = Math.floor(width / CELL)
  const rows = Math.floor(height / CELL)
  const filled = new Uint8Array(cols * rows)
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    let plain = 0
    for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) if (background.has(color((r * CELL + y) * width + c * CELL + x))) plain++
    // El texto deja ver bastante fondo entre las letras; una foto, casi nada.
    if (plain < CELL * CELL * 0.3) filled[r * cols + c] = 1
  }

  let best: PhotoBox | null = null
  for (let start = 0; start < filled.length; start++) {
    if (filled[start] !== 1) continue
    let [left, right, top, bottom, size] = [cols, 0, rows, 0, 0]
    const queue = [start]
    filled[start] = 2
    while (queue.length) {
      const at = queue.pop()!
      const c = at % cols
      const r = (at - c) / cols
      size++
      left = Math.min(left, c); right = Math.max(right, c); top = Math.min(top, r); bottom = Math.max(bottom, r)
      for (const next of [c > 0 ? at - 1 : -1, c < cols - 1 ? at + 1 : -1, at - cols, at + cols]) {
        if (filled[next] === 1) { filled[next] = 2; queue.push(next) }
      }
    }
    const w = right - left + 1
    const h = bottom - top + 1
    if (w < cols * 0.18 || h * CELL < 60 || w / h > 3.4 || h / w > 2.2 || size < w * h * 0.7) continue
    const box = { x: left * CELL, y: top * CELL, width: w * CELL, height: h * CELL }
    if (best && box.width * box.height <= best.width * best.height) continue
    const tones = new Set<number>()
    for (let y = box.y; y < box.y + box.height; y += 2) for (let x = box.x; x < box.x + box.width; x += 2) {
      const i = (y * width + x) * 4
      tones.add(((rgba[i] >> 4) << 8) | ((rgba[i + 1] >> 4) << 4) | (rgba[i + 2] >> 4))
    }
    // Un cartel o un botón de color es grande pero tiene pocos tonos.
    if (tones.size >= 40) best = box
  }
  return best
}

function toSavedJpeg(source: CanvasImageSource, box: PhotoBox): string | undefined {
  for (const [side, quality] of [[SAVED_WIDTH, 0.75], [SAVED_WIDTH, 0.55], [400, 0.55]] as const) {
    const scale = Math.min(1, side / Math.max(box.width, box.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(box.width * scale))
    canvas.height = Math.max(1, Math.round(box.height * scale))
    const context = canvas.getContext('2d')
    if (!context) return
    context.fillStyle = '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.imageSmoothingQuality = 'high'
    context.drawImage(source, box.x, box.y, box.width, box.height, 0, 0, canvas.width, canvas.height)
    const url = canvas.toDataURL('image/jpeg', quality)
    if (url.startsWith('data:image/jpeg') && url.length <= MAX_SAVED) return url
  }
}

async function locatePhoto(file: File): Promise<{ image: ImageBitmap; box: PhotoBox | null }> {
  const image = await createImageBitmap(file)
  const scale = Math.min(1, SCAN_WIDTH / image.width)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  const context = canvas.getContext('2d', { willReadFrequently: true })
  context?.drawImage(image, 0, 0, canvas.width, canvas.height)
  const box = context && findPhotoBox(context.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height)
  // Un punto hacia adentro: el borde de la foto suele traer una línea del fondo.
  return { image, box: box && { x: (box.x + 1) / scale, y: (box.y + 1) / scale, width: (box.width - 2) / scale, height: (box.height - 2) / scale } }
}

/** La foto principal de la primera captura que muestre una. Nunca falla: sin foto, la propiedad se guarda igual. */
export async function photoFromCaptures(files: File[]): Promise<string | undefined> {
  for (const file of files) {
    try {
      const { image, box } = await locatePhoto(file)
      const photo = box ? toSavedJpeg(image, box) : undefined
      image.close()
      if (photo) return photo
    } catch { /* se prueba con la siguiente */ }
  }
}

/** La captura con la foto tapada: una imagen grande al lado hace que el lector se saltee el título, los metros o el precio. */
export async function captureWithoutPhoto(file: File): Promise<File | HTMLCanvasElement> {
  try {
    const { image, box } = await locatePhoto(file)
    if (!box) { image.close(); return file }
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const context = canvas.getContext('2d')
    if (!context) { image.close(); return file }
    context.drawImage(image, 0, 0)
    image.close()
    context.fillStyle = '#fff'
    context.fillRect(box.x - 8, box.y - 8, box.width + 16, box.height + 16)
    return canvas
  } catch { return file }
}

/** Una foto que elige la persona: entera, sin recortar. */
export async function photoFromFile(file: File): Promise<string | undefined> {
  try {
    const image = await createImageBitmap(file)
    try { return toSavedJpeg(image, { x: 0, y: 0, width: image.width, height: image.height }) } finally { image.close() }
  } catch { return undefined }
}
