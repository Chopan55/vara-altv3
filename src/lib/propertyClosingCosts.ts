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
  let t = fold(raw)
  if (!t || /^otro/.test(t)) return undefined
  const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const found = new Map<string, string>() // código -> nombre del catálogo
  // «Ciudad de Buenos Aires» es CABA: se saca del texto para que no cuente además como la provincia.
  if (/\b(capital federal|caba|ciudad autonoma de buenos aires|ciudad de buenos aires)\b/.test(t)) {
    found.set('CABA', 'CABA')
    t = t.replace(/\b(capital federal|caba|ciudad autonoma de buenos aires|ciudad de buenos aires)\b/g, ' ')
  }
  if (/\b(bs as|buenos aires|gba|g b a)\b/.test(t)) found.set('BUENOS_AIRES', 'Buenos Aires')
  const entries = Object.entries(ONBOARDING_PROVINCE_TO_CODE).filter(([k]) => !/^Otro/.test(k) && k !== 'Buenos Aires' && k !== 'CABA')
  // Más largas primero y se consumen: «Estado de México» no cuenta también como «México».
  for (const [k, code] of entries.sort((x, y) => y[0].length - x[0].length)) {
    const re = new RegExp(`\\b${esc(fold(k))}\\b`)
    if (re.test(t)) { found.set(code, k); t = t.replace(re, ' ') }
  }
  // Un código de provincia tal cual (BUENOS_AIRES, NUEVO_LEON): se traduce al nombre del catálogo.
  if (found.size === 0 && PROVINCE_MAP[raw]) {
    const name = Object.entries(ONBOARDING_PROVINCE_TO_CODE).find(([k, c]) => c === raw && !/^Otro/.test(k))?.[0]
    if (name) found.set(raw, name)
  }
  // Si el texto nombra más de una jurisdicción («Av. Buenos Aires 123, Rosario, Santa Fe») no se adivina: sin cálculo.
  return found.size === 1 ? [...found.values()][0] : undefined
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
