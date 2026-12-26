import { describe, expect, it } from 'vitest'
import { parsePastedText } from '@/lib/scrape/pastedText'
import { asCurrency, countryFromText, countryFromUrl } from '@/lib/geo'
import { EMPTY_QUICK, quickToResult } from '@/lib/manualProperty'
import { subjectFromScrape, flattenSubject } from '@/lib/analysis/normalize'
import { classifyScope } from '@/lib/analysis/retrieval'
import { matchesZone, stillListed } from '@/lib/analysis/market/store'
import { MARKET_ZONES } from '@/lib/analysis/market/zones'
import type { ListingFacts } from '@/lib/analysis/types'

const MX = `Departamento en venta en Col. Del Valle
Calle Amores 1234, Benito Juárez, Ciudad de México
$3,500,000 MXN
Mantenimiento $2,500
85 m² construidos
90 m² de terreno
2 recámaras
2 baños`

const listing = (p: Partial<ListingFacts>): ListingFacts => ({
  id: 'x', url: 'https://x', source: 'Zonaprop', country: 'AR', priceProvenance: 'ASKING_PRICE',
  status: 'active', observedAt: '2026-10-15T00:00:00.000Z', ...p,
})

describe('país y moneda', () => {
  it('reconoce el país por la dirección o por el texto', () => {
    expect(countryFromUrl('https://www.inmuebles24.com/propiedades/x.html')).toBe('MX')
    expect(countryFromUrl('https://departamento.mercadolibre.com.mx/MLM-1')).toBe('MX')
    expect(countryFromUrl('https://www.zonaprop.com.ar/x')).toBe('AR')
    expect(countryFromUrl('no es un link')).toBeUndefined()
    expect(countryFromText('2 recámaras')).toBe('MX')
    expect(countryFromText('2 ambientes en Caballito')).toBeUndefined()
  })

  it('no convierte una moneda que no conoce', () => {
    expect(asCurrency('MXN')).toBe('MXN')
    expect(asCurrency('CLP')).toBeUndefined()
  })
})

describe('aviso de México', () => {
  it('lee precio en pesos mexicanos, colonia, recámaras y superficies', () => {
    expect(parsePastedText(MX)).toMatchObject({
      country: 'MX', price: 3500000, currency: 'MXN', expenses: 2500, coveredM2: 85, totalM2: 90,
      bedrooms: 2, bathrooms: 2, neighborhood: 'Del Valle', city: 'Ciudad de México', address: 'Calle Amores 1234',
    })
  })

  it('lee miles con coma y dólares', () => {
    expect(parsePastedText('Casa en Zapopan, Guadalajara. USD $250,000. 1,200 m2 de terreno', 'MX'))
      .toMatchObject({ price: 250000, currency: 'USD', totalM2: 1200, city: 'Zapopan' })
  })

  it('no toma la renta ni el mantenimiento como precio de venta', () => {
    expect(parsePastedText('Depto en Polanco, renta $250,000 al mes, 90 m2', 'MX').price).toBeUndefined()
  })

  it('llega al análisis como México y en MXN', () => {
    const data = parsePastedText(MX)
    const facts = flattenSubject(subjectFromScrape({
      status: 'success', url: 'https://www.inmuebles24.com/x', portal: null, method: 'paste', data, photos: [], missingFields: [],
    }))
    expect(facts).toMatchObject({ country: 'MX', currency: 'MXN', price: 3500000 })
  })

  it('carga a mano con recámaras', () => {
    const r = quickToResult({ ...EMPTY_QUICK, country: 'MX', currency: 'MXN', neighborhood: 'Del Valle', rooms: '2', m2: '85', price: '3,500,000' }, '')
    expect(r.data).toMatchObject({ country: 'MX', currency: 'MXN', bedrooms: 2, price: 3500000 })
    expect(r.data.rooms).toBeUndefined()
    expect(r.missingFields).toEqual([])
  })
})

describe('comparables', () => {
  it('no mezcla países aunque el barrio se llame igual', () => {
    const ar = listing({ neighborhood: 'Santa Fe', country: 'AR' })
    const mx = listing({ neighborhood: 'Santa Fe', country: 'MX' })
    expect(classifyScope(ar, mx)).toBeNull()
    expect(matchesZone(mx, { country: 'AR', neighborhood: 'Santa Fe' })).toBe(false)
    expect(matchesZone(ar, { country: 'AR', neighborhood: 'Santa Fe' })).toBe(true)
  })

  it('saca los que desaparecieron de los barridos, pero no vacía todo si el barrido está apagado', () => {
    const at = (d: string) => listing({ id: d, marketSweepZones: ['zona-test'], observedAt: `${d}T00:00:00.000Z` })
    expect(stillListed([at('2026-10-15'), at('2026-10-08'), at('2026-09-01')], new Map([['zona-test', '2026-10-15T00:00:00.000Z']])).map(l => l.id))
      .toEqual(['2026-10-15', '2026-10-08'])
    expect(stillListed([at('2026-09-01')])).toHaveLength(1)
    expect(stillListed([])).toEqual([])
  })

  it('tiene las zonas cargadas como datos', () => {
    expect(MARKET_ZONES.every(z => z.url.startsWith('https://') && z.country)).toBe(true)
  })
})

describe('regresiones del mercado mexicano', () => {
  it('lee los campos abreviados publicados en Inmuebles24 (aviso 151333138)', () => {
    // Datos públicos del aviso, sin descripción comercial ni contactos.
    const d = parsePastedText('Departamento en venta\nventa MN 4,150,000\nMantenimiento MN 1,650\nAvenida Presidentes, Portales Norte, Benito Juárez\n72 m² lote\n72 m² constr.\n2 baños\n2 rec.', 'MX')
    expect(d).toMatchObject({ price: 4150000, currency: 'MXN', expenses: 1650, totalM2: 72, coveredM2: 72, bedrooms: 2, neighborhood: 'Portales Norte', city: 'Ciudad de México' })
  })
  it('no recorta centavos ni confunde la moneda explícita', () => {
    expect(parsePastedText('Casa en Zapopan\nVenta MXN 3,500,000.50\n85.5 m² construidos', 'MX')).toMatchObject({ price: 3500000.5, currency: 'MXN', coveredM2: 85.5 })
    expect(parsePastedText('Casa en Pilar\nVenta ARS 100.000.000,50\n180 m²', 'AR').price).toBe(100000000.5)
  })
  it('conserva decimales mexicanos en la carga manual', () => {
    expect(quickToResult({ ...EMPTY_QUICK, country: 'MX', currency: 'MXN', neighborhood: 'Del Valle', m2: '85.5', price: '3,500,000.50' }, '').data).toMatchObject({ price: 3500000.5, coveredM2: 85.5 })
  })
  it('no descarta zonas barridas en fechas diferentes', () => {
    const old = listing({ id: 'vieja-zona', city: 'Pilar', neighborhood: 'Mayling', observedAt: '2026-09-01T00:00:00Z' })
    const updated = listing({ id: 'otra-zona', city: 'Pilar', neighborhood: 'La Paz', observedAt: '2026-10-15T00:00:00Z' })
    expect(stillListed([old, updated])).toEqual([old, updated])
  })
})

import { userPropertyFromScrape } from '@/lib/analysis/providers'
import { fromScrapedListing } from '@/lib/comparables/model'
import { listingFromComparable } from '@/lib/analysis/normalize'
import { compFromScraped } from '@/lib/valuation/store'

it('no pierde el país al guardar y recuperar un aviso mexicano en USD', () => {
  const r = { status: 'success', url: 'https://www.inmuebles24.com/x', portal: null, method: 'paste', data: { country: 'MX', price: 180000, currency: 'USD' }, photos: [], missingFields: [] } as const
  expect(userPropertyFromScrape({ ...r, photos: [], missingFields: [] }).country).toBe('MX')
  const c = fromScrapedListing({ url: r.url, data: r.data })!
  expect(listingFromComparable(c).country).toBe('MX')
})
it('no inventa USD si el aviso tiene una moneda desconocida', () => {
  expect(fromScrapedListing({ url: 'https://x.com/1', data: { price: 300000, currency: 'CLP' } })).toBeNull()
  expect(compFromScraped('https://www.inmuebles24.com/x', { price: 3000000, currency: 'MXN' })).toBeNull()
})

it('lee un segundo aviso real mexicano (Inmuebles24 151832195)', () => {
  const d = parsePastedText('Departamento en venta\nventa MN 2,390,000\nMantenimiento MN 450\nCorregidora 444, Miguel Hidalgo 1A Seccion, Tlalpan\n68 m² lote\n68 m² constr.\n1 baño\n2 rec.', 'MX')
  expect(d).toMatchObject({ price: 2390000, currency: 'MXN', expenses: 450, totalM2: 68, coveredM2: 68, bedrooms: 2, bathrooms: 1, neighborhood: 'Miguel Hidalgo 1A Seccion' })
})
