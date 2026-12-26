import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createFileStore, type MarketStore } from '@/lib/analysis/market/store'
import {
  ensureLiveComparables, LIVE_LIMITS, liveLinkKey, pollLiveComparables,
  type LiveClaim, type LiveDb, type LiveRow,
} from '@/lib/analysis/market/live'
import { listingsFromZonaprop } from '@/lib/analysis/market/zonaprop'
import { analyzeProperty } from '@/lib/analysis/run'
import { NOW, scrape } from './fixtures'

const ON = { MARKET_LIVE_ENABLED: '1' }
const SUBJECT_URL = 'https://www.zonaprop.com.ar/propiedades/clasificado/veclapin-depto-en-palermo-55000001.html?utm=x'

/** Base en memoria con las mismas reglas que `market_live_claim` (la SQL real se prueba en tests/db/marketLive.test.ts). */
function memoryDb(cap = 20): LiveDb & { rows: Map<string, LiveRow & { zone: string }>; used: () => number } {
  const rows = new Map<string, LiveRow & { zone: string }>()
  let used = 0
  return {
    rows, used: () => used,
    async claim(link, zone, dailyCap): Promise<LiveClaim> {
      const r = rows.get(link)
      if (r && r.status !== 'failed') return r.status === 'started' ? 'wait' : 'cached'
      if ([...rows.values()].some(x => x.zone === zone && x.status !== 'failed')) return 'zone_fresh'
      if (used >= Math.min(cap, dailyCap)) return 'capped'
      used++
      rows.set(link, { status: 'started', snapshotId: null, zoneSlug: zone, zone })
      return 'start'
    },
    async get(link) { return rows.get(link) ?? null },
    async setSnapshot(link, id) { rows.get(link)!.snapshotId = id },
    async finish(link, status) { rows.get(link)!.status = status },
  }
}

/** Bright Data falso: cuenta cuántas veces se le pide algo y devuelve avisos sintéticos de Palermo. */
function fakeBrightData(records: Record<string, unknown>[], ready = true) {
  const calls: string[] = []
  const fetchImpl = async (input: string, init?: RequestInit) => {
    calls.push(`${init?.method ?? 'GET'} ${input}`)
    const json = (body: unknown) => ({ ok: true, status: 200, json: async () => body }) as unknown as Response
    if (input.includes('/trigger')) return json({ snapshot_id: 'sd_live1' })
    if (input.includes('/progress/')) return json({ status: ready ? 'ready' : 'running', records: records.length, errors: 0 })
    if (input.includes('/snapshot/')) return json(records)
    throw new Error(`inesperado ${input}`)
  }
  return { calls, bd: { apiKey: 'k', fetchImpl } }
}

const palermoRecords = (n = 10) => Array.from({ length: n }, (_, i) => ({
  url: `https://www.zonaprop.com.ar/propiedades/clasificado/t-${70000000 + i}.html`,
  posting_id: String(70000000 + i),
  Title: `Departamento ${['luminoso', 'moderno', 'amplio', 'reciclado', 'clásico', 'oficina', 'esquina', 'balcón', 'torre', 'ph'][i]} en Palermo ${['norte', 'sur', 'este', 'oeste', 'centro', 'alto', 'bajo', 'viejo', 'nuevo', 'chico'][i]}`,
  Precio: 190000 + i * 5000, Currency: 'USD', Fecha_de_publicacion: '10/15/26',
  Dimension_propiedad: 65 + i, Dimension_terreno: 70 + i, Ambientes: 3, Banos: 1, Dormitorios: 2,
  Tipo: 'Departamento', Nueva_usada: '15 años', Zona: 'Capital Federal', Zona2: 'Capital Federal', Zona3: 'Palermo',
  estatus: 'online', Imagenes: [`https://img.test/p/foto-${i}-palermo.jpg`],
}))

let dir: string
let store: MarketStore
beforeEach(async () => { dir = await fs.mkdtemp(path.join(os.tmpdir(), 'vara-live-')); store = createFileStore(dir) })
afterEach(async () => { await fs.rm(dir, { recursive: true, force: true }) })

const palermo = scrape({
  title: 'Departamento 3 ambientes en Palermo', neighborhood: 'Palermo', city: 'Capital Federal',
  propertyType: 'Departamento', bedrooms: 2, bathrooms: 1, coveredM2: 70, totalM2: 75, price: 210_000, url: SUBJECT_URL,
} as never)
const where = { url: SUBJECT_URL, neighborhood: 'Palermo', city: 'Capital Federal' }
const rangeOf = async () => (await analyzeProperty({
  scrape: palermo, now: NOW,
  providers: [{ name: 'Avisos de Zonaprop', fetch: () => store.query({ neighborhood: 'Palermo', city: 'Capital Federal', limit: 300 }) }],
})).pricePositioning.comparableListingRange

describe('comparables en vivo', () => {
  it('aviso de Palermo con la base vacía: trae comparables y el análisis muestra un rango', async () => {
    const db = memoryDb(); const { bd, calls } = fakeBrightData(palermoRecords())
    expect(await rangeOf()).toBeNull() // antes: base vacía, sin rango

    const t0 = Date.now()
    expect(await ensureLiveComparables(where, { db, store, bd, env: ON })).toEqual({ state: 'started', zone: 'palermo' })
    expect(await pollLiveComparables(SUBJECT_URL, { db, store, bd, env: ON })).toEqual({ state: 'ready' })
    const ms = Date.now() - t0

    const range = await rangeOf() // después: hay rango
    expect(range).not.toBeNull()
    expect(range!.low).toBeGreaterThan(150_000)
    expect(range!.high).toBeLessThan(260_000)
    expect(ms).toBeLessThan(2000) // con Bright Data simulado; el tiempo real se mide en staging
    expect(calls.filter(c => c.includes('/trigger'))).toHaveLength(1)
  })

  it('pide un barrido CHICO de la zona: tope fijo por link, no lo elige quien llama', async () => {
    const db = memoryDb(); const { bd, calls } = fakeBrightData(palermoRecords())
    await ensureLiveComparables({ ...where, limit: 5000 } as never, { db, store, bd, env: ON })
    const trigger = calls.find(c => c.includes('/trigger'))!
    expect(trigger).toContain(`limit_per_input=${LIVE_LIMITS.perLink}`)
  })

  it('el mismo link dos veces no vuelve a gastar (caché por link normalizado)', async () => {
    const db = memoryDb(); const { bd, calls } = fakeBrightData(palermoRecords())
    await ensureLiveComparables(where, { db, store, bd, env: ON })
    const again = await ensureLiveComparables({ ...where, url: SUBJECT_URL.replace('?utm=x', '?otra=1#frag') }, { db, store, bd, env: ON })
    expect(again.state).toBe('wait')
    expect(calls.filter(c => c.includes('/trigger'))).toHaveLength(1)
    expect(liveLinkKey(SUBJECT_URL)).toBe(liveLinkKey(SUBJECT_URL.toUpperCase().replace('HTTPS', 'https').replace('WWW.ZONAPROP.COM.AR', 'www.zonaprop.com.ar')))
  })

  it('otro aviso de la misma zona no dispara otro barrido', async () => {
    const db = memoryDb(); const { bd, calls } = fakeBrightData(palermoRecords())
    await ensureLiveComparables(where, { db, store, bd, env: ON })
    const other = await ensureLiveComparables({ ...where, url: 'https://www.zonaprop.com.ar/propiedades/clasificado/x-55000002.html' }, { db, store, bd, env: ON })
    expect(other.state).toBe('zone_fresh')
    expect(calls.filter(c => c.includes('/trigger'))).toHaveLength(1)
  })

  it('el tope diario corta', async () => {
    const db = memoryDb(); const { bd, calls } = fakeBrightData(palermoRecords())
    const env = { ...ON, MARKET_LIVE_DAILY_CAP: '1' }
    expect((await ensureLiveComparables(where, { db, store, bd, env })).state).toBe('started')
    const belgrano = await ensureLiveComparables({ url: 'https://www.zonaprop.com.ar/propiedades/clasificado/y-55000003.html', neighborhood: 'Belgrano' }, { db, store, bd, env })
    expect(belgrano.state).toBe('capped')
    expect(calls.filter(c => c.includes('/trigger'))).toHaveLength(1)
  })

  it('con comparables suficientes en la zona no gasta nada', async () => {
    const db = memoryDb(); const { bd, calls } = fakeBrightData(palermoRecords())
    const { listingsFromZonaprop } = await import('@/lib/analysis/market/zonaprop')
    await store.upsert(listingsFromZonaprop(palermoRecords(10), NOW), NOW)
    expect((await ensureLiveComparables(where, { db, store, bd, env: ON })).state).toBe('have')
    expect(calls).toHaveLength(0)
  })

  it('interruptor apagado: no hace nada (la app funciona como antes)', async () => {
    const db = memoryDb(); const { bd, calls } = fakeBrightData(palermoRecords())
    expect((await ensureLiveComparables(where, { db, store, bd, env: {} })).state).toBe('disabled')
    expect((await ensureLiveComparables(where, { db, store, bd, env: { MARKET_LIVE_ENABLED: 'true' } })).state).toBe('disabled')
    expect((await pollLiveComparables(SUBJECT_URL, { db, store, bd, env: {} })).state).toBe('disabled')
    expect(calls).toHaveLength(0)
  })

  it('aviso de otro portal conocido (MercadoLibre) en una zona del catálogo: también completa la zona', async () => {
    const db = memoryDb(); const { bd, calls } = fakeBrightData(palermoRecords())
    const ml = 'https://departamento.mercadolibre.com.ar/MLA-1234567890-depto-palermo-_JM?utm=x'
    expect((await ensureLiveComparables({ ...where, url: ml }, { db, store, bd, env: ON })).state).toBe('started')
    expect(liveLinkKey(ml)).toMatch(/^u-[0-9a-f]{32}$/)
    expect(liveLinkKey(ml)).toBe(liveLinkKey(ml.toUpperCase().replace('HTTPS', 'https').replace('_JM?UTM=X', '_JM')))
    expect(calls.filter(c => String(c).includes('/trigger'))).toHaveLength(1)
  })

  it('aviso de un portal de México en un barrio homónimo (San Isidro): no gasta', async () => {
    const db = memoryDb(); const { bd, calls } = fakeBrightData(palermoRecords())
    const url = 'https://www.inmuebles24.com/propiedades/casa-en-san-isidro-1.html'
    expect((await ensureLiveComparables({ url, neighborhood: 'San Isidro', city: 'Zapopan' }, { db, store, bd, env: ON })).state).toBe('unsupported')
    expect(calls).toHaveLength(0)
  })

  it('avisos de otro barrio de CABA no cuentan como comparables de Palermo', async () => {
    const belgrano = palermoRecords().map(r => ({ ...r, Zona3: 'Belgrano' }))
    await store.upsert(listingsFromZonaprop(belgrano))
    const db = memoryDb(); const { bd } = fakeBrightData(palermoRecords())
    expect((await ensureLiveComparables(where, { db, store, bd, env: ON })).state).toBe('started')
  })

  it('el barrido termina sin ningún aviso útil: queda fallido, no listo', async () => {
    const db = memoryDb(); const { bd } = fakeBrightData([{ input: { url: 'x' }, error: 'blocked' }])
    await ensureLiveComparables(where, { db, store, bd, env: ON })
    expect((await pollLiveComparables(SUBJECT_URL, { db, store, bd, env: ON })).state).toBe('failed')
    expect([...db.rows.values()][0].status).toBe('failed')
  })

  it('link de otro portal pero sin https, o de un sitio cualquiera: no tiene clave', () => {
    expect(() => liveLinkKey('http://departamento.mercadolibre.com.ar/MLA-1-x')).toThrow()
    expect(() => liveLinkKey('https://mercadolibre.com.ar.evil.test/MLA-1-x')).toThrow()
  })

  it('zona fuera del catálogo o link que no es de Zonaprop: no se pide nada', async () => {
    const db = memoryDb(); const { bd, calls } = fakeBrightData(palermoRecords())
    expect((await ensureLiveComparables({ ...where, neighborhood: 'Atlantis', city: 'Mar' }, { db, store, bd, env: ON })).state).toBe('unsupported')
    expect((await ensureLiveComparables({ ...where, url: 'https://evil.test/propiedades/x-1.html' }, { db, store, bd, env: ON })).state).toBe('unsupported')
    expect((await ensureLiveComparables({ ...where, url: 'http://169.254.169.254/' }, { db, store, bd, env: ON })).state).toBe('unsupported')
    expect(calls).toHaveLength(0)
  })

  it('la respuesta nunca incluye avisos (no sirve para bajar el catálogo)', async () => {
    const db = memoryDb(); const { bd } = fakeBrightData(palermoRecords())
    const a = await ensureLiveComparables(where, { db, store, bd, env: ON })
    const b = await pollLiveComparables(SUBJECT_URL, { db, store, bd, env: ON })
    for (const out of [a, b]) expect(Object.keys(out).every(k => k === 'state' || k === 'zone')).toBe(true)
  })

  it('si Bright Data falla, el pedido queda como fallido y no se muestra el error interno', async () => {
    const db = memoryDb()
    const bd = { apiKey: 'secreta', fetchImpl: async () => ({ ok: false, status: 500, json: async () => ({}) }) as unknown as Response }
    const out = await ensureLiveComparables(where, { db, store, bd, env: ON })
    expect(out.state).toBe('unavailable')
    expect(JSON.stringify(out)).not.toContain('secreta')
    expect(db.rows.get(liveLinkKey(SUBJECT_URL))!.status).toBe('failed')
  })

  it('si el barrido terminó pero no se puede guardar, el pedido se cierra como fallido (no queda en curso para siempre)', async () => {
    const db = memoryDb(); const { bd } = fakeBrightData(palermoRecords())
    const brokenStore: MarketStore = { ...store, upsert: async () => { throw new Error('base caída') } }
    await ensureLiveComparables(where, { db, store, bd, env: ON })
    expect((await pollLiveComparables(SUBJECT_URL, { db, store: brokenStore, bd, env: ON })).state).toBe('failed')
    expect(db.rows.get(liveLinkKey(SUBJECT_URL))!.status).toBe('failed')
  })

  it('mientras el barrido no terminó, sigue esperando', async () => {
    const db = memoryDb(); const { bd } = fakeBrightData(palermoRecords(), false)
    await ensureLiveComparables(where, { db, store, bd, env: ON })
    expect((await pollLiveComparables(SUBJECT_URL, { db, store, bd, env: ON })).state).toBe('wait')
    expect((await store.stats()).total).toBe(0)
  })
})
