import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GEOCODE_LIMITS, cleanAddress, geocodeAddress, inCountry, resetGeocodeMemory } from '@/lib/analysis/market/geocode'

/** Respuestas SINTÉTICAS con la forma de Nominatim (valores inventados). */
const reply = (body: unknown, ok = true) => ({ ok, json: async () => body }) as unknown as Response
const pilar = [{ lat: '-34.4587', lon: '-58.9142' }]

const opts = () => {
  const fetchImpl = vi.fn(async () => reply(pilar))
  return { fetchImpl, sleep: vi.fn(async () => {}), now: vi.fn(() => 1_000_000) }
}

beforeEach(() => resetGeocodeMemory())

describe('geocodeAddress', () => {
  it('devuelve el punto y manda solo la dirección y el país, con identificador genérico', async () => {
    const o = opts()
    const p = await geocodeAddress('Av. Test 123, Pilar', 'AR', o)
    expect(p).toEqual({ lat: -34.4587, lng: -58.9142 })
    const [url, init] = o.fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toContain('countrycodes=ar')
    expect(url).toContain('limit=1')
    expect(String((init.headers as Record<string, string>)['User-Agent'])).toBe('VARA-geocoder/1.0')
    expect(JSON.stringify(init.headers)).not.toMatch(/@/)
  })

  it('usa la caché y no repite el pedido por la misma dirección', async () => {
    const o = opts()
    await geocodeAddress('Av. Test 123, Pilar', 'AR', o)
    await geocodeAddress('  av.  TEST 123,   Pilar ', 'AR', o)
    expect(o.fetchImpl).toHaveBeenCalledTimes(1)
  })

  it('dos pedidos simultáneos por la misma dirección hacen una sola consulta al servicio', async () => {
    const o = opts()
    const [a, b] = await Promise.all([
      geocodeAddress('Av. Test 123, Pilar', 'AR', o),
      geocodeAddress('av. test 123, PILAR', 'AR', o),
    ])
    expect(a).toEqual(b)
    expect(o.fetchImpl).toHaveBeenCalledTimes(1)
  })

  it('espera entre pedidos distintos (política de uso de OSM)', async () => {
    const o = opts()
    await geocodeAddress('Calle Uno 100, Pilar', 'AR', o)
    await geocodeAddress('Calle Dos 200, Pilar', 'AR', o)
    expect(o.sleep).toHaveBeenCalled()
    const waited = (o.sleep.mock.calls as unknown as number[][])[0][0]
    expect(waited).toBeGreaterThan(0)
    expect(waited).toBeLessThanOrEqual(GEOCODE_LIMITS.minGapMs)
  })

  it('direcciones muy cortas no salen a la red', async () => {
    const o = opts()
    expect(await geocodeAddress('abc', 'AR', o)).toBeNull()
    expect(o.fetchImpl).not.toHaveBeenCalled()
  })

  it('sin resultados devuelve null', async () => {
    const o = opts()
    o.fetchImpl.mockResolvedValueOnce(reply([]))
    expect(await geocodeAddress('Lugar Inexistente 999', 'AR', o)).toBeNull()
  })

  it('descarta un resultado fuera del país pedido', async () => {
    const o = opts()
    o.fetchImpl.mockResolvedValueOnce(reply([{ lat: '40.4', lon: '-3.7' }]))
    expect(await geocodeAddress('Calle Falsa 123, Madrid', 'AR', o)).toBeNull()
  })

  it('descarta coordenadas inválidas o (0,0)', async () => {
    const o = opts()
    o.fetchImpl.mockResolvedValueOnce(reply([{ lat: '0', lon: '0' }]))
    expect(await geocodeAddress('Calle Cero 123, Pilar', 'AR', o)).toBeNull()
    o.fetchImpl.mockResolvedValueOnce(reply([{ lat: 'x', lon: 'y' }]))
    expect(await geocodeAddress('Calle Texto 123, Pilar', 'AR', o)).toBeNull()
  })

  it('un error del servicio o de red devuelve null y NO se guarda en caché', async () => {
    const o = opts()
    o.fetchImpl.mockResolvedValueOnce(reply({}, false))
    expect(await geocodeAddress('Calle Error 123, Pilar', 'AR', o)).toBeNull()
    o.fetchImpl.mockRejectedValueOnce(new Error('red'))
    expect(await geocodeAddress('Calle Error 123, Pilar', 'AR', o)).toBeNull()
    expect(await geocodeAddress('Calle Error 123, Pilar', 'AR', o)).not.toBeNull()
  })

  it('acepta México con su propia caja', async () => {
    const o = opts()
    o.fetchImpl.mockResolvedValueOnce(reply([{ lat: '19.43', lon: '-99.13' }]))
    expect(await geocodeAddress('Calle Prueba 10, Ciudad de México', 'MX', o)).toEqual({ lat: 19.43, lng: -99.13 })
  })
})

describe('cleanAddress / inCountry', () => {
  it('quita caracteres de control y acota el largo', () => {
    expect(cleanAddress('Calle\n1\t2\u0000 3')).toBe('Calle 1 2 3')
    expect(cleanAddress('x'.repeat(999)).length).toBe(GEOCODE_LIMITS.maxAddressLength)
  })
  it('ubica puntos dentro y fuera de cada país', () => {
    expect(inCountry({ lat: -34.6, lng: -58.4 }, 'AR')).toBe(true)
    expect(inCountry({ lat: -34.6, lng: -58.4 }, 'MX')).toBe(false)
    expect(inCountry({ lat: 19.4, lng: -99.1 }, 'MX')).toBe(true)
  })
})
