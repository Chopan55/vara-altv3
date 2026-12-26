export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 60

import { NextResponse } from 'next/server'
import { BrightDataError } from '@/lib/analysis/market/brightdata'
import { getMarketStore } from '@/lib/analysis/market'
import { createSupabaseSweepLog, runScheduledSweep } from '@/lib/analysis/market/sweepLog'
import { log } from '@/lib/observability/logger'
import { cronAuthorized } from '@/lib/cron/auth'
import { sweepZoneUrls } from '@/lib/analysis/market/zones'

/**
 * Barrido automático de TODAS las zonas del catálogo (`zones.ts`, o `MARKET_ZONES_JSON`).
 * Vercel Cron llama a esta ruta todos los días (vercel.json); un barrido nuevo se inicia como mucho una vez
 * cada 7 días. El resto de los días pregunta el avance, lo ingresa cuando termina o no hace nada.
 *
 * El estado vive en la base (`sweepLog.ts`), no en "el último snapshot de Bright Data": ese dataset también
 * lo usan las lecturas de avisos sueltos, y mirarlo hacía que el cron nunca barriera las zonas.
 *
 * Gasta créditos, por eso está APAGADO salvo que existan `MARKET_CRON_ENABLED=1` y `CRON_SECRET`.
 * Vercel manda `Authorization: Bearer <CRON_SECRET>`.
 */
export async function GET(req: Request) {
  if (process.env.MARKET_CRON_ENABLED !== '1') return NextResponse.json({ status: 'disabled' })
  if (!cronAuthorized(req)) return NextResponse.json({ error: 'No autorizado.' }, { status: 401 })

  const apiKey = process.env.BRIGHTDATA_API_KEY
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!apiKey) return NextResponse.json({ error: 'Falta configurar Bright Data.' }, { status: 503 })
  if (!url || !secret) return NextResponse.json({ error: 'Falta configurar la base.' }, { status: 503 })

  try {
    const result = await runScheduledSweep({
      log: createSupabaseSweepLog(url, secret), bd: { apiKey }, store: getMarketStore(), zoneUrls: sweepZoneUrls(),
    })
    log.info(`market.cron.${result.action}`, result)
    return NextResponse.json(result)
  } catch (err) {
    log.warn('market.cron.failed', err instanceof Error ? err.message : 'error')
    return NextResponse.json(
      { error: err instanceof BrightDataError ? err.message : 'No se pudo completar la corrida.' },
      { status: 502 },
    )
  }
}
