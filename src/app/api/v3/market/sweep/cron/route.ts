export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 60

import { NextResponse } from 'next/server'
import {
  BrightDataError, decideCronAction, downloadSweep, listSweeps, startSweep, sweepProgress,
} from '@/lib/analysis/market/brightdata'
import { getMarketStore } from '@/lib/analysis/market'
import { listingsFromZonaprop } from '@/lib/analysis/market/zonaprop'
import { log } from '@/lib/observability/logger'
import { cronAuthorized } from '@/lib/cron/auth'
import { limitPerLink, sweepZoneUrls } from '@/lib/analysis/market/zones'

/**
 * Barrido automático. Vercel Cron llama a esta ruta TODOS los días (vercel.json), pero un barrido nuevo
 * se inicia como mucho una vez cada 7 días: el resto de los días solo espera, ingresa o no hace nada.
 *
 * No guarda estado: cada corrida mira el último barrido de Bright Data y decide
 * (ver `decideCronAction`). Gasta créditos, por eso está APAGADO salvo que existan
 * `MARKET_CRON_ENABLED=1` y `CRON_SECRET`. Vercel manda `Authorization: Bearer <CRON_SECRET>`.
 */


export async function GET(req: Request) {
  if (process.env.MARKET_CRON_ENABLED !== '1') return NextResponse.json({ status: 'disabled' })
  if (!cronAuthorized(req)) return NextResponse.json({ error: 'No autorizado.' }, { status: 401 })

  const apiKey = process.env.BRIGHTDATA_API_KEY
  if (!apiKey) return NextResponse.json({ error: 'Falta configurar Bright Data.' }, { status: 503 })
  const cfg = { apiKey }

  try {
    const decision = decideCronAction(await listSweeps(cfg), new Date())

    if (decision.action === 'start') {
      const zoneUrls = sweepZoneUrls()
      const started = await startSweep(cfg, { zoneUrls, limitPerZone: limitPerLink(zoneUrls.length) })
      log.info('market.cron.started', { zones: started.zones, limit: started.limitPerZone })
      return NextResponse.json({ action: 'start', snapshotId: started.snapshotId })
    }

    if (decision.action === 'ingest') {
      const progress = await sweepProgress(cfg, decision.snapshotId)
      if (progress.status !== 'ready') return NextResponse.json({ action: 'wait', status: progress.status })
      const listings = listingsFromZonaprop(await downloadSweep(cfg, decision.snapshotId))
      const stats = await getMarketStore().upsert(listings)
      log.info('market.cron.ingested', { listings: listings.length, ...stats })
      return NextResponse.json({ action: 'ingest', listings: listings.length, ...stats })
    }

    return NextResponse.json({ action: decision.action })
  } catch (err) {
    log.warn('market.cron.failed', err instanceof Error ? err.message : 'error')
    return NextResponse.json(
      { error: err instanceof BrightDataError ? err.message : 'No se pudo completar la corrida.' },
      { status: 502 },
    )
  }
}
