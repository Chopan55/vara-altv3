import { generateChecklist, resolveProvinceCode } from '@/lib/regulations'
import { ONBOARDING_PROVINCE_TO_CODE, PROVINCE_MAP } from '@/data/regulations/provinces'
import type { CountryCode, Currency } from '@/types'

export type PropertyClosingCosts =
  | { known: false; reason: 'NO_PRICE' | 'NOT_USD' | 'NO_JURISDICTION' }
  | { known: true; min: number; max: number; percentMin: number; percentMax: number; confidence: 'VERIFIED' | 'PARTIAL' | 'ESTIMATED'; provinceName: string }

const fold = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[.,]/g, ' ').replace(/\s+/g, ' ').trim()

/**
 * Los portales traen la provincia como texto libre («Bs.As. G.B.A. Zona Norte», «Provincia de Buenos Aires», «Capital Federal»).
 * Devuelve el nombre del catálogo de VARA solo si se reconoce con claridad; si no, undefined (nunca se adivina).
 */
export function recognizeProvince(raw: string): string | undefined {
  const t = fold(raw)
  if (!t || /^otro/.test(t)) return undefined
  if (/\b(capital federal|caba|ciudad autonoma|ciudad de buenos aires)\b/.test(t)) return 'CABA'
  if (/\b(bs as|buenos aires|gba|g b a)\b/.test(t)) return 'Buenos Aires'
  const keys = Object.keys(ONBOARDING_PROVINCE_TO_CODE).filter(k => !/^Otro/.test(k)).sort((a, b) => b.length - a.length)
  for (const k of keys) {
    if (new RegExp(`\\b${fold(k)}\\b`).test(t)) return k
  }
  if (PROVINCE_MAP[raw]) return raw
  return undefined
}

/**
 * Gastos de compra (sellos, escribanía, registro, certificados) de una propiedad, calculados por el motor regulatorio
 * de su provincia o estado. Nunca un porcentaje fijo: cada jurisdicción tiene el suyo. El motor trabaja en USD.
 */
export function propertyClosingCosts(p: { price: number; currency: Currency; province: string; country?: CountryCode }): PropertyClosingCosts {
  if (!(p.price > 0)) return { known: false, reason: 'NO_PRICE' }
  if (p.currency !== 'USD') return { known: false, reason: 'NOT_USD' }
  // Solo con una provincia o estado reconocido: si no, el motor cae a Buenos Aires o CDMX y mostraría costos de otro lugar.
  const name = recognizeProvince(p.province)
  if (!name) return { known: false, reason: 'NO_JURISDICTION' }
  const code = resolveProvinceCode(name, p.country)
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
