/**
 * Progreso del alta de un Visit Partner, paso por paso, con el estado de cada uno.
 *
 * Sale solo de datos que ya existen: el perfil, la ficha de verificación, la capacitación y la
 * cantidad de referencias cargadas. No inventa plazos: el texto dice quién tiene que mover cada paso
 * (vos o VARA), no cuánto tarda.
 *
 * Criterio "listo para operar solo": el mismo que exige la base para aprobar
 * (admin_approve_partner): identidad, referencias y entrevista verificadas, capacitación certificada
 * y 3 visitas supervisadas. No hay nota mínima de las supervisadas: VARA todavía no la definió.
 */

import {
  ONBOARDING_STEPS, ONBOARDING_STEP_LABELS, MIN_REFERENCES_REQUIRED, MAX_QUIZ_ATTEMPTS,
  type PartnerOnboardingStep, type PartnerPublicProfile, type PartnerTraining,
  type PartnerVerification, type VerificationStatus,
} from '@/types/varaVisit'

export const SUPERVISED_VISITS_REQUIRED = 3

export type StepState = 'DONE' | 'IN_REVIEW' | 'IN_PROGRESS' | 'TODO' | 'REJECTED'

export const STEP_STATE_LABELS: Record<StepState, string> = {
  DONE: 'Aprobado',
  IN_REVIEW: 'En revisión',
  IN_PROGRESS: 'En curso',
  TODO: 'Pendiente',
  REJECTED: 'No aprobado',
}

export interface StepProgress {
  step: PartnerOnboardingStep
  label: string
  state: StepState
  /** Quién tiene que mover el paso ahora. null cuando ya está aprobado. */
  owner: 'YOU' | 'VARA' | null
  /** Una línea: qué falta o qué está pasando. */
  detail: string
}

export interface OnboardingProgress {
  steps: StepProgress[]
  doneCount: number
  total: number
  /** Primer paso que te toca a vos (para el botón «Seguir»). null si no te toca nada. */
  nextForYou: StepProgress | null
  /** Todos los pasos aprobados: listo para operar solo (falta que VARA lo active, si no está activo). */
  ready: boolean
}

export interface ProgressInput {
  partner: Pick<PartnerPublicProfile, 'homeZoneLabel' | 'serviceTypes' | 'verifiedIdentity' | 'certified'> | null
  verification: Pick<PartnerVerification,
    'identityStatus' | 'referenceCheckStatus' | 'interviewStatus' | 'supervisedVisitsCompleted'> | null
  training: Pick<PartnerTraining, 'certificationStatus' | 'quizAttempts' | 'modulesCompleted'> | null
  referenceCount: number
}

function reviewState(s: VerificationStatus | undefined): StepState {
  switch (s) {
    case 'VERIFIED': return 'DONE'
    case 'SUBMITTED':
    case 'IN_REVIEW': return 'IN_REVIEW'
    case 'REJECTED':
    case 'EXPIRED': return 'REJECTED'
    default: return 'TODO'
  }
}

export function onboardingProgress(i: ProgressInput): OnboardingProgress {
  const p = i.partner
  const v = i.verification
  const t = i.training

  const build = (step: PartnerOnboardingStep): Omit<StepProgress, 'step' | 'label'> => {
    switch (step) {
      case 'PERSONAL_DATA':
        return p
          ? { state: 'DONE', owner: null, detail: 'Tus datos están cargados.' }
          : { state: 'TODO', owner: 'YOU', detail: 'Cargá tus datos para empezar.' }

      case 'WORK_ZONE':
        if (!p) return { state: 'TODO', owner: 'YOU', detail: 'Primero cargá tus datos.' }
        return p.homeZoneLabel.trim() && p.serviceTypes.length > 0
          ? { state: 'DONE', owner: null, detail: 'Zona, servicios y tarifa definidos.' }
          : { state: 'TODO', owner: 'YOU', detail: 'Elegí tu zona, los servicios y tu tarifa.' }

      case 'IDENTITY': {
        const s = p?.verifiedIdentity ? 'DONE' : reviewState(v?.identityStatus)
        if (s === 'DONE') return { state: s, owner: null, detail: 'Identidad verificada por una persona de VARA.' }
        if (s === 'IN_REVIEW') return { state: s, owner: 'VARA', detail: 'VARA está revisando tu documento.' }
        if (s === 'REJECTED') return { state: s, owner: 'VARA', detail: 'No se pudo verificar. VARA te contacta para resolverlo.' }
        return { state: s, owner: 'VARA', detail: 'VARA te contacta para validar DNI y selfie por un canal seguro.' }
      }

      case 'REFERENCES': {
        const s = reviewState(v?.referenceCheckStatus)
        if (s === 'DONE') return { state: s, owner: null, detail: 'Referencias confirmadas.' }
        if (s === 'REJECTED') return { state: s, owner: 'YOU', detail: 'No pudimos confirmarlas. Cargá otras referencias.' }
        if (i.referenceCount < MIN_REFERENCES_REQUIRED) {
          const left = MIN_REFERENCES_REQUIRED - i.referenceCount
          return { state: 'TODO', owner: 'YOU', detail: `Te falta cargar ${left} referencia${left > 1 ? 's' : ''}.` }
        }
        return { state: 'IN_REVIEW', owner: 'VARA', detail: 'VARA está contactando a tus referencias.' }
      }

      case 'INTERVIEW': {
        const s = reviewState(v?.interviewStatus)
        if (s === 'DONE') return { state: s, owner: null, detail: 'Entrevista aprobada.' }
        if (s === 'IN_REVIEW') return { state: s, owner: 'VARA', detail: 'Entrevista agendada.' }
        if (s === 'REJECTED') return { state: s, owner: 'VARA', detail: 'La entrevista no fue aprobada.' }
        return { state: s, owner: 'VARA', detail: 'VARA te escribe para agendarla cuando tengas identidad y referencias.' }
      }

      case 'TRAINING': {
        const status = p?.certified ? 'CERTIFIED' : t?.certificationStatus
        if (status === 'CERTIFIED') return { state: 'DONE', owner: null, detail: 'Capacitación certificada.' }
        if (status === 'QUIZ_PENDING') return { state: 'IN_REVIEW', owner: 'VARA', detail: 'Aprobaste el examen. VARA confirma la certificación.' }
        if (status === 'FAILED') {
          const left = MAX_QUIZ_ATTEMPTS - (t?.quizAttempts ?? 0)
          return left > 0
            ? { state: 'TODO', owner: 'YOU', detail: `No aprobaste el examen. Te queda${left > 1 ? 'n' : ''} ${left} intento${left > 1 ? 's' : ''}.` }
            : { state: 'REJECTED', owner: 'VARA', detail: 'Usaste todos los intentos del examen. VARA te contacta.' }
        }
        const modules = t?.modulesCompleted.length ?? 0
        return modules > 0
          ? { state: 'IN_PROGRESS', owner: 'YOU', detail: `Llevás ${modules} módulo${modules > 1 ? 's' : ''}. Terminá y rendí el examen.` }
          : { state: 'TODO', owner: 'YOU', detail: 'Hacé los módulos y rendí el examen.' }
      }

      case 'SUPERVISED_VISITS': {
        const done = v?.supervisedVisitsCompleted ?? 0
        if (done >= SUPERVISED_VISITS_REQUIRED) return { state: 'DONE', owner: null, detail: `${SUPERVISED_VISITS_REQUIRED} visitas supervisadas hechas.` }
        if (done > 0) return { state: 'IN_PROGRESS', owner: 'VARA', detail: `${done} de ${SUPERVISED_VISITS_REQUIRED} visitas supervisadas. VARA coordina las que faltan.` }
        return { state: 'TODO', owner: 'VARA', detail: `VARA coordina tus primeras ${SUPERVISED_VISITS_REQUIRED} visitas acompañadas cuando el resto esté aprobado.` }
      }
    }
  }

  const steps: StepProgress[] = ONBOARDING_STEPS.map(step => ({ step, label: ONBOARDING_STEP_LABELS[step], ...build(step) }))
  const doneCount = steps.filter(s => s.state === 'DONE').length
  return {
    steps,
    doneCount,
    total: steps.length,
    nextForYou: steps.find(s => s.owner === 'YOU' && s.state !== 'DONE') ?? null,
    ready: doneCount === steps.length,
  }
}
