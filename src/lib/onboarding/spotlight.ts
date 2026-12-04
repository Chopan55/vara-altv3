import { currentStep, nextStep, prevStep, progress, type GuidedState, type GuidedStep } from './guidedJourney'

/** ¿Esta pantalla es la del paso? (acepta subrutas: /comparar/123 cuenta como /comparar). */
export function onStepRoute(pathname: string, step: Pick<GuidedStep, 'href'>): boolean {
  return pathname === step.href || pathname.startsWith(step.href + '/')
}

/**
 * Dónde apuntar el foco: primero un `data-tour` propio del paso, después el título de la pantalla.
 * Si no hay ninguno, el cartel sale centrado (nunca se resalta toda la columna).
 */
export function targetSelectors(step: Pick<GuidedStep, 'id'>): string[] {
  return [`[data-tour~="${step.id}"]`, 'main h1', 'h1']
}

export interface SpotlightCopy {
  title: string
  description: string
  /** «Paso 2 de 7» */
  progressLabel: string
  percent: number
}

/** Texto del cartel: título del paso, qué es y qué hacer. Sin promesas ni garantías. */
export function spotlightCopy(state: GuidedState, step: GuidedStep): SpotlightCopy {
  const { done, total } = progress(state)
  return {
    title: step.title,
    description: `${step.body}\n\nAhora: ${step.action}`,
    progressLabel: `Paso ${Math.min(state.index + 1, total)} de ${total}`,
    percent: total ? Math.round((done / total) * 100) : 0,
  }
}

/** Ruta a la que hay que ir después de «Entendido, seguir»; null si el recorrido terminó. */
export function hrefAfterNext(state: GuidedState): string | null {
  const next = nextStep(state)
  return currentStep(next)?.href ?? null
}

/** Ruta a la que hay que ir con «Anterior». */
export function hrefAfterPrev(state: GuidedState): string | null {
  return currentStep(prevStep(state))?.href ?? null
}
