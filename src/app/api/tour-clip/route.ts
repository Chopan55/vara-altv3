export const dynamic = 'force-dynamic'
export const maxDuration = 60

import { NextRequest, NextResponse } from 'next/server'
import { requireAiAccess, requireAiAllowed } from '@/lib/api/aiAccess'
import {
  DEFAULT_CLIP_MODEL, GEMINI_BASE, buildClipRequest,
  isValidOperationName, parseInteraction,
} from '@/lib/tourClip'

/**
 * Clips de recorrido con IA (Google Gemini Omni) a partir de una foto.
 *
 *   POST  { imageBase64, mimeType, room }  → { operation }   crea el clip (cuesta plata)
 *   GET   ?op=<operation>                  → { state, message? }
 *   GET   ?op=<operation>&download=1       → el video (mp4), servido desde acá
 *
 * Solo para emails autorizados (AI_ALLOWED_EMAILS) y con tope diario.
 * La clave de Google (GEMINI_API_KEY) vive solo en el servidor.
 */
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_BASE64 = 8_000_000

function notConfigured() {
  return NextResponse.json({ error: 'El servicio de video todavía no está configurado.' }, { status: 503 })
}

function googleError(status: number) {
  if (status === 401 || status === 403) return NextResponse.json({ error: 'Google rechazó el pedido: revisá que la clave sea válida y que la facturación esté activa.' }, { status: 502 })
  if (status === 429) return NextResponse.json({ error: 'Google pidió esperar un rato. Probá de nuevo en unos minutos.' }, { status: 429 })
  return NextResponse.json({ error: 'No pudimos generar el clip. Probá de nuevo en un rato.' }, { status: 502 })
}

export async function POST(req: NextRequest) {
  const auth = await requireAiAccess('video')
  if (auth.error) return auth.error

  const key = process.env.GEMINI_API_KEY
  if (!key) return notConfigured()

  let imageBase64 = ''
  let mimeType = ''
  let room = ''
  try {
    const body = await req.json()
    imageBase64 = String(body?.imageBase64 ?? '')
    mimeType = String(body?.mimeType ?? '')
    room = typeof body?.room === 'string' ? body.room : ''
  } catch {
    return NextResponse.json({ error: 'No se recibió la foto.' }, { status: 400 })
  }
  if (!imageBase64 || !ALLOWED_MIME.has(mimeType)) return NextResponse.json({ error: 'No se recibió una foto válida.' }, { status: 400 })
  if (imageBase64.length > MAX_BASE64) return NextResponse.json({ error: 'La foto es muy pesada. Probá con otra.' }, { status: 413 })

  const model = process.env.CLIP_MODEL || DEFAULT_CLIP_MODEL
  if (!/^[A-Za-z0-9._-]+$/.test(model)) return notConfigured()

  let res: Response
  try {
    res = await fetch(`${GEMINI_BASE}/v1beta/interactions`, {
      method: 'POST',
      headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify(buildClipRequest(model, imageBase64, mimeType, room)),
    })
  } catch {
    return NextResponse.json({ error: 'No pudimos conectar con el servicio de video.' }, { status: 502 })
  }
  if (!res.ok) {
    console.error('[tour-clip] Google respondió', res.status, (await res.text().catch(() => '')).slice(0, 300))
    return googleError(res.status)
  }
  const json = (await res.json().catch(() => ({}))) as { id?: string }
  if (!isValidOperationName(json.id)) return NextResponse.json({ error: 'Google no devolvió un pedido válido.' }, { status: 502 })
  return NextResponse.json({ operation: json.id })
}

export async function GET(req: NextRequest) {
  const auth = await requireAiAllowed()
  if (auth.error) return auth.error

  const key = process.env.GEMINI_API_KEY
  if (!key) return notConfigured()

  const op = req.nextUrl.searchParams.get('op')
  if (!isValidOperationName(op)) return NextResponse.json({ error: 'Pedido inválido.' }, { status: 400 })

  let res: Response
  try {
    res = await fetch(`${GEMINI_BASE}/v1beta/interactions/${op}`, { headers: { 'x-goog-api-key': key }, cache: 'no-store' })
  } catch {
    return NextResponse.json({ error: 'No pudimos conectar con el servicio de video.' }, { status: 502 })
  }
  if (!res.ok) return googleError(res.status)

  const body = await res.json().catch(() => ({}))
  const status = parseInteraction(body)
  if (status.state === 'failed') {
    // Sin datos de video: solo el estado y el error que informa Google, para poder diagnosticar.
    const o = (body ?? {}) as { status?: string; error?: unknown; steps?: { type?: string }[] }
    // Se omite el pedido del usuario (foto y texto): solo lo que respondió Google.
    const reply = (o.steps ?? []).filter(st => st.type !== 'user_input')
    console.error('[tour-clip] pedido fallido', o.status, JSON.stringify(o.error ?? null).slice(0, 400), JSON.stringify(reply).replace(/"data":"[^"]{100,}"/g, '"data":"…"').slice(0, 900), Object.keys(o).join(','))
  }
  if (req.nextUrl.searchParams.get('download') !== '1') {
    return NextResponse.json(status.state === 'failed' ? { state: 'failed', message: status.message } : { state: status.state })
  }

  if (status.state !== 'ready') return NextResponse.json({ error: 'El clip todavía no está listo.' }, { status: 409 })
  const bytes = Buffer.from(status.videoBase64, 'base64')
  return new Response(bytes, {
    headers: { 'Content-Type': status.mimeType, 'Content-Length': String(bytes.length), 'Cache-Control': 'no-store' },
  })
}
