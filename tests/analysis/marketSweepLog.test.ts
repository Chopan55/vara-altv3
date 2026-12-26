import { describe, expect, it } from 'vitest'
import {
  decideScheduledSweep, runScheduledSweep, SWEEP_LOG_ZONE, type SweepLog, type SweepLogEntry,
} from '@/lib/analysis/market/sweepLog'
import type { MarketStore } from '@/lib/analysis/market/store'

const NOW = new Date('2026-12-17T12:00:00Z')
const daysAgo = (d: number) => new Date(NOW.getTime() - d * 86_400_000).toISOString()
const entry = (status: SweepLogEntry['status'], d: number, snapshotId = 'sd_a'): SweepLogEntry => ({ snapshotId, status, createdAt: daysAgo(d) })

describe('barrido programado: decide con SU registro, no con el último snapshot de Bright Data', () => {
  it('sin ningún barrido programado, inicia uno', () => {
    expect(decideScheduledSweep(null, NOW)).toEqual({ action: 'start' })
  })
  it('en curso → pregunta el avance', () => {
    expect(decideScheduledSweep(entry('started', 0.5), NOW)).toEqual({ action: 'check', snapshotId: 'sd_a' })
  })
  it('en curso hace más de 3 días → se da por caído y se inicia otro', () => {
    expect(decideScheduledSweep(entry('started', 3.5), NOW)).toEqual({ action: 'start' })
  })
  it('ingresado hace menos de 7 días → no gasta', () => {
    expect(decideScheduledSweep(entry('ingested', 2), NOW)).toEqual({ action: 'idle' })
  })
  it('ingresado hace 7 días o más → inicia otro', () => {
    expect(decideScheduledSweep(entry('ingested', 7), NOW)).toEqual({ action: 'start' })
  })
  it('ingresado hace 7 días menos unos segundos (el cron no corre al mismo segundo) → inicia otro', () => {
    expect(decideScheduledSweep(entry('ingested', 6.9999), NOW)).toEqual({ action: 'start' })
  })
  it('falló → reintenta', () => {
    expect(decideScheduledSweep(entry('failed', 0.2), NOW)).toEqual({ action: 'start' })
  })
  it('fecha ilegible → inicia', () => {
    expect(decideScheduledSweep({ snapshotId: 'sd_a', status: 'ingested', createdAt: 'basura' }, NOW)).toEqual({ action: 'start' })
  })
  it('la marca de zona no es un slug válido para los comparables en vivo (no se mezclan los topes)', () => {
    expect(/^[a-z0-9-]{2,40}$/.test(SWEEP_LOG_ZONE)).toBe(false)
  })
})

function memoryLog(initial: SweepLogEntry | null = null): SweepLog & { entries: SweepLogEntry[] } {
  const entries: SweepLogEntry[] = initial ? [initial] : []
  return {
    entries,
    async latest() { return entries.at(-1) ?? null },
    async record(snapshotId) { entries.push({ snapshotId, status: 'started', createdAt: NOW.toISOString() }) },
    async finish(snapshotId, status) { entries.find(e => e.snapshotId === snapshotId)!.status = status },
  }
}

function fakeBd(progress: string, records: unknown[] = []) {
  const calls: { url: string; body?: string }[] = []
  const fetchImpl = async (input: string, init?: RequestInit) => {
    calls.push({ url: String(input), body: typeof init?.body === 'string' ? init.body : undefined })
    const u = String(input)
    const body = u.includes('/trigger') ? { snapshot_id: 'sd_nuevo' }
      : u.includes('/progress/') ? { status: progress, records: records.length }
      : records
    return { ok: true, status: 200, json: async () => body } as unknown as Response
  }
  return { calls, bd: { apiKey: 'k', fetchImpl } }
}

const memoryStore = (): MarketStore & { upserted: number } => {
  const s = {
    upserted: 0,
    async upsert(listings: unknown[]) { s.upserted += listings.length; return { added: listings.length, updated: 0, priceChanges: 0 } },
    async query() { return [] },
    async stats() { return { total: 0, lastSweepAt: null } },
  }
  return s as unknown as MarketStore & { upserted: number }
}

const URLS = ['https://www.zonaprop.com.ar/casas-venta-palermo.html', 'https://www.zonaprop.com.ar/departamentos-venta-palermo.html']

describe('corrida del cron', () => {
  it('sin registro: inicia el barrido de TODAS las zonas y lo anota', async () => {
    const log = memoryLog()
    const { bd, calls } = fakeBd('running')
    const out = await runScheduledSweep({ log, bd, store: memoryStore(), zoneUrls: URLS, now: NOW })
    expect(out).toMatchObject({ action: 'start', snapshotId: 'sd_nuevo', links: 2 })
    expect(JSON.parse(calls[0].body!)).toEqual(URLS.map(url => ({ url })))
    expect(log.entries).toEqual([{ snapshotId: 'sd_nuevo', status: 'started', createdAt: NOW.toISOString() }])
  })

  it('en curso y todavía corriendo: espera sin gastar', async () => {
    const log = memoryLog(entry('started', 0.3))
    const { bd, calls } = fakeBd('running')
    expect(await runScheduledSweep({ log, bd, store: memoryStore(), zoneUrls: URLS, now: NOW })).toEqual({ action: 'wait', status: 'running' })
    expect(calls.some(c => c.url.includes('/trigger'))).toBe(false)
  })

  it('terminó: baja, guarda y marca ingresado', async () => {
    const log = memoryLog(entry('started', 1))
    const rec = { url: 'https://www.zonaprop.com.ar/propiedades/clasificado/x-1.html', posting_id: '1', Precio: 200000, Currency: 'USD', Zona2: 'Palermo', Zona3: 'Palermo Soho', Tipo: 'Departamento' }
    const { bd } = fakeBd('ready', [rec])
    const store = memoryStore()
    const out = await runScheduledSweep({ log, bd, store, zoneUrls: URLS, now: NOW })
    expect(out).toMatchObject({ action: 'ingest', listings: 1 })
    expect(store.upserted).toBe(1)
    expect(log.entries[0].status).toBe('ingested')
  })

  it('Bright Data dice que falló: queda anotado como fallido (mañana reintenta)', async () => {
    const log = memoryLog(entry('started', 1))
    const { bd } = fakeBd('failed')
    expect(await runScheduledSweep({ log, bd, store: memoryStore(), zoneUrls: URLS, now: NOW })).toEqual({ action: 'failed' })
    expect(log.entries[0].status).toBe('failed')
  })

  it('terminó sin ningún aviso útil: queda como fallido, no como ingresado', async () => {
    const log = memoryLog(entry('started', 1))
    const { bd } = fakeBd('ready', [{ input: { url: URLS[0] }, error: 'blocked' }])
    expect(await runScheduledSweep({ log, bd, store: memoryStore(), zoneUrls: URLS, now: NOW })).toEqual({ action: 'failed' })
    expect(log.entries[0].status).toBe('failed')
  })

  it('ya ingresado esta semana: no hace nada', async () => {
    const log = memoryLog(entry('ingested', 2))
    const { bd, calls } = fakeBd('ready')
    expect(await runScheduledSweep({ log, bd, store: memoryStore(), zoneUrls: URLS, now: NOW })).toEqual({ action: 'idle' })
    expect(calls).toHaveLength(0)
  })
})
