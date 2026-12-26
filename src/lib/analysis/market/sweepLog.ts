/**
 * Registro de los barridos PROGRAMADOS (cron semanal). SOLO servidor.
 *
 * Por qué existe: antes el cron decidía mirando el último "snapshot" del dataset de Zonaprop en Bright Data.
 * Pero ese mismo dataset lo usan la lectura de un aviso suelto (`startBrightDataListing`) y los comparables
 * en vivo de una zona. Con tráfico, el "último snapshot" casi nunca era el barrido semanal: el cron lo
 * tomaba por bueno, ingresaba un aviso suelto y quedaba "al día" sin haber barrido nunca las zonas.
 *
 * Ahora el cron anota SUS barridos en la base y decide solo con eso. Reusa la tabla `market_live_requests`
 * (ya migrada en producción) con `zone_slug = '_barrido'`: ese valor no pasa el filtro de zonas de
 * `market_live_claim` (no admite '_'), así que no se mezcla con los topes de los comparables en vivo.
 */

import { createClient } from '@supabase/supabase-js'
import { downloadSweep, startSweep, sweepProgress, type BrightDataConfig } from './brightdata'
import type { MarketStore } from './store'
import { listingsFromZonaprop } from './zonaprop'
import { limitPerLink } from './zones'

export const SWEEP_LOG_ZONE = '_barrido'

export interface SweepLogEntry {
  snapshotId: string
  status: 'started' | 'ingested' | 'failed'
  createdAt: string
}

export interface SweepLog {
  /** El barrido programado más reciente, o null si nunca se hizo ninguno. */
  latest(): Promise<SweepLogEntry | null>
  record(snapshotId: string): Promise<void>
  finish(snapshotId: string, status: 'ingested' | 'failed'): Promise<void>
}

export type ScheduledDecision =
  | { action: 'start' }
  | { action: 'check'; snapshotId: string }
  | { action: 'idle' }

/**
 * Qué hace la corrida diaria, según el último barrido PROGRAMADO:
 *  - nunca hubo, o el último tiene `everyDays` días o más → iniciar uno (con medio día de tolerancia: el cron no
 *    corre siempre al mismo segundo y, sin ella, el barrido semanal se corría a cada 8 días);
 *  - el último falló → iniciar otro (el cron corre una vez por día, así que reintenta como mucho a diario);
 *  - el último está en curso → preguntar su avance (y, si terminó, ingresarlo);
 *    si lleva más de `staleDays` sin terminar, se da por caído y se inicia otro;
 *  - el último ya se ingresó y es reciente → nada que hacer.
 */
export function decideScheduledSweep(latest: SweepLogEntry | null, now: Date, everyDays = 7, staleDays = 3): ScheduledDecision {
  if (!latest) return { action: 'start' }
  const ageDays = (now.getTime() - Date.parse(latest.createdAt)) / 86_400_000
  if (!Number.isFinite(ageDays) || ageDays >= everyDays - 0.5) return { action: 'start' }
  if (latest.status === 'failed') return { action: 'start' }
  if (latest.status === 'started') return ageDays >= staleDays ? { action: 'start' } : { action: 'check', snapshotId: latest.snapshotId }
  return { action: 'idle' }
}

const linkKey = (snapshotId: string) => `barrido-${snapshotId}`.slice(0, 80)

/** Un error de la base nunca lleva el mensaje del proveedor. */
function fail(op: string, error: { code?: string } | null): never {
  throw new Error(`sweep log: ${op} falló${error?.code ? ` (${error.code})` : ''}`)
}

export function createSupabaseSweepLog(url: string, secretKey: string): SweepLog {
  const db = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } })
  return {
    async latest() {
      const { data, error } = await db.from('market_live_requests')
        .select('snapshot_id,status,created_at')
        .eq('zone_slug', SWEEP_LOG_ZONE)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (error) fail('leer', error)
      const r = data as { snapshot_id: string | null; status: SweepLogEntry['status']; created_at: string } | null
      return r?.snapshot_id ? { snapshotId: r.snapshot_id, status: r.status, createdAt: r.created_at } : null
    },
    async record(snapshotId) {
      const { error } = await db.from('market_live_requests').insert({
        link_key: linkKey(snapshotId), zone_slug: SWEEP_LOG_ZONE, snapshot_id: snapshotId, status: 'started',
      })
      if (error) fail('anotar', error)
    },
    async finish(snapshotId, status) {
      const { error } = await db.from('market_live_requests')
        .update({ status, ingested_at: status === 'ingested' ? new Date().toISOString() : null })
        .eq('link_key', linkKey(snapshotId))
      if (error) fail('cerrar', error)
    },
  }
}

export interface ScheduledSweepDeps {
  log: SweepLog
  bd: BrightDataConfig
  store: MarketStore
  zoneUrls: string[]
  now?: Date
}

export type ScheduledSweepResult =
  | { action: 'start'; snapshotId: string; links: number; limitPerLink: number }
  | { action: 'wait'; status: string }
  | { action: 'ingest'; listings: number; added: number; updated: number; priceChanges: number }
  | { action: 'failed' }
  | { action: 'idle' }

/** Una corrida del cron: inicia, espera, ingresa o no hace nada. Sin estado propio fuera de la base. */
export async function runScheduledSweep(d: ScheduledSweepDeps): Promise<ScheduledSweepResult> {
  const decision = decideScheduledSweep(await d.log.latest(), d.now ?? new Date())

  if (decision.action === 'start') {
    const limit = limitPerLink(d.zoneUrls.length)
    const started = await startSweep(d.bd, { zoneUrls: d.zoneUrls, limitPerZone: limit })
    await d.log.record(started.snapshotId)
    return { action: 'start', snapshotId: started.snapshotId, links: started.zones, limitPerLink: started.limitPerZone }
  }

  if (decision.action === 'check') {
    const progress = await sweepProgress(d.bd, decision.snapshotId)
    if (progress.status === 'failed') {
      await d.log.finish(decision.snapshotId, 'failed')
      return { action: 'failed' }
    }
    if (progress.status !== 'ready') return { action: 'wait', status: progress.status }
    const listings = listingsFromZonaprop(await downloadSweep(d.bd, decision.snapshotId))
    // Terminó pero sin ningún aviso útil (todo errores o respuesta vacía): no es un barrido hecho, mañana se reintenta.
    if (listings.length === 0) {
      await d.log.finish(decision.snapshotId, 'failed')
      return { action: 'failed' }
    }
    const stats = await d.store.upsert(listings)
    await d.log.finish(decision.snapshotId, 'ingested')
    return { action: 'ingest', listings: listings.length, ...stats }
  }

  return { action: 'idle' }
}
