import { describe, expect, it } from 'vitest'
import { compFromScraped, subjectFromProperty } from '@/lib/valuation/store'
import { fromMeliItem, fromScrapedListing } from '@/lib/comparables/model'
import type { Property } from '@/types'

// Un precio en pesos mexicanos leído como dólares infla la comparación unas veinte veces.
describe('los pesos mexicanos no se convierten en dólares', () => {
  it('en la propiedad que se evalúa', () => {
    expect(subjectFromProperty({ price: 3_390_000, currency: 'MXN', type: 'APARTMENT' } as Property).currency).toBe('MXN')
  })
  it('en un comparable leído de un aviso', () => {
    expect(compFromScraped('https://x.mx/1', { price: 4_720_000, currency: 'MXN' })?.currency).toBe('MXN')
  })
  it('en un aviso de Mercado Libre', () => {
    expect(fromMeliItem({ id: 'MLM1', permalink: 'https://x.mx/2', price: 3_890_000, currency_id: 'MXN' })?.currency).toBe('MXN')
  })
  it('en un aviso pegado a mano', () => {
    expect(fromScrapedListing({ url: 'https://x.mx/3', data: { price: 3_480_000, currency: 'MXN' } })?.currency).toBe('MXN')
  })
})
