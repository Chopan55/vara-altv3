import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ListingFacts } from '@/lib/analysis/types'

const session = vi.hoisted(() => ({ user: null as { id: string; email: string } | null }))
const storeRows = vi.hoisted(() => ({ rows: [] as ListingFacts[], fail: false }))
const geo = vi.hoisted(() => ({ point: null as { lat: number; lng: number } | null, calls: [] as string[] }))

vi.mock('@/lib/analysis/market/geocode', () => ({
  geocodeAddress: async (address: string) => { geo.calls.push(address); return geo.point },
}))

vi.mock('@/lib/analysis/aiSession', () => ({ serverSessionUser: async () => session.user }))
vi.mock('@/lib/analysis/market', () => ({
  getMarketStore: () => ({
    query: async () => { if (storeRows.fail) throw new Error('boom'); return storeRows.rows },
    upsert: async () => ({ added: 0, updated: 0, priceChanges: 0 }),
    stats: async () => ({ total: 0, lastSweepAt: null }),
  }),
}))

import { NEARBY_MAX_BODY_BYTES, NEARBY_RATE, POST } from '@/app/api/v3/market/nearby/route'

const C = { lat: -34.45, lng: -58.9 }
const north = (m: number) => ({ lat: C.lat + m / 111_195, lng: C.lng })
let n = 0
const listing = (ppm: number, m: number): ListingFacts => ({
  id: `r${++n}`, source: 'zonaprop', country: 'AR', city: 'Pilar', priceProvenance: 'ASKING_PRICE',
  status: 'active', observedAt: '2026-11-30T00:00:00.000Z', kind: 'house', price: ppm * 200, currency: 'USD',
  coveredArea: 200, ...north(m),
})

const post = (body: unknown, raw = false) =>
  POST(new Request('http://localhost/api/v3/market/nearby', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: raw ? (body as string) : JSON.stringify(body),
  }))

const ok = { lat: C.lat, lng: C.lng, radiusM: 1000, city: 'Pilar', currency: 'USD', price: 300_000, coveredArea: 200 }

describe('POST /api/v3/market/nearby', () => {
  beforeEach(() => {
    session.user = { id: `u${Math.random()}`, email: 'test@example.com' }
    storeRows.fail = false
    geo.point = null
    geo.calls = []
    storeRows.rows = [1400, 1450, 1500, 1550, 1600].map((p, i) => listing(p, 100 + i * 50))
  })

  it('sin sesión: 401 y no consulta nada', async () => {
    session.user = null
    expect((await post(ok)).status).toBe(401)
  })

  it('con sesión y datos válidos: resumen y avisos sin coordenadas, sin caché', async () => {
    const res = await post(ok)
    expect(res.status).toBe(200)
    expect(res.headers.get('Cache-Control')).toMatch(/no-store/)
    const json = await res.json()
    expect(json.summary.subject.position).toBe('WITHIN')
    expect(JSON.stringify(json)).not.toMatch(/"lat"|"lng"/)
  })

  it('cuerpo que no es JSON: 400', async () => {
    expect((await post('{no es json', true)).status).toBe(400)
  })

  it('datos inválidos: 400 con mensaje claro', async () => {
    const res = await post({ ...ok, radiusM: 0 })
    expect(res.status).toBe(400)
    expect((await res.json()).error).toMatch(/radio/i)
  })

  it('falla del almacén: 503 sin filtrar el detalle interno', async () => {
    storeRows.fail = true
    const res = await post(ok)
    expect(res.status).toBe(503)
    expect(JSON.stringify(await res.json())).not.toMatch(/boom/)
  })

  it('con una dirección en vez de coordenadas, la convierte en el servidor', async () => {
    geo.point = { lat: C.lat, lng: C.lng }
    const res = await post({ ...ok, lat: undefined, lng: undefined, address: 'Calle Test 123, Pilar' })
    expect(res.status).toBe(200)
    expect(geo.calls).toEqual(['Calle Test 123, Pilar'])
    expect((await res.json()).summary.subject.position).toBe('WITHIN')
  })

  it('si no se puede ubicar la dirección: 422 y no inventa un resultado', async () => {
    geo.point = null
    const res = await post({ ...ok, lat: undefined, lng: undefined, address: 'Lugar Que No Existe 999' })
    expect(res.status).toBe(422)
    expect((await res.json()).error).toMatch(/No pudimos ubicar/)
  })

  it('con coordenadas no consulta el servicio de direcciones', async () => {
    await post(ok)
    expect(geo.calls).toEqual([])
  })

  it('un pedido demasiado grande: 413', async () => {
    const res = await post({ ...ok, address: 'x'.repeat(NEARBY_MAX_BODY_BYTES + 10) })
    expect(res.status).toBe(413)
  })

  it('el tope de tamaño cuenta bytes, no caracteres: tildes y emojis no lo esquivan', async () => {
    // Cada «ñ» pesa 2 bytes: menos caracteres que el tope, más bytes que el tope.
    const res = await post({ ...ok, address: 'ñ'.repeat(Math.floor(NEARBY_MAX_BODY_BYTES / 2) + 50) })
    expect(res.status).toBe(413)
  })

  it('pasado el tope por hora: 429', async () => {
    const user = { id: 'tope-usuario', email: 'tope@example.com' }
    session.user = user
    for (let i = 0; i < NEARBY_RATE.perHour; i++) expect((await post(ok)).status).toBe(200)
    const res = await post(ok)
    expect(res.status).toBe(429)
    expect(res.headers.get('Retry-After')).toBe('3600')
  })
})
