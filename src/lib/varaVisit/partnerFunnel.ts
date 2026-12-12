/**
 * Embudo del alta de Visit Partners, para la vista interna de VARA.
 *
 * Solo cuenta lo que está en la base: perfil, ficha de verificación, capacitación y contadores de
 * visitas. El embudo es estricto: para «llegar» a una etapa hay que haber pasado todas las anteriores,
 * así el abandono entre etapas se puede leer de corrido.
 */

import type { PartnerPublicProfile, PartnerTraining, PartnerVerification } from '@/types/varaVisit'
import { SUPERVISED_VISITS_REQUIRED } from './onboardingProgress'

export interface FunnelStage {
  id: string
  label: string
  count: number
  /** Sobre el total de postulados (0–1). */
  ofTotal: number
  /** Cuántos se quedaron en la etapa anterior y no llegaron a esta. */
  dropFromPrevious: number
}

export interface PartnerFunnel {
  total: number
  stages: FunnelStage[]
  quiz: { took: number; passed: number; passRate: number | null }
  /** Días desde el alta del perfil hasta la última revisión de un partner aprobado (aproximado). */
  medianDaysToApproval: number | null
  approvedWithDates: number
  visits: { active: number; first: number; third: number; tenth: number }
}

type Partner = Pick<PartnerPublicProfile, 'id' | 'homeZoneLabel' | 'serviceTypes' | 'verifiedIdentity' | 'certified' | 'status' | 'memberSince'> & {
  metrics: Pick<PartnerPublicProfile['metrics'], 'completedVisits'>
}

export function partnerFunnel(
  partners: Partner[],
  verifications: Map<string, Pick<PartnerVerification, 'identityStatus' | 'referenceCheckStatus' | 'interviewStatus' | 'supervisedVisitsCompleted' | 'overallStatus' | 'reviewedAt'>>,
  trainings: Map<string, Pick<PartnerTraining, 'certificationStatus' | 'quizAttempts'>>,
): PartnerFunnel {
  const checks: { id: string; label: string; ok: (p: Partner) => boolean }[] = [
    { id: 'applied', label: 'Se postularon (perfil creado)', ok: () => true },
    { id: 'zone', label: 'Completaron zona y servicios', ok: p => !!p.homeZoneLabel.trim() && p.serviceTypes.length > 0 },
    { id: 'identity', label: 'Identidad verificada', ok: p => p.verifiedIdentity || verifications.get(p.id)?.identityStatus === 'VERIFIED' },
    { id: 'references', label: 'Referencias confirmadas', ok: p => verifications.get(p.id)?.referenceCheckStatus === 'VERIFIED' },
    { id: 'interview', label: 'Entrevista aprobada', ok: p => verifications.get(p.id)?.interviewStatus === 'VERIFIED' },
    { id: 'training', label: 'Capacitación certificada', ok: p => p.certified || trainings.get(p.id)?.certificationStatus === 'CERTIFIED' },
    { id: 'supervised', label: `${SUPERVISED_VISITS_REQUIRED} visitas supervisadas`, ok: p => (verifications.get(p.id)?.supervisedVisitsCompleted ?? 0) >= SUPERVISED_VISITS_REQUIRED },
    { id: 'active', label: 'Activos (pueden recibir visitas)', ok: p => p.status === 'ACTIVE' || p.status === 'PAUSED_BY_PARTNER' },
  ]

  const total = partners.length
  let remaining = partners
  let prev = total
  const stages: FunnelStage[] = checks.map(c => {
    remaining = remaining.filter(c.ok)
    const count = remaining.length
    const stage = { id: c.id, label: c.label, count, ofTotal: total ? count / total : 0, dropFromPrevious: prev - count }
    prev = count
    return stage
  })

  let took = 0
  let passed = 0
  for (const p of partners) {
    const t = trainings.get(p.id)
    if (!t || t.quizAttempts <= 0) continue
    took++
    if (t.certificationStatus === 'CERTIFIED' || t.certificationStatus === 'QUIZ_PENDING') passed++
  }

  const days: number[] = []
  for (const p of partners) {
    const v = verifications.get(p.id)
    if (v?.overallStatus !== 'APPROVED' || !v.reviewedAt) continue
    const d = (new Date(v.reviewedAt).getTime() - new Date(p.memberSince).getTime()) / 86_400_000
    if (Number.isFinite(d) && d >= 0) days.push(d)
  }
  days.sort((a, b) => a - b)
  const median = days.length === 0 ? null
    : days.length % 2 ? days[(days.length - 1) / 2] : (days[days.length / 2 - 1] + days[days.length / 2]) / 2

  const active = partners.filter(p => p.status === 'ACTIVE' || p.status === 'PAUSED_BY_PARTNER')
  const atLeast = (n: number) => active.filter(p => p.metrics.completedVisits >= n).length

  return {
    total,
    stages,
    quiz: { took, passed, passRate: took ? passed / took : null },
    medianDaysToApproval: median === null ? null : Math.round(median * 10) / 10,
    approvedWithDates: days.length,
    visits: { active: active.length, first: atLeast(1), third: atLeast(3), tenth: atLeast(10) },
  }
}
