export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

import { NextResponse } from 'next/server'
import { serverSessionUser } from '@/lib/analysis/aiSession'
import {
  BrightDataError, brightDataListingStatus, startBrightDataListing,
  brightDataQuotaIdentity,
  isBrightDataLiveEnabled,
} from '@/lib/analysis/market/brightdata'
import { claimDailyRead } from '@/lib/analysis/market/readQuota'

export async function POST(req: Request) {
  if (!isBrightDataLiveEnabled()) return NextResponse.json({ state: 'disabled' })
  try {
    const body = await req.json() as { url?: unknown }
    const url = typeof body.url === 'string' ? body.url.trim() : ''
    if (!url) return NextResponse.json({ error: 'Falta el link del aviso.' }, { status: 400 })
    const apiKey = process.env.BRIGHTDATA_API_KEY
    if (isBrightDataLiveEnabled() && !apiKey) return NextResponse.json({ error: 'Bright Data no está configurado.' }, { status: 503 })
    const user = await serverSessionUser()
    // No existe hoy una verificación server-side del plan pago: toda sesión se trata como free.
    // En Vercel el borde fija estos encabezados con la IP real del cliente; el user-agent no entra en la identidad.
    const ip = req.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim()
      || req.headers.get('x-real-ip')?.trim()
      || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
      || 'unknown'
    const identity = brightDataQuotaIdentity(user ? { id: user.id } : null, ip)
    if (!(await claimDailyRead())) return NextResponse.json({ error: 'Se alcanzó el tope de lecturas de hoy. Pegá el encabezado del aviso para seguir.' }, { status: 429 })
    const result = await startBrightDataListing({ apiKey: apiKey ?? '' }, url, identity)
    if (result.state === 'disabled') return NextResponse.json(result)
    return NextResponse.json(result)
  } catch (error) {
    const status = error instanceof BrightDataError && error.status ? error.status : 400
    return NextResponse.json({ error: error instanceof BrightDataError ? error.message : 'No se pudo iniciar la lectura.' }, { status })
  }
}

export async function GET(req: Request) {
  if (!isBrightDataLiveEnabled()) return NextResponse.json({ state: 'disabled' })
  const jobId = new URL(req.url).searchParams.get('jobId') ?? ''
  if (!jobId) return NextResponse.json({ error: 'Falta el id de lectura.' }, { status: 400 })
  const apiKey = process.env.BRIGHTDATA_API_KEY
  if (!apiKey) return NextResponse.json({ error: 'Bright Data no está configurado.' }, { status: 503 })
  try {
    return NextResponse.json(await brightDataListingStatus({ apiKey }, jobId))
  } catch (error) {
    const status = error instanceof BrightDataError && error.status ? error.status : 502
    return NextResponse.json({ error: error instanceof BrightDataError ? error.message : 'No se pudo consultar el progreso.' }, { status })
  }
}
