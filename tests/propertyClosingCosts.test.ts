import { describe, it, expect } from 'vitest'
import { propertyClosingCosts } from '@/lib/propertyClosingCosts'

describe('propertyClosingCosts', () => {
  it('sin precio o en pesos no calcula (no inventa)', () => {
    expect(propertyClosingCosts({ price: 0, currency: 'USD', province: 'Buenos Aires' })).toEqual({ known: false, reason: 'NO_PRICE' })
    expect(propertyClosingCosts({ price: 100000, currency: 'ARS', province: 'Buenos Aires' })).toEqual({ known: false, reason: 'NOT_USD' })
  })
  it('en USD sale del motor: rango coherente y escala con el precio', () => {
    const a = propertyClosingCosts({ price: 100000, currency: 'USD', province: 'Buenos Aires', country: 'AR' })
    const b = propertyClosingCosts({ price: 200000, currency: 'USD', province: 'Buenos Aires', country: 'AR' })
    if (!a.known || !b.known) throw new Error('debía calcular')
    expect(a.min).toBeGreaterThan(0)
    expect(a.max).toBeGreaterThanOrEqual(a.min)
    expect(b.min).toBeGreaterThan(a.min)
  })
  it('provincia no reconocida o texto libre: no cae al default de otra jurisdicción', () => {
    expect(propertyClosingCosts({ price: 100000, currency: 'USD', province: 'Pilar' })).toEqual({ known: false, reason: 'NO_JURISDICTION' })
    expect(propertyClosingCosts({ price: 100000, currency: 'USD', province: 'Otro' })).toEqual({ known: false, reason: 'NO_JURISDICTION' })
    expect(propertyClosingCosts({ price: 100000, currency: 'USD', province: '' })).toEqual({ known: false, reason: 'NO_JURISDICTION' })
  })
  it('acepta nombre de onboarding y código de provincia', () => {
    expect(propertyClosingCosts({ price: 100000, currency: 'USD', province: 'Buenos Aires', country: 'AR' }).known).toBe(true)
    expect(propertyClosingCosts({ price: 100000, currency: 'USD', province: 'BUENOS_AIRES', country: 'AR' }).known).toBe(true)
    expect(propertyClosingCosts({ price: 100000, currency: 'USD', province: 'Jalisco', country: 'MX' }).known).toBe(true)
  })
})
