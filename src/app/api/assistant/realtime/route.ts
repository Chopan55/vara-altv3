export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 20

import { createHash } from 'node:crypto'
import { NextResponse } from 'next/server'
import { createRateLimiter } from '@/lib/analysis/aiAccess'
import { allowedUser } from '@/lib/analysis/aiSession'
import { buildRealtimeSession } from '@/lib/assistant/realtimeSession'
import { loadOperationContext, loadUserVoiceCountry, validVoiceCountry } from '@/lib/assistant/operationContext'
import { screenVoiceContext, voiceContext } from '@/lib/assistant/voiceContext'
import { voiceKnowledge } from '@/lib/assistant/voiceKnowledge'
import { costFacts } from '@/lib/ai/costFacts'
import { log } from '@/lib/observability/logger'
import { logAssistantUse } from '@/lib/assistant/logUse'

/**
 * Voz en tiempo real de VARA: entrega al navegador un secreto efímero (vence en 60 s) para abrir la conexión
 * WebRTC con OpenAI. La clave real nunca sale del servidor.
 *
 * Gasta crédito: solo emails autorizados (la misma lista de la voz), con tope por usuario/hora y global/día.
 * El navegador no elige modelo, voz ni instrucciones: las define `buildRealtimeSession`.
 */

const perUser = createRateLimiter(8, 60 * 60 * 1000)
const global = createRateLimiter(60, 24 * 60 * 60 * 1000)

export async function POST(req: Request) {
  const user = await allowedUser()
  if (!user) return NextResponse.json({ error: 'La voz todavía no está habilitada para tu cuenta.' }, { status: 403 })

  if (!perUser.allow(user.id) || !global.allow('all')) {
    return NextResponse.json({ error: 'Llegaste al tope de voz por ahora. Probá más tarde.' }, { status: 429 })
  }
  void logAssistantUse('voice')

  // Si la persona tiene una operación propia verificada, la voz arranca sabiendo su estado (se lee con su sesión).
  const body = await req.json().catch(() => ({})) as { operationId?: unknown; pageContext?: unknown; country?: unknown }
  const operationId = typeof body.operationId === 'string' && body.operationId.length <= 64 ? body.operationId : null
  const operation = operationId ? await loadOperationContext(operationId, user.id) : null
  const profileCountry = await loadUserVoiceCountry(user.id)
  // country del navegador sólo puede ser una sugerencia válida y nunca pisa una operación/perfil verificados.
  const requestedCountry = validVoiceCountry(body.country)
  const operationCountry = validVoiceCountry(operation?.country)
  const country = operationCountry ?? profileCountry ?? requestedCountry
  const extra = voiceContext(
    operation,
    operation ? costFacts({ province: operation.province, country: country ?? 'AR', audience: operation.audience, knownPriceUSD: operation.propertyPriceUSD }) : null,
  )
  const screen = screenVoiceContext(body.pageContext)
  // La voz no ve el material del chat turno a turno: arranca con la guía fija de riesgos críticos (ADV-XX-0009).
  const knowledge = voiceKnowledge(country)
  const instructions = [knowledge, extra, screen].filter(Boolean).join('\n\n') || null

  try {
    const res = await fetch('https://api.openai.com/v1/realtime/client_secrets', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
        // Identificador anónimo del usuario: OpenAI lo asocia al secreto, el navegador no lo manda.
        'OpenAI-Safety-Identifier': createHash('sha256').update(user.id).digest('hex').slice(0, 32),
      },
      body: JSON.stringify(buildRealtimeSession(process.env.OPENAI_REALTIME_MODEL, instructions, country, process.env.OPENAI_REALTIME_VOICE || undefined)),
      signal: AbortSignal.timeout(12_000),
    })
    if (!res.ok) {
      log.warn('realtime.secret_failed', String(res.status))
      return NextResponse.json({ error: 'No pude iniciar la voz ahora.' }, { status: 502 })
    }
    const data = (await res.json()) as { value?: unknown }
    if (typeof data.value !== 'string' || !data.value) {
      return NextResponse.json({ error: 'No pude iniciar la voz ahora.' }, { status: 502 })
    }
    // `greet`: VARA ya conoce la operación y abre la conversación ofreciendo el próximo paso.
    return NextResponse.json({ value: data.value, greet: operation !== null, countryKnown: country !== null }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (err) {
    log.warn('realtime.secret_error', err instanceof Error ? err.message : 'error')
    // Nunca se expone el error del proveedor.
    return NextResponse.json({ error: 'No pude iniciar la voz ahora.' }, { status: 502 })
  }
}
