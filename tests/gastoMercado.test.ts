import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'

vi.mock('@/lib/analysis/market/geocode', () => ({ geocodeAddress: vi.fn(async () => ({ lat: -34.58, lng: -58.42 })) }))

import { POST } from '@/app/api/v3/market/online/route'
import { claimDailyRead } from '@/lib/analysis/market/readQuota'

const net = vi.fn(async () => new Response(JSON.stringify({ snapshot_id: 'sd_abc123' }), { status: 200 }))
let ip = 0
const call = (subject: object) => POST(new Request('http://x/api/v3/market/online', {
  method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.9.0.${++ip}` },
  body: JSON.stringify({ subject, radiusM: 5000 }),
}))

describe('la búsqueda online no gasta sola', () => {
  const original = { ...process.env }
  beforeEach(() => {
    process.env.BRIGHTDATA_API_KEY = 'clave-de-prueba'
    process.env.VARA_BRIGHTDATA_LIVE_ENABLED = 'true'
    delete process.env.MARKET_ONLINE_ENABLED
    vi.stubGlobal('fetch', net); net.mockClear()
  })
  afterEach(() => { process.env = { ...original }; vi.unstubAllGlobals() })

  it('apagada por defecto, aunque Bright Data esté prendido', async () => {
    const res = await call({ country: 'AR', neighborhood: 'Palermo' })
    expect((await res.json()).state).toBe('disabled')
    expect(net).not.toHaveBeenCalled()
  })

  it('prendida, solo acepta zonas de la lista', async () => {
    process.env.MARKET_ONLINE_ENABLED = '1'
    const res = await call({ country: 'AR', neighborhood: 'zona-inventada' })
    expect(res.status).toBe(400)
    expect(net).not.toHaveBeenCalled()
  })

  it('prendida, el link a barrer sale del catálogo y no del texto recibido', async () => {
    process.env.MARKET_ONLINE_ENABLED = '1'
    const res = await call({ country: 'AR', neighborhood: 'Palermo Soho' })
    expect((await res.json()).state).toBe('starting')
    const body = String((net.mock.calls[0] as unknown as [string, RequestInit])[1].body)
    expect(body).toContain('-venta-palermo.html')
    expect(body).not.toContain('soho')
  })

  it('el análisis no la dispara por su cuenta', () => {
    const hook = readFileSync('src/components/buy-v3/useBuyAnalysis.ts', 'utf8')
    expect(hook).not.toMatch(/void searchOnline\(analysis\.subjectProperty/)
  })
})

describe('tope diario de lecturas pagas', () => {
  it('corta cuando la base dice que no', async () => {
    expect(await claimDailyRead(async () => ({ data: false, error: null }))).toBe(false)
  })
  it('sin la migración aplicada no rompe la lectura', async () => {
    expect(await claimDailyRead(async () => ({ data: null, error: { code: 'PGRST202' } }))).toBe(true)
    expect(await claimDailyRead(null)).toBe(true)
  })
})
