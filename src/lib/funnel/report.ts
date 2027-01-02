/**
 * Lectura del embudo para el panel: pasos, conversión y vuelta a la semana.
 * Funciones puras sobre los totales de `funnel_summary`.
 */

import type { FunnelSummary } from '@/lib/supabase/types'

export interface FunnelRow {
  key: 'visitors' | 'started' | 'analyzed' | 'operations' | 'invited'
  label: string
  count: number
  /** % sobre el paso anterior; null en el primero o si el anterior es 0. */
  fromPrevious: number | null
  /** % sobre las visitas; null si no hubo visitas. */
  fromVisitors: number | null
}

export function pct(part: number, total: number): number | null {
  return total > 0 ? Math.round((part / total) * 1000) / 10 : null
}

const STEPS: { key: FunnelRow['key']; label: string }[] = [
  { key: 'visitors', label: 'Visitaron VARA' },
  { key: 'started', label: 'Empezaron a analizar un aviso' },
  { key: 'analyzed', label: 'Terminaron un análisis' },
  { key: 'operations', label: 'Crearon una operación' },
  { key: 'invited', label: 'Invitaron a alguien a su operación' },
]

export function funnelRows(s: FunnelSummary): FunnelRow[] {
  // Si la base todavía no cuenta quién empezó, ese paso no se muestra (no se inventa un cero).
  const steps = STEPS.flatMap(step => {
    const count = s[step.key]
    return count === undefined ? [] : [{ ...step, count }]
  })
  return steps.map((step, i) => {
    const { count } = step
    const prev = i > 0 ? steps[i - 1].count : null
    return {
      key: step.key,
      label: step.label,
      count,
      fromPrevious: prev === null ? null : pct(count, prev),
      fromVisitors: i === 0 ? null : pct(count, s.visitors),
    }
  })
}

export interface ReturnRate {
  returned: number
  cohort: number
  rate: number | null
}

export function weekReturn(s: FunnelSummary): ReturnRate {
  return { returned: s.returned_7d, cohort: s.cohort_7d, rate: pct(s.returned_7d, s.cohort_7d) }
}

/** Cuántas visitas nuevas trae cada análisis compartido. */
export function viral(s: FunnelSummary): { shares: number; views: number; arrivals: number; arrivalsPerShare: number | null } {
  return {
    shares: s.shares,
    views: s.shared_views,
    arrivals: s.from_share,
    arrivalsPerShare: s.shares > 0 ? Math.round((s.from_share / s.shares) * 100) / 100 : null,
  }
}

export interface StuckSummary {
  /** Empezaron un análisis y no terminaron ninguno. */
  stuck: number
  /** VARA no pudo leer o analizar el aviso. */
  failed: number
  /** Se fueron sin que VARA registrara una falla (por ejemplo, durante la espera). */
  left: number
  portals: { portal: string; people: number }[]
}

/** Dónde se traban quienes empiezan un análisis; null si la base todavía no lo mide. */
export function stuckSummary(s: FunnelSummary): StuckSummary | null {
  if (s.stuck === undefined || s.stuck_failed === undefined) return null
  return { stuck: s.stuck, failed: s.stuck_failed, left: Math.max(0, s.stuck - s.stuck_failed), portals: s.failed_portals ?? [] }
}
