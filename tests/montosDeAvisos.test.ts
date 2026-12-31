import { describe, expect, it } from 'vitest'
import { portalNumber, currencyNextToPrice } from '@/lib/scrape/portalNumber'
import { estimateTransactionCost } from '@/lib/analysis/cost'
import '@/lib/analysis/costProviders/ar'
import '@/lib/analysis/costProviders/mx'

describe('números de un aviso', () => {
  it.each([
    ['1.234.567', 1234567], ['1,234,567', 1234567], ['US$ 185.000', 185000], ['185,000', 185000],
    ['1.234,56', 1234.56], ['1,234.56', 1234.56], ['185,5', 185.5], ['420 m²', 420], [250, 250],
  ])('%s', (raw, out) => expect(portalNumber(raw)).toBe(out))
})

describe('moneda', () => {
  it('es dólar solo si está pegada al precio', () => {
    expect(currencyNextToPrice('<b>US$ 149.000</b>', 149000)).toBe('USD')
    expect(currencyNextToPrice('<b>USD149,000</b>', 149000)).toBe('USD')
    expect(currencyNextToPrice('149.000 USD', 149000)).toBe('USD')
    expect(currencyNextToPrice('149.000 dólares', 149000)).toBe('USD')
    expect(currencyNextToPrice('1.149.000 USD', 149000)).toBeUndefined()
    expect(currencyNextToPrice('<select><option>USD</option></select> $ 149.000.000', 149000000)).toBeUndefined()
    expect(currencyNextToPrice('US$ 1.149.000', 149000)).toBeUndefined()
    expect(currencyNextToPrice('US$ 149.000.000', 149000)).toBeUndefined()
  })
})

describe('costos sin datos suficientes', () => {
  it('México sin estado: no asume CDMX', () => {
    const c = estimateTransactionCost('MX', { price: 3_000_000, currency: 'MXN' })
    expect(c.totalRange).toBeNull()
    expect(c.assumptions.join(' ')).toMatch(/estado/)
  })
  it('avisa cuando las reglas son de un año anterior', () => {
    const c = estimateTransactionCost('AR', { price: 100_000, currency: 'USD', provinceCode: 'CABA' }, new Date('2027-03-01'))
    expect(c.assumptions[0]).toMatch(/2026.*2027/)
    const now = estimateTransactionCost('AR', { price: 100_000, currency: 'USD', provinceCode: 'CABA' }, new Date('2026-12-31'))
    expect(now.assumptions.join(' ')).not.toMatch(/2027/)
  })
})
