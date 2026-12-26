import { describe, it, expect } from 'vitest'
import { earningsSummary } from '@/lib/varaVisit/partnerDashboard'
import { payoutSplit, type VisitBooking } from '@/types/varaVisit'

const NOW = new Date(2026, 11, 20, 9, 0) // 20/12/2026

const b = (id: string, date: string, status: VisitBooking['status'], price = 70000, currency: VisitBooking['currency'] = 'ARS'): VisitBooking => ({
  id, visitCode: `VIS-${id}`, requesterUserId: 'u', propertyId: null, operationId: null,
  serviceType: 'SHOW_PROPERTY', requestedDate: date, requestedTime: '10:00', durationMinutes: 60,
  locationLabel: 'Pilar', instructions: null, accessInstructions: null, guestsExpected: null,
  price, currency, assignmentMode: 'VARA_MATCH', assignedPartnerId: 'p', status,
  cancellationReason: null, createdAt: '', updatedAt: '',
})

describe('ingresos del partner', () => {
  const list = [
    b('1', '2026-12-05', 'COMPLETED'),
    b('2', '2026-12-18', 'COMPLETED', 50000),
    b('3', '2026-11-28', 'COMPLETED'),
    b('4', '2026-12-22', 'CONFIRMED'),
    b('5', '2026-12-23', 'ASSIGNED'),
    b('6', '2026-12-10', 'CANCELLED'),
    b('7', '2026-12-11', 'COMPLETED', 850, 'MXN'),
  ]
  const s = earningsSummary(list, 'ARS', NOW, payoutSplit)

  it('suma el mes con el 5% de VARA', () => {
    expect(s.month.visits).toBe(2)
    expect(s.month.gross).toBe(120000)
    expect(s.month.vara).toBe(6000)
    expect(s.month.partner).toBe(114000)
  })
  it('lo por venir son solo las confirmadas, no las pendientes de aceptar', () => {
    expect(s.upcoming.visits).toBe(1)
    expect(s.upcoming.partner).toBe(66500)
  })
  it('no cuenta canceladas ni otra moneda', () => {
    expect(s.total.visits).toBe(3)
    expect(s.completed.map(c => c.booking.id)).toEqual(['2', '1', '3'])
  })
})
