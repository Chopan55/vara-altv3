import { splitStampTax } from './transactionCostMath'

export const STAMP_RULES_2026 = {
  CABA: { source: 'https://www.cedom.gob.ar/legislacion/normas/leyes/RepoLeyes/anexos/al6927.html', article: 'Ley 6927, art. 34', from: '2026-01-01', through: '2026-12-31' },
  BUENOS_AIRES: { source: 'https://www.arba.gov.ar/archivos/Publicaciones/leyimpositiva2026.pdf#page=32', article: 'Ley 15558, art. 39 B.5.a', from: '2026-01-01', through: '2026-12-31' },
} as const
type Input = {
  jurisdiction: keyof typeof STAMP_RULES_2026
  date: string
  priceUSD: number
  fxARSperUSD: number
  fiscalBaseARS: number
  virARS: number | null // null only when confirmed not applicable
  buyerShare: number
  ordinaryNonExemptSaleConfirmed: boolean
}
/** Ordinary non-exempt conveyance only. No automatic exemption, boleto credit or special treatment. */
export function estimateOrdinaryStamp2026(i: Input) {
  const rule = STAMP_RULES_2026[i.jurisdiction]
  if (!rule || !/^2026-\d{2}-\d{2}$/.test(i.date) || i.date < rule.from || i.date > rule.through || !i.ordinaryNonExemptSaleConfirmed) return null
  const parsed = new Date(i.date + 'T00:00:00Z')
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0,10) !== i.date) return null
  if (![i.priceUSD,i.fxARSperUSD,i.fiscalBaseARS,i.virARS ?? 0].every(n => Number.isFinite(n) && n >= 0) || i.priceUSD <= 0 || i.fxARSperUSD <= 0 || i.fiscalBaseARS <= 0) return null
  const base = Math.max(i.priceUSD * i.fxARSperUSD, i.fiscalBaseARS, i.virARS ?? 0)
  const rate = i.jurisdiction === 'CABA' ? (base <= 226100000 ? .027 : .035) : .02
  return { ...splitStampTax(base, rate, i.buyerShare, i.fxARSperUSD, 0), rate, rule }
}
