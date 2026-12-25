/**
 * Zonas que se barren. Sumar una zona de una fuente ya conectada es agregar una
 * fila; una fuente nueva necesita además su conversor a `ListingFacts`.
 *
 * México todavía no tiene fuente conectada (falta el conversor de Inmuebles24).
 */

import type { MarketCountry } from '@/lib/geo'

export interface MarketZone {
  country: MarketCountry
  source: 'zonaprop'
  label: string
  url: string
}

export const MARKET_ZONES: MarketZone[] = [
  {
    country: 'AR',
    source: 'zonaprop',
    label: 'Pilar · casas en barrio cerrado',
    url: 'https://www.zonaprop.com.ar/casas-venta-pilar-q-barrio-cerrado.html',
  },
]

export const zoneUrls = (): string[] => MARKET_ZONES.map(z => z.url)
