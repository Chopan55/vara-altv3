export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

import { NextResponse } from 'next/server'
import { createRateLimiter } from '@/lib/analysis/aiAccess'
import { isBrightDataLiveEnabled, BrightDataError } from '@/lib/analysis/market/brightdata'
import { startOnlineSearch, onlineSearchStatus, type OnlineSearchSubject } from '@/lib/analysis/market/onlineSearch'
import { zoneFor } from '@/lib/analysis/market/zones'

/** Apagada salvo `MARKET_ONLINE_ENABLED=1`: cada pedido barre hasta 100 avisos pagos y no tiene tope diario global. */
const enabled = () => isBrightDataLiveEnabled() && (process.env.MARKET_ONLINE_ENABLED ?? '').trim() === '1'

function config() { return { apiKey: process.env.BRIGHTDATA_API_KEY ?? '' } }
const limiter = createRateLimiter(4, 60 * 60 * 1000)
function clientKey(req: Request): string { return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'unknown' }

export async function POST(req: Request) {
  if (!limiter.allow(clientKey(req))) return NextResponse.json({ state: 'unavailable', message: 'Ya hiciste varias búsquedas online. Probá de nuevo en un rato.' }, { status: 429 })
  if (!enabled()) return NextResponse.json({ state: 'disabled', message: 'La búsqueda online todavía no está habilitada.' })
  const apiKey = process.env.BRIGHTDATA_API_KEY
  const secret = process.env.MARKET_SWEEP_SECRET || apiKey
  if (!apiKey || !secret) return NextResponse.json({ state: 'unavailable', message: 'La búsqueda online no está configurada.' }, { status: 503 })
  try {
    const body = await req.json() as { subject?: OnlineSearchSubject; radiusM?: number }
    if (!body.subject || body.subject.country !== 'AR') return NextResponse.json({ state: 'unavailable', message: 'La comparación online está disponible para Argentina.' }, { status: 400 })
    const zone = zoneFor({ neighborhood: body.subject.neighborhood, city: body.subject.city })
    if (!zone) return NextResponse.json({ state: 'unavailable', message: 'Todavía no buscamos en esa zona.' }, { status: 400 })
    // El link a barrer sale del catálogo, nunca del texto que manda el navegador.
    const subject = { ...body.subject, neighborhood: zone.slug }
    return NextResponse.json(await startOnlineSearch(config(), secret, subject, body.radiusM ?? 5_000, zone.urls))
  } catch (error) {
    const message = error instanceof BrightDataError ? error.message : error instanceof Error ? error.message : 'No se pudo iniciar la búsqueda online.'
    return NextResponse.json({ state: 'unavailable', message }, { status: error instanceof BrightDataError && error.status ? error.status : 502 })
  }
}

export async function GET(req: Request) {
  if (!enabled()) return NextResponse.json({ state: 'disabled', message: 'La búsqueda online todavía no está habilitada.' })
  const apiKey = process.env.BRIGHTDATA_API_KEY
  const secret = process.env.MARKET_SWEEP_SECRET || apiKey
  const token = new URL(req.url).searchParams.get('jobId') || ''
  if (!apiKey || !secret || !token) return NextResponse.json({ state: 'unavailable', message: 'No se pudo consultar la búsqueda online.' }, { status: 400 })
  try { return NextResponse.json(await onlineSearchStatus(config(), secret, token)) }
  catch (error) {
    const message = error instanceof BrightDataError ? error.message : 'No se pudo consultar la búsqueda online.'
    return NextResponse.json({ state: 'unavailable', message }, { status: 502 })
  }
}
