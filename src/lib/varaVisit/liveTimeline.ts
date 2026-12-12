/**
 * Visita en vivo: la línea de tiempo que ve el cliente mientras el Visit Partner está en la casa.
 *
 * Sale solo de lo que la base ya registra (estado de la visita y sesión: check-in, PIN, checklist,
 * check-out). No inventa pasos ni horarios: un paso sin dato queda pendiente. Puro y testeable.
 */

import { checklistFor, type VisitBooking, type VisitSession, type VisitStatus } from '@/types/varaVisit'

export type LiveStepState = 'done' | 'current' | 'pending' | 'failed'

export interface LiveStep {
  id: string
  label: string
  state: LiveStepState
  /** Hora local HH:MM cuando la hay. */
  at: string | null
  detail?: string
}

export interface LiveTimeline {
  steps: LiveStep[]
  /** Hay algo pasando ahora: conviene refrescar seguido. */
  live: boolean
  /** Ítems del checklist marcados / total. */
  checklist: { done: number; total: number; items: { label: string; done: boolean }[] }
  headline: string
}

/** Estados en los que vale la pena mostrar el seguimiento en vivo. */
export const LIVE_STATUSES: VisitStatus[] = ['CONFIRMED', 'PARTNER_EN_ROUTE', 'ARRIVED', 'IN_PROGRESS']

function hhmm(iso: string | null): string | null {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false })
}

export function buildLiveTimeline(booking: VisitBooking, session: VisitSession | null): LiveTimeline {
  const items = checklistFor(booking.serviceType).map(i => ({ label: i.label, done: !!session?.checklistState?.[i.id] }))
  const checklist = { done: items.filter(i => i.done).length, total: items.length, items }

  const st = session?.status ?? 'NOT_STARTED'
  const aborted = st === 'ABORTED'
  const pinRejected = session?.confirmationPinStatus === 'FAILED'
  const checkedIn = !!session?.checkInAt
  const started = st === 'IN_PROGRESS' || st === 'CHECKED_OUT' || session?.confirmationPinStatus === 'CONFIRMED'
  const finished = st === 'CHECKED_OUT' || !!session?.checkOutAt
  const enRoute = booking.status === 'PARTNER_EN_ROUTE' || booking.status === 'ARRIVED' || checkedIn

  const steps: LiveStep[] = [
    { id: 'confirmed', label: 'Visita confirmada', state: 'done', at: null },
    { id: 'route', label: 'El partner va en camino', state: enRoute ? 'done' : 'pending', at: null },
    { id: 'arrived', label: 'Llegó a la propiedad', state: checkedIn ? 'done' : enRoute ? 'current' : 'pending', at: hhmm(session?.checkInAt ?? null) },
    {
      id: 'pin', label: 'PIN aceptado: empezó la visita',
      state: pinRejected ? 'failed' : started ? 'done' : checkedIn ? 'current' : 'pending',
      at: null,
      detail: pinRejected ? 'El PIN falló demasiadas veces. La visita no arranca sin tu PIN: hablá con soporte.' : checkedIn && !started ? 'Esperando tu PIN.' : undefined,
    },
    {
      id: 'checklist', label: 'Recorrido con checklist',
      state: finished ? 'done' : started ? 'current' : 'pending',
      at: null,
      detail: started ? `${checklist.done} de ${checklist.total} puntos` : undefined,
    },
    {
      id: 'checkout', label: aborted ? 'Visita frenada' : 'Visita terminada',
      state: aborted ? 'failed' : finished ? 'done' : 'pending',
      at: hhmm(session?.checkOutAt ?? null),
      detail: session?.durationMinutes ? `${session.durationMinutes} min` : undefined,
    },
    { id: 'report', label: 'Reporte de hechos', state: finished ? 'current' : 'pending', at: null, detail: finished ? 'El partner lo está cargando.' : undefined },
  ]

  const live = checkedIn && !finished && !aborted
  const headline = aborted ? 'La visita se frenó. Si necesitás, reportá un problema.'
    : finished ? 'La visita terminó. Te avisamos cuando esté el reporte.'
    : started ? 'La visita está en curso.'
    : checkedIn ? 'El partner llegó y espera tu PIN.'
    : enRoute ? 'El partner va en camino.'
    : 'Cuando el partner llegue, lo vas a ver acá en el momento.'

  return { steps, live, checklist, headline }
}
