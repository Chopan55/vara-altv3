/**
 * Cálculos del portal del Visit Partner: agenda, cuánto falta para la próxima visita
 * y qué le falta para subir de nivel. Puro: sin red ni base, se testea solo.
 */

import { TIER_CRITERIA, type PartnerMetrics, type PartnerTier, type TierCriteria, type VisitBooking } from '@/types/varaVisit'

/** Fecha local (YYYY-MM-DD) de un Date, sin pasar por UTC. */
export function localDateKey(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** Inicio de la visita como Date local. null si la fecha u hora no se pueden leer. */
export function startOf(b: Pick<VisitBooking, 'requestedDate' | 'requestedTime'>): Date | null {
  const [y, m, d] = b.requestedDate.split('-').map(Number)
  const [hh, mm] = (b.requestedTime || '00:00').split(':').map(Number)
  if (!y || !m || !d || Number.isNaN(hh) || Number.isNaN(mm)) return null
  return new Date(y, m - 1, d, hh, mm)
}

/** «Hoy», «Mañana» o «sáb 14 dic». */
export function dayLabel(dateKey: string, now: Date): string {
  const today = localDateKey(now)
  const t = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  if (dateKey === today) return 'Hoy'
  if (dateKey === localDateKey(t)) return 'Mañana'
  const [y, m, d] = dateKey.split('-').map(Number)
  if (!y || !m || !d) return dateKey
  return new Date(y, m - 1, d).toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' })
}

/** «en 2 h 10 min», «en 15 min», «empezó hace 5 min». */
export function relativeStart(start: Date, now: Date): string {
  const diffMin = Math.round((start.getTime() - now.getTime()) / 60000)
  const abs = Math.abs(diffMin)
  const days = Math.floor(abs / 1440)
  const h = Math.floor((abs % 1440) / 60)
  const m = abs % 60
  const span = days >= 1
    ? `${days} día${days > 1 ? 's' : ''}${h ? ` ${h} h` : ''}`
    : h ? `${h} h${m ? ` ${m} min` : ''}` : `${m} min`
  if (diffMin > 0) return `en ${span}`
  if (diffMin === 0) return 'ahora'
  return `empezó hace ${span}`
}

export interface AgendaDay { dateKey: string; label: string; bookings: VisitBooking[] }

/** Agrupa visitas por día, ordenadas por hora. Las de días ya pasados no entran. */
export function agendaGroups(bookings: VisitBooking[], now: Date): AgendaDay[] {
  const today = localDateKey(now)
  const byDay = new Map<string, VisitBooking[]>()
  for (const b of bookings) {
    if (b.requestedDate < today) continue
    const list = byDay.get(b.requestedDate) ?? []
    list.push(b)
    byDay.set(b.requestedDate, list)
  }
  return [...byDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dateKey, list]) => ({
      dateKey,
      label: dayLabel(dateKey, now),
      bookings: list.sort((a, b) => a.requestedTime.localeCompare(b.requestedTime)),
    }))
}

/** La próxima visita confirmada que todavía no terminó (incluye la que está en curso). */
export function nextVisit(bookings: VisitBooking[], now: Date): VisitBooking | null {
  const upcoming = bookings
    .map(b => ({ b, start: startOf(b) }))
    .filter((x): x is { b: VisitBooking; start: Date } => x.start !== null)
    .filter(x => x.start.getTime() + x.b.durationMinutes * 60000 > now.getTime())
    .sort((a, b) => a.start.getTime() - b.start.getTime())
  return upcoming[0]?.b ?? null
}

export interface TierProgress {
  current: TierCriteria | null
  next: TierCriteria | null
  /** Lo que falta, en frases cortas. Vacío si ya cumple lo medible. */
  gaps: string[]
  /** 0–1: cuánto del objetivo de visitas completadas ya tiene. */
  visitsShare: number
}

/** Qué le falta para el próximo nivel, solo con criterios medibles y publicados. */
export function tierProgress(tier: PartnerTier, m: PartnerMetrics): TierProgress {
  const idx = TIER_CRITERIA.findIndex(t => t.tier === tier)
  const current = idx >= 0 ? TIER_CRITERIA[idx] : null
  const next = idx >= 0 && idx < TIER_CRITERIA.length - 1 ? TIER_CRITERIA[idx + 1] : null
  if (!next) return { current, next: null, gaps: [], visitsShare: 1 }

  const gaps: string[] = []
  const missingVisits = next.minCompletedVisits - m.completedVisits
  if (missingVisits > 0) gaps.push(`${missingVisits} visita${missingVisits > 1 ? 's' : ''} completada${missingVisits > 1 ? 's' : ''} más`)
  if (next.minAverageRating !== null) {
    if (m.averageRating === null) gaps.push(`Calificación de ${next.minAverageRating} o más (todavía sin reseñas)`)
    else if (m.averageRating < next.minAverageRating) gaps.push(`Subir la calificación de ${m.averageRating.toFixed(2)} a ${next.minAverageRating}`)
  }
  if (next.minPunctualityRate !== null) {
    const target = Math.round(next.minPunctualityRate * 100)
    if (m.punctualityRate === null) gaps.push(`Puntualidad de ${target}% o más`)
    else if (m.punctualityRate < next.minPunctualityRate) gaps.push(`Puntualidad de ${Math.round(m.punctualityRate * 100)}% a ${target}%`)
  }
  if (next.maxIncidents !== null && m.incidentCount > next.maxIncidents) {
    gaps.push('Sin incidentes graves registrados')
  }
  const visitsShare = next.minCompletedVisits > 0 ? Math.min(1, m.completedVisits / next.minCompletedVisits) : 1
  return { current, next, gaps, visitsShare }
}

/** Motivos para rechazar una visita, en botones. El texto se guarda tal cual. */
export const REJECT_REASONS = [
  'No llego a ese horario',
  'Queda lejos de mi zona',
  'Tengo otra visita',
  'No me siento cómodo con esta visita',
] as const

export interface EarningsLine { visits: number; gross: number; vara: number; partner: number }
export interface EarningsSummary {
  currency: VisitBooking['currency']
  /** Visitas completadas en el mes calendario de `now`. */
  month: EarningsLine
  /** Visitas confirmadas que todavía no se hicieron (no incluye las pendientes de aceptar). */
  upcoming: EarningsLine
  /** Todas las completadas. */
  total: EarningsLine
  /** Completadas, de la más reciente a la más vieja, con su reparto. */
  completed: { booking: VisitBooking; split: { total: number; vara: number; partner: number } }[]
}

const UPCOMING_STATUSES: VisitBooking['status'][] = ['CONFIRMED', 'PARTNER_EN_ROUTE', 'ARRIVED', 'IN_PROGRESS']

function line(list: VisitBooking[], split: (n: number) => { vara: number; partner: number }): EarningsLine {
  return list.reduce<EarningsLine>((acc, b) => {
    const s = split(b.price)
    return { visits: acc.visits + 1, gross: acc.gross + b.price, vara: acc.vara + s.vara, partner: acc.partner + s.partner }
  }, { visits: 0, gross: 0, vara: 0, partner: 0 })
}

/**
 * Lo que el partner generó y lo que tiene por delante, con el reparto de VARA (payoutSplit).
 * Solo cuenta visitas en la moneda del partner. Las canceladas no suman: hoy la base no
 * distingue si una cancelación tardía se cobró, así que no se inventa ese ingreso.
 */
export function earningsSummary(
  bookings: VisitBooking[],
  currency: VisitBooking['currency'],
  now: Date,
  split: (n: number) => { total: number; vara: number; partner: number },
): EarningsSummary {
  const mine = bookings.filter(b => b.currency === currency)
  const completed = mine
    .filter(b => b.status === 'COMPLETED')
    .sort((a, b) => `${b.requestedDate} ${b.requestedTime}`.localeCompare(`${a.requestedDate} ${a.requestedTime}`))
  const monthKey = localDateKey(now).slice(0, 7)
  return {
    currency,
    month: line(completed.filter(b => b.requestedDate.startsWith(monthKey)), split),
    upcoming: line(mine.filter(b => UPCOMING_STATUSES.includes(b.status)), split),
    total: line(completed, split),
    completed: completed.map(b => ({ booking: b, split: split(b.price) })),
  }
}
