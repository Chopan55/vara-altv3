import { describe, it, expect } from 'vitest'
import { agendaGroups, dayLabel, nextVisit, relativeStart, tierProgress, startOf } from '@/lib/varaVisit/partnerDashboard'
import { EMPTY_METRICS, type VisitBooking } from '@/types/varaVisit'

const NOW = new Date(2026, 11, 12, 9, 0) // sáb 12/12/2026 09:00 local

const b = (id: string, date: string, time: string, duration = 30): VisitBooking => ({
  id, visitCode: `VIS-${id}`, requesterUserId: 'u', propertyId: null, operationId: null,
  serviceType: 'SHOW_PROPERTY', requestedDate: date, requestedTime: time, durationMinutes: duration,
  locationLabel: 'Pilar', instructions: null, accessInstructions: null, guestsExpected: null,
  price: 30, currency: 'USD', assignmentMode: 'VARA_MATCH', assignedPartnerId: 'p', status: 'CONFIRMED',
  cancellationReason: null, createdAt: '', updatedAt: '',
})

describe('fechas', () => {
  it('nombra hoy y mañana', () => {
    expect(dayLabel('2026-12-12', NOW)).toBe('Hoy')
    expect(dayLabel('2026-12-13', NOW)).toBe('Mañana')
    expect(dayLabel('2026-12-16', NOW)).not.toBe('2026-12-16')
  })
  it('dice cuánto falta o hace cuánto empezó', () => {
    expect(relativeStart(new Date(2026, 11, 12, 11, 10), NOW)).toBe('en 2 h 10 min')
    expect(relativeStart(new Date(2026, 11, 12, 9, 15), NOW)).toBe('en 15 min')
    expect(relativeStart(new Date(2026, 11, 12, 8, 55), NOW)).toBe('empezó hace 5 min')
    expect(relativeStart(new Date(2026, 11, 14, 9, 0), NOW)).toBe('en 2 días')
  })
  it('lee la fecha local sin correrla por zona horaria', () => {
    expect(startOf(b('1', '2026-12-12', '11:00'))?.getHours()).toBe(11)
  })
})

describe('agenda', () => {
  it('agrupa por día, ordena por hora y descarta días pasados', () => {
    const g = agendaGroups([b('a', '2026-12-13', '15:00'), b('b', '2026-12-12', '18:00'), b('c', '2026-12-12', '10:00'), b('d', '2026-12-10', '10:00')], NOW)
    expect(g.map(x => x.label)).toEqual(['Hoy', 'Mañana'])
    expect(g[0].bookings.map(x => x.id)).toEqual(['c', 'b'])
  })
  it('la próxima visita incluye la que está en curso', () => {
    expect(nextVisit([b('a', '2026-12-12', '08:45', 30), b('b', '2026-12-12', '10:00')], NOW)?.id).toBe('a')
    expect(nextVisit([b('a', '2026-12-12', '08:00', 30), b('b', '2026-12-12', '10:00')], NOW)?.id).toBe('b')
    expect(nextVisit([], NOW)).toBeNull()
  })
})

describe('tierProgress', () => {
  it('en formación: le faltan las visitas supervisadas para VARA Verified', () => {
    const p = tierProgress('TRAINEE', EMPTY_METRICS)
    expect(p.next?.tier).toBe('VERIFIED')
    expect(p.gaps[0]).toContain('3 visitas')
    expect(p.visitsShare).toBe(0)
  })
  it('de Verified a Pro mide calificación y puntualidad', () => {
    const p = tierProgress('VERIFIED', { ...EMPTY_METRICS, completedVisits: 20, averageRating: 4.3, punctualityRate: 0.85 })
    expect(p.gaps).toEqual(['5 visitas completadas más', 'Subir la calificación de 4.30 a 4.5', 'Puntualidad de 85% a 90%'])
    expect(p.visitsShare).toBeCloseTo(0.8)
  })
  it('en el nivel más alto no hay próximo', () => {
    expect(tierProgress('ELITE', EMPTY_METRICS).next).toBeNull()
  })
})
