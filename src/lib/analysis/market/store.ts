/**
 * Store de avisos de mercado.
 *
 * Guarda cada aviso con la primera vez que lo vimos y su historial de precio.
 * Los portales no dan fecha de publicación confiable: la frescura y los
 * cambios de precio los medimos nosotros comparando barridos.
 *
 * Hoy es un archivo local (`.data/market`, ignorado por git) para desarrollo y
 * staging. Producción necesita la tabla de `supabase/migrations/…market_listings`
 * detrás de la misma interfaz `MarketStore`; no se aplicó porque todavía no
 * está confirmado cuál Supabase es el de producción.
 */

import type { MoneyCurrency } from '@/lib/geo'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { norm } from '../normalize'
import type { ListingFacts } from '../types'
import type { SweepManifest } from './sweepScope'

export interface StoredListing {
  facts: ListingFacts
  firstSeenAt: string
  lastSeenAt: string
  priceHistory: { at: string; price: number; currency: MoneyCurrency }[]
}

export interface ZoneQuery {
  country?: string
  city?: string
  neighborhood?: string
  community?: string
  limit?: number
}

export interface UpsertStats { added: number; updated: number; priceChanges: number }

export interface MarketStore {
  upsert(listings: ListingFacts[], at?: Date): Promise<UpsertStats>
  getSweep(id: string): Promise<SweepManifest | null>
  saveSweep(sweep: SweepManifest): Promise<void>
  query(q: ZoneQuery): Promise<ListingFacts[]>
  stats(): Promise<{ total: number; lastSweepAt: string | null }>
}

/** Pura: combina el aviso nuevo con lo que ya sabíamos. */
export function mergeListing(prev: StoredListing | undefined, next: ListingFacts, at: Date): { stored: StoredListing; priceChanged: boolean } {
  const iso = at.toISOString()
  if (prev && Date.parse(prev.lastSeenAt) > at.getTime()) return { stored: prev, priceChanged: false }
  next = { ...next, observedAt: iso }
  if (!prev) {
    return {
      priceChanged: false,
      stored: {
        facts: next,
        firstSeenAt: iso,
        lastSeenAt: iso,
        priceHistory: next.price && next.currency ? [{ at: iso, price: next.price, currency: next.currency }] : [],
      },
    }
  }

  const last = prev.priceHistory[prev.priceHistory.length - 1]
  const priceChanged = !!(next.price && next.currency && (!last || last.price !== next.price || last.currency !== next.currency))
    && prev.priceHistory.length > 0
  const history = next.price && next.currency && (!last || last.price !== next.price || last.currency !== next.currency)
    ? [...prev.priceHistory, { at: iso, price: next.price, currency: next.currency }].slice(-20)
    : prev.priceHistory

  return {
    priceChanged,
    stored: {
      facts: {
        ...next,
        marketSweepZones: [...new Set([...(prev.facts.marketSweepZones ?? []), ...(next.marketSweepZones ?? [])])],
        // Si el precio cambió entre barridos, esa es la fecha de actividad más confiable que tenemos.
        priceChangedAt: priceChanged ? iso : prev.facts.priceChangedAt,
      },
      firstSeenAt: prev.firstSeenAt,
      lastSeenAt: iso,
      priceHistory: history,
    },
  }
}

const eq = (a?: string, b?: string) => !!a && !!b && norm(a) === norm(b)

/**
 * Deja fuera del conjunto de comparables los avisos que no reaparecieron
 * en muestras exitosas de sus propias búsquedas durante más de 14 días.
 * Si el barrido está apagado o la cobertura es desconocida, no inventa bajas.
 */
export const DELISTED_AFTER_DAYS = 14

export function stillListed(listings: ListingFacts[], latest: ReadonlyMap<string, string> = new Map()): ListingFacts[] {
  return listings.filter(l => {
    if (l.status === 'removed') return false
    const seen = Date.parse(l.observedAt)
    const zones = l.marketSweepZones ?? []
    // Sin procedencia exacta no hay forma de saber si una búsqueda posterior
    // cubrió el aviso. Excluir solo de comparables, nunca cambiar su estado.
    return !zones.length || !Number.isFinite(seen) || !zones.every(z => {
      const last = Date.parse(latest.get(z) ?? '')
      return Number.isFinite(last) && last - seen > DELISTED_AFTER_DAYS * 86_400_000
    })
  })
}

export function latestSweeps(sweeps: SweepManifest[]): Map<string, string> {
  const latest = new Map<string, string>()
  for (const sweep of sweeps) for (const zone of sweep.successfulZones ?? []) {
    if (Date.parse(sweep.startedAt) > Date.parse(latest.get(zone) ?? '1970-01-01')) latest.set(zone, sweep.startedAt)
  }
  return latest
}

export function matchesZone(l: ListingFacts, q: ZoneQuery): boolean {
  if (!q.city && !q.neighborhood && !q.community) return false
  if (q.country && q.country !== l.country) return false
  return eq(l.community, q.community) || eq(l.neighborhood, q.neighborhood) || eq(l.city, q.city)
}

interface FileShape { lastSweepAt: string | null; listings: Record<string, StoredListing>; sweeps?: Record<string, SweepManifest> }

export function createFileStore(dir: string): MarketStore {
  const file = path.join(dir, 'listings.json')

  async function read(): Promise<FileShape> {
    try {
      const parsed = JSON.parse(await fs.readFile(file, 'utf8')) as FileShape
      return parsed && parsed.listings ? parsed : { lastSweepAt: null, listings: {} }
    } catch {
      return { lastSweepAt: null, listings: {} }
    }
  }

  async function write(data: FileShape): Promise<void> {
    await fs.mkdir(dir, { recursive: true })
    const tmp = `${file}.${process.pid}.tmp`
    await fs.writeFile(tmp, JSON.stringify(data), 'utf8')
    await fs.rename(tmp, file)
  }

  return {
    async upsert(listings, at = new Date()) {
      const data = await read()
      const stats: UpsertStats = { added: 0, updated: 0, priceChanges: 0 }
      for (const l of listings) {
        const prev = data.listings[l.id]
        const { stored, priceChanged } = mergeListing(prev, l, at)
        data.listings[l.id] = stored
        if (prev) stats.updated++
        else stats.added++
        if (priceChanged) stats.priceChanges++
      }
      if (!data.lastSweepAt || at.getTime() > Date.parse(data.lastSweepAt)) data.lastSweepAt = at.toISOString()
      await write(data)
      return stats
    },

    async getSweep(id) { return (await read()).sweeps?.[id] ?? null },
    async saveSweep(sweep) {
      const data = await read()
      data.sweeps = { ...data.sweeps, [sweep.id]: sweep }
      await write(data)
    },
    async query(q) {
      const data = await read()
      return stillListed(Object.values(data.listings).map(s => s.facts).filter(l => matchesZone(l, q)), latestSweeps(Object.values(data.sweeps ?? {})))
        .sort((a, b) => (b.lastUpdatedAt ?? b.observedAt).localeCompare(a.lastUpdatedAt ?? a.observedAt))
        .slice(0, q.limit ?? 300)
    },

    async stats() {
      const data = await read()
      return { total: Object.keys(data.listings).length, lastSweepAt: data.lastSweepAt }
    },
  }
}
