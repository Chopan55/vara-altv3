import type { Offer } from '@/lib/offers/model'
import type { VisitBooking } from '@/types/varaVisit'

export interface ProcessCounts {
  properties: number
  visits: number
  offers: number
  agreements: number
}

/**
 * Los 4 números del proceso, siempre de datos reales (nada de estimaciones):
 * - Visitas: pedidas o hechas, sin las canceladas.
 * - Ofertas: las que siguen abiertas (enviadas o contraofertadas).
 * - Acuerdos: ofertas aceptadas.
 */
export function summarizeProcess(input: {
  propertyCount: number
  bookings: Pick<VisitBooking, 'status'>[]
  offers: Pick<Offer, 'status'>[]
}): ProcessCounts {
  return {
    properties: input.propertyCount,
    visits: input.bookings.filter(b => b.status !== 'CANCELLED').length,
    offers: input.offers.filter(o => o.status === 'SENT' || o.status === 'COUNTERED').length,
    agreements: input.offers.filter(o => o.status === 'ACCEPTED').length,
  }
}
