/**
 * Arithmetic only. Legal rules must be sourced and validated separately.
 * Missing amounts are never silently treated as confirmed zero.
 */
export type CostRange = { min: number; max: number }
export type CostInput = { price: number; buyer: (CostRange | null)[]; seller: (CostRange | null)[] }
export function money(value: number): number {
  if (!Number.isFinite(value) || value < 0 || value > Number.MAX_SAFE_INTEGER / 100) throw new RangeError('Invalid monetary amount')
  return Math.round(value * 100) / 100
}
export function commission(price: number, percent: number | null, vatPercent: number): CostRange | null {
  money(price)
  if (!Number.isFinite(vatPercent) || vatPercent < 0 || vatPercent > 100) throw new RangeError('Invalid VAT')
  if (percent === null) return null
  if (!Number.isFinite(percent) || percent < 0 || percent > 100) throw new RangeError('Invalid commission')
  const fee = money(price * percent / 100)
  const total = money(fee + money(fee * vatPercent / 100))
  return { min: total, max: total }
}
export function summarizeCosts(input: CostInput) {
  const price = money(input.price)
  if (price <= 0) throw new RangeError('Price required')
  const sum = (lines: (CostRange | null)[]) => {
    let min = 0, max = 0, pending = 0
    for (const line of lines) {
      if (line === null) { pending++; continue }
      if (line.min > line.max) throw new RangeError('Invalid range')
      min = money(min + money(line.min))
      max = money(max + money(line.max))
    }
    return { min, max, pending }
  }
  const buyer = sum(input.buyer), seller = sum(input.seller)
  return {
    buyer, seller,
    buyerOutlay: { min: money(price + buyer.min), max: money(price + buyer.max) },
    sellerNet: { min: Math.round((price - seller.max) * 100) / 100, max: Math.round((price - seller.min) * 100) / 100 },
    complete: buyer.pending + seller.pending === 0,
  }
}
/** Reference calculation only: supply the legally applicable base in ARS. */
export function splitStampTax(baseARS: number, rate: number, buyerShare: number, fxARSperUSD: number, exemptBaseARS: number) {
  money(baseARS); money(exemptBaseARS)
  if (!Number.isFinite(rate) || rate < 0 || rate > 1 || !Number.isFinite(buyerShare) || buyerShare < 0 || buyerShare > 1 || !Number.isFinite(fxARSperUSD) || fxARSperUSD <= 0) throw new RangeError('Invalid stamp parameters')
  const taxableBase = Math.max(0, baseARS - exemptBaseARS)
  const totalARS = money(taxableBase * rate)
  const buyerARS = money(totalARS * buyerShare)
  const sellerARS = money(totalARS - buyerARS)
  return { taxableBase, totalARS, buyerARS, sellerARS, buyerUSD: money(buyerARS / fxARSperUSD), sellerUSD: money(sellerARS / fxARSperUSD) }
}
