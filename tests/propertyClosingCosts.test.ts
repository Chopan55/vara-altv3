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
  it('reconoce los textos que traen los portales, sin adivinar', async () => {
    const { recognizeProvince } = await import('@/lib/propertyClosingCosts')
    expect(recognizeProvince('Bs.As. G.B.A. Zona Norte')).toBe('Buenos Aires')
    expect(recognizeProvince('Provincia de Buenos Aires')).toBe('Buenos Aires')
    expect(recognizeProvince('Capital Federal')).toBe('CABA')
    expect(recognizeProvince('Ciudad de Buenos Aires')).toBe('CABA')
    expect(recognizeProvince('Córdoba')).toBe('Córdoba')
    expect(recognizeProvince('Jalisco')).toBe('Jalisco')
    expect(recognizeProvince('Estado de México')).toBe('Estado de México')
    expect(recognizeProvince('México')).toBeUndefined()
    expect(recognizeProvince('Pilar')).toBeUndefined()
    expect(recognizeProvince('Otro')).toBeUndefined()
    expect(recognizeProvince('Cabañas')).toBeUndefined()
  })
  it('texto con más de una jurisdicción o códigos: no adivina y traduce bien', async () => {
    const { recognizeProvince, propertyClosingCosts } = await import('@/lib/propertyClosingCosts')
    expect(recognizeProvince('Av. Buenos Aires 123, Rosario, Santa Fe')).toBeUndefined()
    expect(recognizeProvince('Calle Buenos Aires, Córdoba')).toBeUndefined()
    expect(recognizeProvince('Estado de México, Ciudad de México')).toBeUndefined()
    expect(recognizeProvince('Rosario, Santa Fe')).toBeDefined()
    expect(recognizeProvince('NUEVO_LEON')).toBe('Nuevo León')
    const nl = propertyClosingCosts({ price: 100000, currency: 'USD', province: 'NUEVO_LEON', country: 'MX' })
    expect(nl.known && nl.provinceName).toBe('Nuevo León')
  })
})
