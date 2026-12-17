import { describe, it, expect } from 'vitest'
import { estimateOrdinaryStamp2026 } from '@/lib/stampRules2026'
const base = { jurisdiction: 'CABA' as const, date: '2026-12-11', priceUSD: 100000, fxARSperUSD: 1500, fiscalBaseARS: 100000000, virARS: null, buyerShare: .5, ordinaryNonExemptSaleConfirmed: true }
describe('2026 ordinary stamp duty', () => {
  it('uses 2.7% below or at CABA threshold', () => {
    expect(estimateOrdinaryStamp2026(base)?.rate).toBe(.027)
    expect(estimateOrdinaryStamp2026({...base, fiscalBaseARS:226100000})?.rate).toBe(.027)
  })
  it('uses 3.5% above threshold, including higher VIR', () => {
    expect(estimateOrdinaryStamp2026({...base,virARS:226100001})?.rate).toBe(.035)
  })
  it('uses PBA ordinary rate of 2%', () => {
    const r=estimateOrdinaryStamp2026({...base,jurisdiction:'BUENOS_AIRES',priceUSD:500000})
    expect(r?.rate).toBe(.02)
    expect(r?.buyerUSD).toBe(5000)
    expect(r?.sellerUSD).toBe(5000)
  })
  it('uses maximum of three bases', () => {
    expect(estimateOrdinaryStamp2026({...base,virARS:300000000})?.taxableBase).toBe(300000000)
  })
  it('rejects unknown eligibility and expired or invalid dates', () => {
    for(const date of ['2027-01-01','2025-12-31','2026-02-30','']) expect(estimateOrdinaryStamp2026({...base,date})).toBeNull()
    expect(estimateOrdinaryStamp2026({...base,ordinaryNonExemptSaleConfirmed:false})).toBeNull()
  })
  it('requires fiscal base and exchange rate', () => {
    expect(estimateOrdinaryStamp2026({...base,fxARSperUSD:0})).toBeNull()
    expect(estimateOrdinaryStamp2026({...base,fiscalBaseARS:0})).toBeNull()
  })
})
