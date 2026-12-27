import { describe, expect, it } from 'vitest'
import { cabaBarrio, comparablePlace } from '@/lib/analysis/caba'
import { mapBrightDataRecord } from '@/lib/analysis/market/brightdata'
import { matchesZone } from '@/lib/analysis/market/store'
import { listingFromZonaprop } from '@/lib/analysis/market/zonaprop'
import { DEFAULT_MARKET_ZONES } from '@/lib/analysis/market/zones'
import { classifyScope, retrieveComparables } from '@/lib/analysis/retrieval'
import type { ListingFacts } from '@/lib/analysis/types'
import { NOW } from './fixtures'

/** Forma real de los avisos de CABA que guardó el barrido del 27/12/2026: el barrio en el lugar de la ciudad. */
const zp = (id: string, zona2: string, zona3?: string): ListingFacts => listingFromZonaprop({
  url: `https://www.zonaprop.com.ar/propiedades/clasificado/x-${id}.html`, posting_id: id, Tipo: 'Departamento',
  Precio: 150000 + Number(id) * 1000, Currency: 'USD', Dimension_propiedad: '50', Dormitorios: 1, Banos: 1,
  Zona2: zona2, Zona3: zona3, address: `Calle ${id} ${id}00, ${zona2}`, estatus: 'online',
}, NOW)!
const subject: ListingFacts = {
  ...zp('99', 'x'), id: 'meli-1', url: 'https://departamento.mercadolibre.com.ar/MLA-1', source: 'MercadoLibre',
  city: 'Capital Federal', neighborhood: 'Palermo',
}

describe('barrios de CABA: mismas zonas escritas distinto', () => {
  it('un aviso de MercadoLibre de Palermo encuentra los avisos de Zonaprop de Palermo', async () => {
    const store = [zp('1', 'Palermo'), zp('2', 'Palermo', 'Palermo Soho'), zp('3', 'Belgrano')]
    const r = await retrieveComparables(subject, [{ name: 't', fetch: async () => store }], { now: NOW })
    const scope = Object.fromEntries(r.matches.map(m => [m.listing.id, m.scope]))
    expect(scope).toEqual({ 'zp-1': 'NEIGHBORHOOD', 'zp-2': 'NEIGHBORHOOD', 'zp-3': 'CITY' })
    // Lo que se muestra es el dato original.
    expect(r.matches.find(m => m.listing.id === 'zp-2')!.listing.neighborhood).toBe('Palermo Soho')
  })

  it('la misma subzona vale más que el barrio', () => {
    expect(classifyScope({ ...subject, neighborhood: 'Palermo Soho' }, zp('2', 'Palermo', 'Palermo Soho'))).toBe('SAME_MICROZONE')
    expect(classifyScope({ ...subject, neighborhood: 'Palermo Soho' }, zp('1', 'Palermo'))).toBe('NEIGHBORHOOD')
  })

  it('la consulta al almacén trae el barrio pedido y no los demás de la ciudad', () => {
    const q = { city: 'Capital Federal', neighborhood: 'Palermo' }
    expect(matchesZone(zp('1', 'Palermo'), q)).toBe(true)
    expect(matchesZone(zp('3', 'Belgrano'), q)).toBe(false)
  })

  it('no confunde homónimos de otra ciudad o de otro país', () => {
    expect(cabaBarrio({ city: 'Rosario', neighborhood: 'Belgrano' })).toBeNull()
    expect(cabaBarrio({ city: 'San Isidro', neighborhood: 'Barrio Parque' })).toBeNull()
    expect(cabaBarrio({ neighborhood: 'Barrio Parque' })).toBeNull()
    expect(cabaBarrio({ country: 'MX', neighborhood: 'Palermo' })).toBeNull()
    const pilar = { city: 'Pilar', neighborhood: 'Del Viso' }
    expect(comparablePlace(pilar)).toBe(pilar)
  })

  it('cubre todos los barrios de CABA que se barren, con sus otros nombres', () => {
    for (const z of DEFAULT_MARKET_ZONES.filter(x => x.scope === 'caba')) {
      expect(cabaBarrio({ city: z.label })).toBe(z.label)
      for (const a of z.aliases) expect(cabaBarrio({ city: 'CABA', neighborhood: a })).toBe(z.label)
    }
  })

  it('leer un aviso suelto de Zonaprop no pone la región como barrio', () => {
    const of = (r: Record<string, unknown>) => { const { city, neighborhood } = mapBrightDataRecord(r).data; return { city, neighborhood } }
    expect(of({ Zona: 'GBA Norte', Zona2: 'Pilar', Zona3: 'Del Viso' })).toEqual({ city: 'Pilar', neighborhood: 'Del Viso' })
    expect(cabaBarrio(of({ Zona: 'Capital Federal', Zona2: 'Palermo' }))).toBe('Palermo')
    expect(of({ Zona: 'Palermo' })).toEqual({ city: undefined, neighborhood: 'Palermo' })
  })
})
