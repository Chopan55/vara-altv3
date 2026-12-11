import { describe, expect, it } from 'vitest'
import { planPricing } from '@/lib/sellPricing'
import { reviewListing } from '@/lib/listingReview'

describe('México: no se usan referencias de precio argentinas', () => {
  it('no sugiere precio de venta', () => {
    expect(planPricing(80, 'Ciudad de México')).toBeNull()
    expect(planPricing(80, 'CABA')).not.toBeNull()
  })

  it('no compara el aviso contra la banda argentina', () => {
    const r = reviewListing({ data: { price: 200000, totalM2: 80, currency: 'USD', province: 'Ciudad de México' }, photoCount: 0 })
    expect(r.items.some(i => i.id === 'priceFit')).toBe(false)
  })
})
