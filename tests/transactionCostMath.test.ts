import { describe, it, expect } from 'vitest'
import { commission, summarizeCosts, splitStampTax } from '@/lib/transactionCostMath'

describe('transaction cost arithmetic (synthetic cases, not legal validation)', () => {
  for (const price of [20000, 50000, 100000, 200000, 500000, 1000000, 5000000]) {
    for (const rate of [0, 1, 3, 5]) {
      for (const vat of [0, 21]) {
        it('commission: '+price+'/'+rate+'/'+vat, () => {
          const result = commission(price, rate, vat)!
          expect(result.min).toBeCloseTo(price * rate / 100 * (1 + vat / 100), 2)
          expect(result.max).toBe(result.min)
        })
      }
    }
  }
  for (const base of [100000000, 226100000, 300000000, 500000000]) {
    for (const share of [0, .25, .5, .75, 1]) {
      for (const exempt of [0, 226100000, 600000000]) {
        it('stamp split: '+base+'/'+share+'/'+exempt, () => {
          const r = splitStampTax(base, .027, share, 1500, exempt)
          expect(r.totalARS).toBeCloseTo(Math.max(0, base-exempt)*.027, 2)
          expect(r.buyerARS+r.sellerARS).toBeCloseTo(r.totalARS, 2)
          expect(r.buyerUSD+r.sellerUSD).toBeCloseTo(r.totalARS/1500, 1)
        })
      }
    }
  }
  it('reverses seller range correctly', () => {
    const r = summarizeCosts({price:200000,buyer:[{min:3000,max:5000}],seller:[{min:2000,max:4000}]})
    expect(r.buyerOutlay).toEqual({min:203000,max:205000})
    expect(r.sellerNet).toEqual({min:196000,max:198000})
    expect(r.complete).toBe(true)
  })
  it('distinguishes unknown from explicit zero', () => {
    expect(commission(200000,null,21)).toBeNull()
    expect(commission(200000,0,21)).toEqual({min:0,max:0})
    expect(summarizeCosts({price:200000,buyer:[null],seller:[]}).complete).toBe(false)
  })
  it('rejects invalid amounts', () => {
    for(const price of [0,-1,NaN,Infinity]) expect(()=>summarizeCosts({price,buyer:[],seller:[]})).toThrow()
    expect(()=>commission(200000,-1,21)).toThrow()
    expect(()=>splitStampTax(200000,.03,.5,0,0)).toThrow()
    expect(()=>summarizeCosts({price:200000,buyer:[{min:10,max:1}],seller:[]})).toThrow()
  })
})
