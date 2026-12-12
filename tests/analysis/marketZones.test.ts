import { describe, it, expect } from 'vitest'
import {
  DEFAULT_MARKET_ZONES, limitPerLink, parseZonesEnv, sweepZoneUrls, zoneFor, zoneUrls,
} from '@/lib/analysis/market/zones'
import { clampSweep, SWEEP_LIMITS } from '@/lib/analysis/market/brightdata'

describe('zonas de mercado (configurables)', () => {
  it('por defecto cubre CABA y GBA Norte, incluidas Palermo, Belgrano y Vicente López', () => {
    const slugs = DEFAULT_MARKET_ZONES.map(z => z.slug)
    expect(slugs).toEqual(expect.arrayContaining(['palermo', 'belgrano', 'vicente-lopez', 'pilar']))
    expect(new Set(DEFAULT_MARKET_ZONES.map(z => z.scope))).toEqual(new Set(['caba', 'gba-norte']))
  })

  it('Pilar conserva el link que ya corría antes de este cambio', () => {
    const pilar = DEFAULT_MARKET_ZONES.find(z => z.slug === 'pilar')!
    expect(zoneUrls(pilar)).toEqual(['https://www.zonaprop.com.ar/casas-venta-pilar-q-barrio-cerrado.html'])
  })

  it('el barrido por defecto es un pedido válido para Bright Data (dentro del tope total)', () => {
    const urls = sweepZoneUrls()
    expect(urls.length).toBeGreaterThan(1)
    expect(() => clampSweep({ zoneUrls: urls, limitPerZone: limitPerLink(urls.length) })).not.toThrow()
    expect(limitPerLink(urls.length) * urls.length).toBeLessThanOrEqual(SWEEP_LIMITS.maxTotal)
  })

  it('MARKET_ZONES_JSON reemplaza el catálogo sin tocar código', () => {
    const zones = parseZonesEnv(JSON.stringify([{ slug: 'rosario', label: 'Rosario', scope: 'gba-norte', aliases: ['Rosario'] }]))
    expect(zones.map(z => z.slug)).toEqual(['rosario'])
    expect(sweepZoneUrls(zones)).toContain('https://www.zonaprop.com.ar/casas-venta-rosario.html')
  })

  it('una configuración rota vuelve al catálogo por defecto en vez de dejar el barrido sin zonas', () => {
    expect(parseZonesEnv('no es json')).toBe(DEFAULT_MARKET_ZONES)
    expect(parseZonesEnv('[]')).toBe(DEFAULT_MARKET_ZONES)
    expect(parseZonesEnv(undefined)).toBe(DEFAULT_MARKET_ZONES)
  })

  it('descarta links que no son de Zonaprop y slugs inválidos', () => {
    const zones = parseZonesEnv(JSON.stringify([
      { slug: 'x/../y', aliases: ['x'] },
      { slug: 'ok', urls: ['https://evil.com/a.html', 'https://www.zonaprop.com.ar/casas-venta-ok.html'] },
    ]))
    expect(zones.map(z => z.slug)).toEqual(['ok'])
    expect(zones[0].urls).toEqual(['https://www.zonaprop.com.ar/casas-venta-ok.html'])
  })

  it('ubica un aviso por barrio, localidad o ciudad', () => {
    expect(zoneFor({ neighborhood: 'Palermo Soho', city: 'Capital Federal' })?.slug).toBe('palermo')
    expect(zoneFor({ neighborhood: 'Olivos' })?.slug).toBe('vicente-lopez')
    expect(zoneFor({ neighborhood: 'Córdoba Capital' })).toBeNull()
  })
})
