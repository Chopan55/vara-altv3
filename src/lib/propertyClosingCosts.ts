import { generateChecklist, resolveProvinceCode } from '@/lib/regulations'
import { ONBOARDING_PROVINCE_TO_CODE, PROVINCE_MAP } from '@/data/regulations/provinces'
import type { CountryCode, Currency } from '@/types'

export type PropertyClosingCosts =
  | { known: false; reason: 'NO_PRICE' | 'NOT_USD' | 'NO_JURISDICTION' }
  | { known: true; min: number; max: number; percentMin: number; percentMax: number; confidence: 'VERIFIED' | 'PARTIAL' | 'ESTIMATED'; provinceName: string }

/**
 * Gastos de compra (sellos, escribanía, registro, certificados) de una propiedad, calculados por el motor regulatorio
 * de su provincia o estado. Nunca un porcentaje fijo: cada jurisdicción tiene el suyo. El motor trabaja en USD.
 */
export function propertyClosingCosts(p: { price: number; currency: Currency; province: string; country?: CountryCode }): PropertyClosingCosts {
  if (!(p.price > 0)) return { known: false, reason: 'NO_PRICE' }
  if (p.currency !== 'USD') return { known: false, reason: 'NOT_USD' }
  // Solo con una provincia o estado reconocido: si no, el motor cae a Buenos Aires o CDMX y mostraría costos de otro lugar.
  const known = (ONBOARDING_PROVINCE_TO_CODE[p.province] && !/^Otro/.test(p.province)) || Boolean(PROVINCE_MAP[p.province])
  if (!known) return { known: false, reason: 'NO_JURISDICTION' }
  const code = resolveProvinceCode(p.province, p.country)
  const c = generateChecklist(code, 'BUY_PROPERTY', p.price, p.country)
  const t = c.costs.totalBuyer
  return {
    known: true,
    min: Math.round(t.min), max: Math.round(t.max),
    percentMin: t.percentMin, percentMax: t.percentMax,
    confidence: c.dataConfidence === 'VERIFIED' ? 'VERIFIED' : c.dataConfidence === 'PARTIAL' ? 'PARTIAL' : 'ESTIMATED',
    provinceName: c.provinceName,
  }
}
