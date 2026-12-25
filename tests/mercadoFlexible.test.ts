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
    const at = (d: string) => listing({ id: d, observedAt: `${d}T00:00:00.000Z` })
    expect(stillListed([at('2026-10-15'), at('2026-10-08'), at('2026-09-01')]).map(l => l.id))
      .toEqual(['2026-10-15', '2026-10-08'])
    expect(stillListed([at('2026-09-01')])).toHaveLength(1)
    expect(stillListed([])).toEqual([])
  })

  it('tiene las zonas cargadas como datos', () => {
    expect(MARKET_ZONES.every(z => z.url.startsWith('https://') && z.country)).toBe(true)
  })
})
