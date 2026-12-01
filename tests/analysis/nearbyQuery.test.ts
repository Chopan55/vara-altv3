import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  NEARBY_QUERY, NearbyInputError, parseNearbyRequest, runNearbyQuery,
} from '@/lib/analysis/market/nearbyQuery'
import type { MarketStore } from '@/lib/analysis/market/store'
import type { ListingFacts } from '@/lib/analysis/types'

/** Punto SINTÉTICO y avisos inventados. */
const C = { lat: -34.45, lng: -58.9 }
const north = (m: number) => ({ lat: C.lat + m / 111_195, lng: C.lng })

let n = 0
const listing = (over: Partial<ListingFacts> = {}): ListingFacts => ({
  id: `q${++n}`, source: 'zonaprop', country: 'AR', city: 'Pilar',
  priceProvenance: 'ASKING_PRICE', status: 'active', observedAt: '2026-11-30T00:00:00.000Z',
  kind: 'house', price: 300_000, currency: 'USD', coveredArea: 200, ...C, ...over,
})

const fiveHouses = () => [1400, 1450, 1500, 1550, 1600].map((ppm, i) => listing({ price: ppm * 200, ...north(100 + i * 50) }))

const fakeStore = (rows: ListingFacts[]): MarketStore & { query: ReturnType<typeof vi.fn> } => ({
  upsert: vi.fn(),
  query: vi.fn(async () => rows),
  stats: vi.fn(),
}) as never

const resolved = (body: unknown) => {
  const r = parseNearbyRequest(body)
  return { ...r, lat: r.lat as number, lng: r.lng as number }
}

const valid = { lat: C.lat, lng: C.lng, radiusM: 1000, city: 'Pilar', currency: 'USD', price: 300_000, coveredArea: 200 }

describe('parseNearbyRequest', () => {
  it('acepta un pedido válido y acota el radio', () => {
    const r = parseNearbyRequest({ ...valid, radiusM: 5_000_000 })
    expect(r.radiusM).toBe(20_000)
    expect(r.city).toBe('Pilar')
  })

  it.each([
    ['sin ubicación ni dirección', { ...valid, lat: undefined, lng: undefined }],
    ['solo latitud', { ...valid, lng: undefined }],
    ['ubicación (0,0)', { ...valid, lat: 0, lng: 0 }],
    ['latitud fuera de rango', { ...valid, lat: 123 }],
    ['sin radio', { ...valid, radiusM: undefined }],
    ['radio cero', { ...valid, radiusM: 0 }],
    ['radio NaN', { ...valid, radiusM: NaN }],
    ['sin ciudad', { ...valid, city: '  ' }],
    ['moneda inválida', { ...valid, currency: 'EUR' }],
    ['tipo inválido', { ...valid, kind: 'castillo' }],
    ['precio negativo', { ...valid, price: -5 }],
    ['superficie en texto', { ...valid, coveredArea: '200' }],
  ])('rechaza: %s', (_label, body) => {
    expect(() => parseNearbyRequest(body)).toThrow(NearbyInputError)
  })

  it('acepta una dirección en lugar de coordenadas', () => {
    const r = parseNearbyRequest({ ...valid, lat: undefined, lng: undefined, address: 'Calle Test 123, Pilar', country: 'MX' })
    expect(r.lat).toBeUndefined()
    expect(r.address).toBe('Calle Test 123, Pilar')
    expect(r.country).toBe('MX')
  })

  it('rechaza cuerpos que no son objetos', () => {
    expect(() => parseNearbyRequest(null)).toThrow(NearbyInputError)
    expect(() => parseNearbyRequest('hola')).toThrow(NearbyInputError)
  })

  it('recorta textos largos', () => {
    const r = parseNearbyRequest({ ...valid, city: 'x'.repeat(500), excludeId: 'y'.repeat(500) })
    expect(r.city.length).toBe(120)
    expect(r.excludeId?.length).toBe(120)
  })
})

describe('runNearbyQuery', () => {
  beforeEach(() => { n = 0 })

  it('compara contra lo cercano y ubica el precio', async () => {
    const store = fakeStore(fiveHouses())
    const out = await runNearbyQuery(store, resolved(valid))
    expect(store.query).toHaveBeenCalledWith({ city: 'Pilar', limit: NEARBY_QUERY.storeLimit })
    expect(out.summary.used).toBe(5)
    expect(out.summary.subject.position).toBe('WITHIN')
    expect(out.scanned).toBe(5)
    expect(out.truncated).toBe(false)
  })

  it('no devuelve coordenadas, url interna ni distancias sin redondear', async () => {
    const out = await runNearbyQuery(fakeStore(fiveHouses()), resolved(valid))
    const json = JSON.stringify(out)
    expect(json).not.toMatch(/"lat"|"lng"|latitude|longitude/)
    for (const l of out.listings) expect(l.distanceM % 50).toBe(0)
  })

  it('no devuelve id ni título de terceros y solo links de portales conocidos, sin parámetros', async () => {
    const rows = [
      ...fiveHouses().slice(0, 3),
      listing({ title: 'Casa 555-1234 contactar', url: 'https://www.zonaprop.com.ar/propiedades/x-1.html?utm=1#a', ...north(120) }),
      listing({ url: 'https://evil.example/x', ...north(130) }),
      listing({ url: 'http://www.zonaprop.com.ar/x', ...north(140) }),
    ]
    const out = await runNearbyQuery(fakeStore(rows), resolved(valid))
    const json = JSON.stringify(out.listings)
    expect(json).not.toMatch(/"id"|"title"|555-1234|evil\.example|utm=|#a/)
    expect(out.listings.some(l => l.url === 'https://www.zonaprop.com.ar/propiedades/x-1.html')).toBe(true)
  })

  it('cuando se trunca, el propio resumen lo advierte', async () => {
    const rows = Array.from({ length: NEARBY_QUERY.storeLimit }, (_, i) => listing({ ...north(100 + (i % 50)) }))
    const out = await runNearbyQuery(fakeStore(rows), resolved(valid))
    expect(out.summary.notes.join(' ')).toMatch(/orientativo/)
  })

  it('limita los avisos que salen al navegador', async () => {
    const many = Array.from({ length: 40 }, (_, i) => listing({ ...north(100 + i * 10) }))
    const out = await runNearbyQuery(fakeStore(many), resolved(valid))
    expect(out.listings).toHaveLength(NEARBY_QUERY.maxListingsOut)
    expect(out.summary.found).toBe(40)
  })

  it('avisa cuando el almacén llegó al tope y puede haber más sin mirar', async () => {
    const rows = Array.from({ length: NEARBY_QUERY.storeLimit }, (_, i) => listing({ ...north(100 + (i % 50)) }))
    const out = await runNearbyQuery(fakeStore(rows), resolved(valid))
    expect(out.truncated).toBe(true)
    expect(out.notes.join(' ')).toMatch(/más recientes/)
  })

  it('con el almacén vacío lo dice y no inventa nada', async () => {
    const out = await runNearbyQuery(fakeStore([]), resolved(valid))
    expect(out.summary.pricePerM2).toBeNull()
    expect(out.listings).toEqual([])
    expect(out.notes.join(' ')).toMatch(/Todavía no hay avisos/)
  })

  it('avisa si los avisos guardados no traen ubicación', async () => {
    const sinUbicacion = [listing({ lat: undefined, lng: undefined }), listing({ lat: undefined, lng: undefined })]
    const out = await runNearbyQuery(fakeStore(sinUbicacion), resolved(valid))
    expect(out.notes.join(' ')).toMatch(/no traen ubicación/)
    expect(out.summary.found).toBe(0)
  })

  it('excluye el propio aviso por id', async () => {
    const rows = fiveHouses()
    const own = listing({ price: 9_000_000, ...north(10) })
    const out = await runNearbyQuery(fakeStore([...rows, own]), resolved({ ...valid, excludeId: own.id, price: 9_000_000 }))
    expect(out.summary.used).toBe(5)
    expect(out.summary.subject.position).toBe('ABOVE')
  })

  it('un error del almacén se propaga y no se maquilla como «sin avisos»', async () => {
    const store = fakeStore([])
    store.query.mockRejectedValueOnce(new Error('market db: consultar falló'))
    await expect(runNearbyQuery(store, resolved(valid))).rejects.toThrow(/consultar falló/)
  })
})

