import { afterEach, describe, expect, it, vi } from 'vitest'
import { GET, POST } from '@/app/api/v3/market/live/route'

const post = (body: unknown) => new Request('http://x/api/v3/market/live', { method: 'POST', body: JSON.stringify(body) })
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks() })

describe('/api/v3/market/live', () => {
  it('apagada por defecto: no hace ninguna llamada externa', async () => {
    const f = vi.spyOn(globalThis, 'fetch')
    const res = await POST(post({ url: 'https://www.zonaprop.com.ar/propiedades/x-1.html', neighborhood: 'Palermo' }))
    expect(await res.json()).toEqual({ state: 'disabled' })
    expect(await (await GET(new Request('http://x/api/v3/market/live?url=a'))).json()).toEqual({ state: 'disabled' })
    expect(f).not.toHaveBeenCalled()
  })

  it('prendida pero sin base o sin Bright Data configurados: queda desactivada, sin romper', async () => {
    vi.stubEnv('MARKET_LIVE_ENABLED', '1')
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '')
    expect(await (await POST(post({ url: 'https://www.zonaprop.com.ar/propiedades/x-1.html' }))).json()).toEqual({ state: 'disabled' })
  })
})
