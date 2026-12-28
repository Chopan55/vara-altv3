import { afterEach, describe, expect, it, vi } from 'vitest'
import { GET } from '@/app/api/listing-photo/route'

const ask = (u: string, headers: Record<string, string> = {}) => GET(new Request(`https://itsvara.com/api/listing-photo?u=${encodeURIComponent(u)}`, { headers }))
const PHOTO = 'https://imgar.zonapropcdn.com/avisos/1/00/1200x1200/1.jpg'
const reply = (body: BodyInit, type: string) => vi.stubGlobal('fetch', vi.fn(async () => new Response(body, { headers: { 'content-type': type } })))
afterEach(() => vi.unstubAllGlobals())

describe('/api/listing-photo', () => {
  it('pasa la foto de un portal conocido sin seguir redirecciones', async () => {
    reply(new Uint8Array([1, 2, 3]), 'image/jpeg')
    const res = await ask(PHOTO, { 'sec-fetch-site': 'same-origin' })
    expect(res.status).toBe(200)
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]))
    expect(vi.mocked(fetch).mock.calls[0][1]).toMatchObject({ redirect: 'error' })
  })
  it.each(['http://imgar.zonapropcdn.com/1.jpg', 'https://169.254.169.254/latest', 'https://zonapropcdn.com.malo.com/1.jpg', 'https://malozonapropcdn.com/1.jpg', 'https://imgar.zonapropcdn.com:8443/1.jpg', 'https://a@imgar.zonapropcdn.com/1.jpg', 'file:///etc/passwd', ''])('rechaza %s sin pedirla', async u => {
    reply('x', 'image/jpeg')
    expect((await ask(u)).status).toBe(400)
    expect(fetch).not.toHaveBeenCalled()
  })
  it('rechaza lo que no es una foto, lo que pesa de más y los pedidos de otros sitios', async () => {
    reply('<html>', 'text/html')
    expect((await ask(PHOTO)).status).toBe(404)
    reply('<svg/>', 'image/svg+xml')
    expect((await ask(PHOTO)).status).toBe(404)
    reply(new Uint8Array(6_000_001), 'image/jpeg')
    expect((await ask(PHOTO)).status).toBe(413)
    expect((await ask(PHOTO, { 'sec-fetch-site': 'cross-site' })).status).toBe(403)
  })
})
