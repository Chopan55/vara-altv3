import { describe, expect, it, vi } from 'vitest'
import { assertPublicHost, isPrivateAddress, readCapped } from '@/lib/scrape/safeRead'

describe('direcciones internas', () => {
  it.each(['127.0.0.1', '10.0.0.8', '172.20.1.1', '192.168.0.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '::1', '::', 'fd00::1', 'fe80::1', '::ffff:127.0.0.1', '::ffff:7f00:1'])(
    '%s es privada', ip => expect(isPrivateAddress(ip)).toBe(true))
  it.each(['8.8.8.8', '200.45.1.9', '2606:4700::1111'])('%s es pública', ip => expect(isPrivateAddress(ip)).toBe(false))

  it('rechaza un dominio que apunta adentro', async () => {
    await expect(assertPublicHost(new URL('http://malo.example/'), async () => [{ address: '127.0.0.1' }])).rejects.toThrow()
    await expect(assertPublicHost(new URL('http://mixto.example/'), async () => [{ address: '8.8.8.8' }, { address: '10.0.0.1' }])).rejects.toThrow()
    await expect(assertPublicHost(new URL('http://bueno.example/'), async () => [{ address: '8.8.8.8' }])).resolves.toBeUndefined()
  })
  it('no consulta nada para un portal conocido', async () => {
    const resolve = vi.fn()
    await assertPublicHost(new URL('https://www.zonaprop.com.ar/aviso'), resolve)
    expect(resolve).not.toHaveBeenCalled()
  })
  it('rechaza puertos raros y usuario en el link', async () => {
    const ok = async () => [{ address: '8.8.8.8' }]
    await expect(assertPublicHost(new URL('http://a.example:6379/'), ok)).rejects.toThrow()
    await expect(assertPublicHost(new URL('http://u:p@a.example/'), ok)).rejects.toThrow()
  })
})

describe('tope de tamaño', () => {
  it('corta una respuesta enorme', async () => {
    expect((await readCapped(new Response('x'.repeat(5000)), 1000)).length).toBe(1000)
    expect(await readCapped(new Response('hola ñandú'), 1000)).toBe('hola ñandú')
  })
})
