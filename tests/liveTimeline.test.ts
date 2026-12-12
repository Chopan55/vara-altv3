import { describe, it, expect } from 'vitest'
import { buildLiveTimeline } from '@/lib/varaVisit/liveTimeline'
import type { VisitBooking, VisitSession } from '@/types/varaVisit'

const booking: VisitBooking = {
  id: 'b', visitCode: 'VIS-1', requesterUserId: 'u', propertyId: null, operationId: null,
  serviceType: 'ACCOMPANY_VISIT', requestedDate: '2026-12-12', requestedTime: '11:00', durationMinutes: 45,
  locationLabel: 'Pilar', instructions: null, accessInstructions: null, guestsExpected: null,
  price: 30, currency: 'USD', assignmentMode: 'VARA_MATCH', assignedPartnerId: 'p', status: 'CONFIRMED',
  cancellationReason: null, createdAt: '', updatedAt: '',
}
const session = (over: Partial<VisitSession>): VisitSession => ({
  id: 's', bookingId: 'b', partnerId: 'p', checkInAt: null, checkInLocation: null, checkOutAt: null,
  checkOutLocation: null, confirmationPinStatus: 'PENDING', pinAttempts: 0, status: 'NOT_STARTED',
  durationMinutes: null, checklistState: {}, ...over,
})
const state = (t: ReturnType<typeof buildLiveTimeline>, id: string) => t.steps.find(s => s.id === id)?.state

describe('buildLiveTimeline', () => {
  it('sin sesión: confirmada y nada más', () => {
    const t = buildLiveTimeline(booking, null)
    expect(state(t, 'confirmed')).toBe('done')
    expect(state(t, 'arrived')).toBe('pending')
    expect(t.live).toBe(false)
  })
  it('llegó y espera el PIN', () => {
    const t = buildLiveTimeline(booking, session({ checkInAt: '2026-12-12T14:02:00Z', status: 'CHECKED_IN' }))
    expect(state(t, 'arrived')).toBe('done')
    expect(state(t, 'pin')).toBe('current')
    expect(t.headline).toContain('PIN')
    expect(t.live).toBe(true)
  })
  it('en curso muestra el avance del checklist', () => {
    const t = buildLiveTimeline(booking, session({
      checkInAt: '2026-12-12T14:02:00Z', status: 'IN_PROGRESS', confirmationPinStatus: 'CONFIRMED',
      checklistState: { access: true, rooms: true },
    }))
    expect(state(t, 'pin')).toBe('done')
    expect(state(t, 'checklist')).toBe('current')
    expect(t.checklist.done).toBe(2)
    expect(t.steps.find(s => s.id === 'checklist')?.detail).toBe(`2 de ${t.checklist.total} puntos`)
  })
  it('PIN fallido se marca como problema', () => {
    const t = buildLiveTimeline(booking, session({ checkInAt: '2026-12-12T14:02:00Z', status: 'CHECKED_IN', confirmationPinStatus: 'FAILED' }))
    expect(state(t, 'pin')).toBe('failed')
  })
  it('terminada: espera el reporte y deja de estar en vivo', () => {
    const t = buildLiveTimeline(booking, session({
      checkInAt: '2026-12-12T14:02:00Z', checkOutAt: '2026-12-12T14:46:00Z', status: 'CHECKED_OUT',
      confirmationPinStatus: 'CONFIRMED', durationMinutes: 44,
    }))
    expect(state(t, 'checkout')).toBe('done')
    expect(state(t, 'report')).toBe('current')
    expect(t.live).toBe(false)
  })
})
