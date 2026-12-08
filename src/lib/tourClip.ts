/**
 * Clips de recorrido generados con IA (Google Gemini Omni, vía Gemini API; antes Veo, dado de baja el 22-10-2026) a partir de una
 * foto. Lógica pura: arma el pedido, valida lo que viene de afuera y traduce la
 * respuesta de Google. El cobro es de Google por cada clip generado.
 *
 * Todo lo que sale es una VISUALIZACIÓN generada, nunca una filmación de la propiedad.
 */
export const GEMINI_BASE = 'https://generativelanguage.googleapis.com'
export const DEFAULT_CLIP_MODEL = 'gemini-omni-1.2-flash'
export const CLIP_SECONDS = 4
export const MAX_CLIPS_PER_TOUR = 6
export const CLIP_LABEL = 'Video generado por IA · visualización, no es una filmación de la propiedad'

/** Tarifa de Google para Gemini Omni 1.2 Flash en 720p: 5.792 tokens por segundo × USD 12 por millón ≈ USD 0,07 por segundo. */
export const CLIP_USD_PER_SECOND = 0.07

export function estimateCostUsd(clips: number, usdPerSecond = CLIP_USD_PER_SECOND): number {
  return Math.round(Math.max(0, clips) * CLIP_SECONDS * usdPerSecond * 100) / 100
}

const ROOMS = [
  'Frente', 'Entrada', 'Living', 'Comedor', 'Cocina', 'Dormitorio principal', 'Dormitorio 2', 'Dormitorio 3',
  'Baño', 'Jardín', 'Pileta', 'Quincho', 'Garage / Cochera',
]

/** Solo se acepta un ambiente conocido: el texto libre del usuario nunca entra al pedido. */
export function safeRoom(label?: string): string {
  return ROOMS.find(r => r === label) ?? 'ambiente'
}

export function buildClipPrompt(label?: string): string {
  const room = safeRoom(label)
  return (
    `Recorrido inmobiliario realista del ${room === 'ambiente' ? 'ambiente' : room.toLowerCase()}. ` +
    'Movimiento de cámara lento y suave, como avanzando un par de pasos hacia adentro del lugar. ' +
    'Mantené exactamente la misma estructura, paredes, aberturas, muebles y terminaciones de la foto: no agregues ni quites nada. ' +
    'Sin personas, sin texto, sin logos, sin cambios de color. Luz natural, imagen nítida y estable.'
  )
}

/** Pedido (interaction) de Google: id corto con letras, números, guion y guion bajo. Se valida antes de usarlo en una URL. */
export function isValidOperationName(name: unknown): name is string {
  return typeof name === 'string' && /^[A-Za-z0-9_-]{6,200}$/.test(name)
}

/** Cuerpo del pedido a Google: foto + indicación → clip de video de CLIP_SECONDS en 16:9, 720p, procesado en segundo plano. */
export function buildClipRequest(model: string, imageBase64: string, mimeType: string, room?: string) {
  return {
    model,
    input: [
      { type: 'image', data: imageBase64, mime_type: mimeType },
      { type: 'text', text: buildClipPrompt(room) },
    ],
    response_format: { type: 'video', aspect_ratio: '16:9', resolution: '720p', duration: `${CLIP_SECONDS}s` },
    background: true,
    store: true,
  }
}

export type ClipStatus =
  | { state: 'pending' }
  | { state: 'ready'; videoBase64: string; mimeType: string }
  | { state: 'failed'; message: string }

interface InteractionJson {
  status?: string
  error?: { message?: string }
  steps?: { type?: string; content?: { type?: string; mime_type?: string; data?: string }[] }[]
}

const PENDING_STATES = new Set(['in_progress', 'queued', 'pending', 'running', 'processing', 'created', 'active'])
/** Tope del video que se acepta de Google (base64): un clip de 4 s en 720p pesa pocos MB. */
const MAX_VIDEO_BASE64 = 24_000_000

export function parseInteraction(body: unknown): ClipStatus {
  const o = (body ?? {}) as InteractionJson
  const status = (o.status ?? '').toLowerCase()
  if (status === 'failed' || status === 'cancelled' || status === 'canceled' || status === 'incomplete' || o.error) {
    return { state: 'failed', message: 'Google no pudo generar este clip. Probá con otra foto.' }
  }
  if (status !== 'completed') {
    // Solo los estados de «en curso» conocidos siguen esperando; uno desconocido se informa en vez de sondear 8 minutos.
    if (status === '' || PENDING_STATES.has(status)) return { state: 'pending' }
    return { state: 'failed', message: 'Google devolvió un estado inesperado. Probá de nuevo en un rato.' }
  }
  const video = (o.steps ?? [])
    .flatMap(st => st.content ?? [])
    .find(c => c.type === 'video' && typeof c.data === 'string' && c.data.length > 0)
  if (video?.data && video.data.length > MAX_VIDEO_BASE64) return { state: 'failed', message: 'El clip salió demasiado pesado. Probá con otra foto.' }
  if (!video?.data) return { state: 'failed', message: 'El filtro de seguridad no permitió generar este clip, o terminó sin video. Probá con otra foto.' }
  return { state: 'ready', videoBase64: video.data, mimeType: 'video/mp4' }
}
