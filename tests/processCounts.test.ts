import { describe, it, expect } from 'vitest'
import { summarizeProcess } from '@/lib/dashboard/processCounts'

describe('summarizeProcess', () => {
  it('cuenta solo lo real: visitas sin canceladas, ofertas abiertas, acuerdos aceptados', () => {
    const r = summarizeProcess({
      propertyCount: 3,
      bookings: [{ status: 'REQUESTED' }, { status: 'COMPLETED' }, { status: 'CANCELLED' }],
      offers: [{ status: 'SENT' }, { status: 'COUNTERED' }, { status: 'DRAFT' }, { status: 'REJECTED' }, { status: 'ACCEPTED' }],
    })
    expect(r).toEqual({ properties: 3, visits: 2, offers: 2, agreements: 1 })
  })
  it('sin datos: todo en cero', () => {
    expect(summarizeProcess({ propertyCount: 0, bookings: [], offers: [] })).toEqual({ properties: 0, visits: 0, offers: 0, agreements: 0 })
  })
})
