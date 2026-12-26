/**
 * Comparables en vivo para UN aviso. SOLO servidor.
 *
 * Cuando el aviso es de una zona que la base no tiene cubierta, se le pide a Bright Data un barrido CHICO
 * de esa zona (no del aviso) y se guarda en `market_listings`. El análisis lo toma al recalcular.
 *
 * Qué impide usarlo para bajar el catálogo en bloque:
 *  - la respuesta NUNCA trae avisos: solo un estado ('started', 'wait', 'ready'…). Los avisos se leen por
 *    `/api/v3/market`, que ya tiene tope por IP y recorta campos;
 *  - la zona sale de un catálogo cerrado (`zones.ts`): no se puede pedir una zona arbitraria;
 *  - el pedido pasa por `market_live_claim` (en la base): un link, una vez cada 7 días; una zona, una vez
 *    cada 7 días; y un tope de pedidos por día para toda la app;
 *  - el tamaño del barrido es fijo (`LIVE_LIMITS.perLink` por link de zona), no lo elige quien llama.
 *
 * Está APAGADO salvo `MARKET_LIVE_ENABLED=1`. Apagado, la app se comporta como antes.
 */

import {
  BrightDataError, brightDataListingId, downloadSweep, startSweep, sweepProgress, validListingUrl,
  type BrightDataConfig,
} from './brightdata'
import type { MarketStore } from './store'
import { listingsFromZonaprop } from './zonaprop'
import { marketZones, zoneFor, zoneUrls, type MarketZone } from './zones'
import { createHash } from 'node:crypto'
import { detectListingPortal, isMexicoOnlyListing } from '../../scrape/listingSource'

export type LiveClaim = 'start' | 'cached' | 'wait' | 'zone_fresh' | 'capped'

export type LiveState =
  | 'disabled' | 'unsupported' | 'have' | 'started' | 'wait' | 'zone_fresh' | 'capped' | 'ready' | 'failed' | 'unavailable'

export const LIVE_LIMITS = {
  /** Con al menos tantos comparables en la zona no se gasta nada. */
  minComparables: 8,
  /** Registros por link de zona (cada zona tiene casas y departamentos: 2 links). */
  perLink: 30,
  cooldownHours: 168,
  defaultDailyCap: 20,
} as const

export const isLiveComparablesEnabled = (env: Record<string, string | undefined> = process.env) =>
  (env.MARKET_LIVE_ENABLED ?? '').trim() === '1'

export function liveDailyCap(env: Record<string, string | undefined> = process.env): number {
  const n = Math.floor(Number(env.MARKET_LIVE_DAILY_CAP))
  return Number.isFinite(n) && n >= 1 ? Math.min(n, 200) : LIVE_LIMITS.defaultDailyCap
}

export interface LiveRow { status: 'started' | 'ingested' | 'failed'; snapshotId: string | null; zoneSlug: string }

/** Acceso a las tablas `market_live_*` (Supabase en producción, en memoria en los tests). */
export interface LiveDb {
  claim(linkKey: string, zoneSlug: string, dailyCap: number, cooldownHours: number): Promise<LiveClaim>
  get(linkKey: string): Promise<LiveRow | null>
  setSnapshot(linkKey: string, snapshotId: string): Promise<void>
  finish(linkKey: string, status: 'ingested' | 'failed'): Promise<void>
}

export interface LiveDeps {
  db: LiveDb
  store: MarketStore
  bd: BrightDataConfig
  zones?: MarketZone[]
  env?: Record<string, string | undefined>
}

export interface LiveInput { url: string; neighborhood?: string; city?: string; community?: string }

/**
 * Clave del link normalizado, sin query ni mayúsculas.
 *  - Zonaprop: el id del aviso (`zp-…`).
 *  - Otros portales conocidos (MercadoLibre, Argenprop, Properati…): un hash del dominio y la ruta (`u-…`).
 *    El barrido sigue siendo de la ZONA en Zonaprop; el link solo sirve de llave para la caché y los topes.
 * Un link de un sitio que no es un portal conocido no tiene clave (→ 'unsupported').
 */
export function liveLinkKey(rawUrl: string): string {
  try {
    return `zp-${brightDataListingId(validListingUrl(rawUrl).toString()).toLowerCase()}`.slice(0, 80)
  } catch { /* no es un aviso de Zonaprop: se prueba con los demás portales */ }
  const url = new URL(rawUrl)
  if (url.protocol !== 'https:' || url.username || url.password || url.port || !detectListingPortal(url.toString())) {
    throw new Error('Portal no soportado.')
  }
  const host = url.hostname.toLowerCase().replace(/^www\./, '')
  const pathname = url.pathname.toLowerCase().replace(/\/+$/, '')
  return `u-${createHash('sha256').update(`${host}${pathname}`).digest('hex').slice(0, 32)}`
}

/**
 * Avisos guardados de ESTA zona, buscados por sus nombres. No se usa la ciudad del aviso: «Capital Federal» es la
 * misma para Palermo y Belgrano, y con 8 avisos de Belgrano Palermo figuraba como cubierto.
 */
async function countInZone(store: MarketStore, zone: MarketZone): Promise<number> {
  const found = await Promise.all(zone.aliases.map(name =>
    store.query({ neighborhood: name, city: name, limit: LIVE_LIMITS.minComparables })))
  return new Set(found.flat().map(l => l.id)).size
}

export async function ensureLiveComparables(input: LiveInput, deps: LiveDeps): Promise<{ state: LiveState; zone?: string }> {
  const env = deps.env ?? process.env
  if (!isLiveComparablesEnabled(env)) return { state: 'disabled' }

  let linkKey: string
  try { linkKey = liveLinkKey(input.url) } catch { return { state: 'unsupported' } }
  // El catálogo es de Argentina: San Isidro o Florida también existen en México y gastarían el tope diario.
  if (isMexicoOnlyListing(input.url)) return { state: 'unsupported' }
  const zone = zoneFor(input, deps.zones ?? marketZones(env))
  if (!zone) return { state: 'unsupported' }

  if (await countInZone(deps.store, zone) >= LIVE_LIMITS.minComparables) return { state: 'have', zone: zone.slug }

  const claim = await deps.db.claim(linkKey, zone.slug, liveDailyCap(env), LIVE_LIMITS.cooldownHours)
  if (claim === 'cached') return { state: 'ready', zone: zone.slug }
  if (claim === 'wait') return { state: 'wait', zone: zone.slug }
  if (claim === 'zone_fresh') return { state: 'zone_fresh', zone: zone.slug }
  if (claim === 'capped') return { state: 'capped', zone: zone.slug }

  try {
    const started = await startSweep(deps.bd, { zoneUrls: zoneUrls(zone), limitPerZone: LIVE_LIMITS.perLink })
    await deps.db.setSnapshot(linkKey, started.snapshotId)
    return { state: 'started', zone: zone.slug }
  } catch (err) {
    await deps.db.finish(linkKey, 'failed').catch(() => undefined)
    // Un error de Bright Data no se muestra: el análisis sigue con lo que ya tiene.
    return { state: err instanceof BrightDataError ? 'unavailable' : 'failed', zone: zone.slug }
  }
}

/** Avanza el pedido de un link: si el barrido terminó, lo guarda en la base de mercado. */
export async function pollLiveComparables(url: string, deps: LiveDeps): Promise<{ state: LiveState }> {
  if (!isLiveComparablesEnabled(deps.env ?? process.env)) return { state: 'disabled' }
  let linkKey: string
  try { linkKey = liveLinkKey(url) } catch { return { state: 'unsupported' } }
  const row = await deps.db.get(linkKey)
  if (!row) return { state: 'unsupported' }
  if (row.status === 'ingested') return { state: 'ready' }
  if (row.status === 'failed') return { state: 'failed' }
  if (!row.snapshotId) return { state: 'wait' }
  let progress
  try {
    progress = await sweepProgress(deps.bd, row.snapshotId)
  } catch {
    return { state: 'wait' } // error de red al preguntar el avance: se vuelve a preguntar
  }
  if (progress.status === 'failed') { await deps.db.finish(linkKey, 'failed').catch(() => undefined); return { state: 'failed' } }
  if (progress.status !== 'ready') return { state: 'wait' }
  try {
    const listings = listingsFromZonaprop(await downloadSweep(deps.bd, row.snapshotId))
    // Sin ningún aviso útil no hay comparables: si se marcara como hecho, la zona quedaría 7 días bloqueada y vacía.
    if (listings.length === 0) throw new Error('barrido vacío')
    await deps.store.upsert(listings)
    await deps.db.finish(linkKey, 'ingested')
    return { state: 'ready' }
  } catch {
    // El barrido terminó pero no se pudo bajar o guardar: se cierra como fallido para que no quede «en curso» para siempre.
    await deps.db.finish(linkKey, 'failed').catch(() => undefined)
    return { state: 'failed' }
  }
}
