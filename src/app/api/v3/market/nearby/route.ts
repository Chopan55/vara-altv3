export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 30

import { NextResponse } from 'next/server'
import { createRateLimiter } from '@/lib/analysis/aiAccess'
import { serverSessionUser } from '@/lib/analysis/aiSession'
import { getMarketStore } from '@/lib/analysis/market'
import { geocodeAddress } from '@/lib/analysis/market/geocode'
import { NearbyInputError, parseNearbyRequest, runNearbyQuery } from '@/lib/analysis/market/nearbyQuery'
import { log } from '@/lib/observability/logger'

/**
 * Comparación por radio: «¿cómo está mi precio contra lo publicado a X metros?».
 *
 * Solo con sesión. Devuelve solo estadísticas del precio por m² (mediana, rango,
 * cantidad): ningún aviso individual de terceros sale del servidor.
 * Son precios pedidos, no de cierre; el resumen lo aclara en sus notas.
 *
 * El tope de consultas es por instancia del servidor: reduce el abuso, no lo elimina.
 */
export const NEARBY_RATE = { perHour: 60 } as const
/** Un pedido legítimo pesa unos cientos de bytes. */
export const NEARBY_MAX_BODY_BYTES = 4_096
const limiter = createRateLimiter(NEARBY_RATE.perHour, 60 * 60 * 1000)

export async function POST(req: Request) {
  const user = await serverSessionUser()
  if (!user) return NextResponse.json({ error: 'Tenés que iniciar sesión.' }, { status: 401 })

  if (!limiter.allow(user.id)) {
    return NextResponse.json(
      { error: 'Demasiadas consultas seguidas. Probá de nuevo en un rato.' },
      { status: 429, headers: { 'Retry-After': '3600' } },
    )
  }

  let body: unknown
  try {
    const raw = await req.text()
    if (new TextEncoder().encode(raw).byteLength > NEARBY_MAX_BODY_BYTES) return NextResponse.json({ error: 'El pedido es demasiado grande.' }, { status: 413 })
    body = JSON.parse(raw)
  } catch { return NextResponse.json({ error: 'Pedido inválido.' }, { status: 400 }) }

  try {
    const parsed = parseNearbyRequest(body)

    // Sin coordenadas, la dirección se convierte en el servidor. Solo viaja el texto de la dirección.
    let { lat, lng } = parsed
    if (lat === undefined || lng === undefined) {
      const point = await geocodeAddress(parsed.address ?? '', parsed.country)
      if (!point) {
        return NextResponse.json(
          { error: 'No pudimos ubicar esa dirección. Probá con calle, número y ciudad, o usá el link del aviso.' },
          { status: 422 },
        )
      }
      ;({ lat, lng } = point)
    }

    const result = await runNearbyQuery(getMarketStore(), { ...parsed, lat, lng })
    return NextResponse.json(result, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (err) {
    if (err instanceof NearbyInputError) return NextResponse.json({ error: err.message }, { status: 400 })
    // Sin almacén disponible no se inventa un resultado: se dice que no se pudo.
    log.warn('market.nearby.failed', err instanceof Error ? err.name : 'error')
    return NextResponse.json({ error: 'No se pudo hacer la comparación en este momento.' }, { status: 503 })
  }
}
