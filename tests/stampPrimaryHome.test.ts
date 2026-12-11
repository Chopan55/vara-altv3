import { describe, it, expect } from 'vitest'
import { generateChecklist } from '@/lib/regulations'

describe('sellos de vivienda única en CABA', () => {
  const price = 150_000

  it('sin marcar vivienda única, cobra sellos sobre todo el precio', () => {
    const c = generateChecklist('CABA', 'BUY_PROPERTY', price, 'AR')
    expect(c.costs.stampTaxBuyer.minAmount).toBeCloseTo(price * 0.027 * 0.5, 5)
  })

  it('si la marcás y no hay tipo de cambio, no descuenta nada', () => {
    const full = generateChecklist('CABA', 'BUY_PROPERTY', price, 'AR')
    const marked = generateChecklist('CABA', 'BUY_PROPERTY', price, 'AR', { primaryHome: true })
    expect(marked.costs.stampTaxBuyer.minAmount).toBe(full.costs.stampTaxBuyer.minAmount)
    expect(marked.costs.stampTaxBuyer.notes).toMatch(/sin el tipo de cambio/i)
  })

  it('por debajo del tope, con el dólar que ingresa la persona, los sellos quedan en 0', () => {
    // 150.000 USD × 1.000 = $150.000.000, menos que $226.100.000
    const c = generateChecklist('CABA', 'BUY_PROPERTY', price, 'AR', { primaryHome: true, arsPerUsd: 1000 })
    expect(c.costs.stampTaxBuyer.minAmount).toBe(0)
    expect(c.costs.stampTaxBuyer.maxAmount).toBe(0)
    expect(c.costs.stampTaxSeller.minAmount).toBe(0)
    expect(c.costs.stampTaxSeller.maxAmount).toBe(0)
    expect(c.costs.notaryFeeBuyer.minAmount).toBeGreaterThan(0)
  })

  it('sobre el tope, los sellos se calculan solo sobre el excedente', () => {
    const fx = 1500
    const high = 200_000
    const excessUsd = (high * fx - 226_100_000) / fx
    const c = generateChecklist('CABA', 'BUY_PROPERTY', high, 'AR', { primaryHome: true, arsPerUsd: fx })
    const plain = generateChecklist('CABA', 'BUY_PROPERTY', high, 'AR')
    expect(c.costs.stampTaxBuyer.minAmount).toBeCloseTo(excessUsd * 0.027 * 0.5, 5)
    expect(c.costs.stampTaxBuyer.minAmount).toBeLessThan(plain.costs.stampTaxBuyer.minAmount)
    expect(c.costs.notaryFeeBuyer.minAmount).toBe(plain.costs.notaryFeeBuyer.minAmount)
    expect(c.costs.registryFee.minAmount).toBe(plain.costs.registryFee.minAmount)
  })

  it('en Provincia de Buenos Aires no aplica esta regla, aunque se marquen los mismos datos', () => {
    const plain = generateChecklist('BUENOS_AIRES', 'BUY_PROPERTY', price, 'AR')
    const marked = generateChecklist('BUENOS_AIRES', 'BUY_PROPERTY', price, 'AR', { primaryHome: true, arsPerUsd: 1000 })
    expect(marked.costs.stampTaxBuyer.minAmount).toBe(plain.costs.stampTaxBuyer.minAmount)
    expect(marked.costs.stampTaxSeller.minAmount).toBe(plain.costs.stampTaxSeller.minAmount)
    expect(marked.costs.notaryFeeBuyer.minAmount).toBe(plain.costs.notaryFeeBuyer.minAmount)
  })

  it('justo en el tope, los sellos quedan en 0', () => {
    const fx = 1000
    const atCap = 226_100_000 / fx
    const c = generateChecklist('CABA', 'BUY_PROPERTY', atCap, 'AR', { primaryHome: true, arsPerUsd: fx })
    expect(c.costs.stampTaxBuyer.minAmount).toBe(0)
    expect(c.costs.stampTaxSeller.maxAmount).toBe(0)
  })

  it('un tipo de cambio en cero o negativo no descuenta la exención', () => {
    const full = generateChecklist('CABA', 'BUY_PROPERTY', price, 'AR')
    for (const fx of [0, -1000]) {
      const c = generateChecklist('CABA', 'BUY_PROPERTY', price, 'AR', { primaryHome: true, arsPerUsd: fx })
      expect(c.costs.stampTaxBuyer.minAmount).toBe(full.costs.stampTaxBuyer.minAmount)
      expect(c.costs.stampTaxBuyer.notes).toMatch(/sin el tipo de cambio/i)
    }
  })

  it('un precio inválido no produce costos', () => {
    for (const bad of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      const c = generateChecklist('CABA', 'BUY_PROPERTY', bad, 'AR', { primaryHome: true, arsPerUsd: 1500 })
      expect(c.costs.stampTaxBuyer.minAmount).toBe(0)
      expect(c.costs.notaryFeeBuyer.minAmount).toBe(0)
      expect(c.costs.propertyValue).toBe(0)
    }
  })
})
