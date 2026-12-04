import { MIN_REFERENCES_REQUIRED, type PartnerOnboardingStep } from '@/types/varaVisit'

export interface OnboardingSnapshot {
  hasProfile: boolean
  homeZoneLabel: string
  serviceCount: number
  referenceCount: number
  certificationStatus: string | null
}

/**
 * Primer paso que le falta completar al partner, para retomar ahí.
 * Identidad y entrevista no cuentan: las resuelve VARA, el partner no puede avanzarlas.
 */
export function resumeStep(s: OnboardingSnapshot): PartnerOnboardingStep {
  if (!s.hasProfile) return 'PERSONAL_DATA'
  if (!s.homeZoneLabel.trim() || s.serviceCount === 0) return 'WORK_ZONE'
  if (s.referenceCount < MIN_REFERENCES_REQUIRED) return 'REFERENCES'
  if (s.certificationStatus !== 'CERTIFIED' && s.certificationStatus !== 'QUIZ_PENDING') return 'TRAINING'
  return 'SUPERVISED_VISITS'
}

/** Examen ya aprobado: vigente (CERTIFIED) o aprobado a la espera de que VARA lo confirme (QUIZ_PENDING). */
export function hasPassedQuiz(status: string | null | undefined): boolean {
  return status === 'CERTIFIED' || status === 'QUIZ_PENDING'
}

/**
 * Estado de certificación que queda después de rendir el examen, o null si no cambia.
 * Un examen ya aprobado no se baja por reintentar: lo aprobado queda aprobado.
 */
export function certificationAfterQuiz(current: string | null | undefined, passed: boolean): 'QUIZ_PENDING' | 'FAILED' | null {
  if (hasPassedQuiz(current)) return null
  return passed ? 'QUIZ_PENDING' : 'FAILED'
}
