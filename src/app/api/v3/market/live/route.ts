export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 30

import { NextResponse } from 'next/server'
import { allowRequest, clientKey } from '@/lib/api/rateLimit'
import { getMarketStore } from '@/lib/analysis/market'
import { ensureLiveComparables, isLiveComparablesEnabled, pollLiveComparables, type LiveDeps } from '@/lib/analysis/market/live'
import { createSupabaseLiveDb } from '@/lib/analysis/market/liveDb'

/**
 * Comparables en vivo para el aviso que la persona está analizando (ver `lib/analysis/market/live`).
 *
 *   POST {url, neighborhood?, city?, community?} → {state, zone?}   pide completar la zona (si falta)
 *   GET  ?url=<aviso>                            → {state}          avanza el pedido y, si terminó, lo guarda
 *
 * Nunca devuelve avisos: solo un estado. Apagado por defecto (`MARKET_LIVE_ENABLED=1` lo prende).
 * Los topes reales (por link, por zona, por día) viven en la base; el de IP de acá es un freno extra.
 */

function deps(): LiveDeps | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY
  const apiKey = process.env.BRIGHTDATA_API_KEY
  if (!url || !secret || !apiKey) return null
  return { db: createSupabaseLiveDb(url, secret), store: getMarketStore(), bd: { apiKey } }
}

const clip = (v: unknown, n: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : undefined)

export async function POST(req: Request) {
  if (!isLiveComparablesEnabled()) return NextResponse.json({ state: 'disabled' })
  if (!allowRequest(`market-live:${clientKey(req)}`, 12, 60 * 60_000)) {
    return NextResponse.json({ state: 'capped' }, { status: 429 })
  }
  const d = deps()
  if (!d) return NextResponse.json({ state: 'disabled' })
  let body: Record<string, unknown>
  try { body = await req.json() as Record<string, unknown> } catch { return NextResponse.json({ error: 'Pedido inválido.' }, { status: 400 }) }
  const url = clip(body.url, 400)
  if (!url) return NextResponse.json({ error: 'Falta el link del aviso.' }, { status: 400 })
  try {
    return NextResponse.json(await ensureLiveComparables({
      url, neighborhood: clip(body.neighborhood, 120), city: clip(body.city, 120), community: clip(body.community, 120),
    }, d))
  } catch {
    // Sin base o sin Bright Data el análisis sigue con lo que ya tiene.
    return NextResponse.json({ state: 'unavailable' })
  }
}

export async function GET(req: Request) {
  if (!isLiveComparablesEnabled()) return NextResponse.json({ state: 'disabled' })
  if (!allowRequest(`market-live-poll:${clientKey(req)}`, 120, 60 * 60_000)) {
    return NextResponse.json({ state: 'capped' }, { status: 429 })
  }
  const d = deps()
  const url = clip(new URL(req.url).searchParams.get('url'), 400)
  if (!d || !url) return NextResponse.json({ state: 'disabled' })
  try {
    return NextResponse.json(await pollLiveComparables(url, d))
  } catch {
    return NextResponse.json({ state: 'wait' })
  }
}
