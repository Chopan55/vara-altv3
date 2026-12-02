'use client'
import { useCallback, useEffect, useRef } from 'react'
import { useBrowserState } from '@/hooks/useHydrated'
import {
  parseGuidedState, startJourney, nextStep, prevStep, goToStep, dismiss, reopen, changeChoice,
  type GuidedState, type GuidedGoal, type VisitChoice,
} from '@/lib/onboarding/guidedJourney'

export const GUIDED_STORAGE_KEY = 'vara_guided_journey'

function load(): GuidedState | null {
  try { return parseGuidedState(localStorage.getItem(GUIDED_STORAGE_KEY)) } catch { return null }
}

function save(state: GuidedState | null) {
  try {
    if (state) localStorage.setItem(GUIDED_STORAGE_KEY, JSON.stringify(state))
    else localStorage.removeItem(GUIDED_STORAGE_KEY)
  } catch { /* sin storage: el recorrido sigue funcionando en esta pestaña */ }
}

/** Estado del recorrido guiado, guardado en este navegador. Lógica en lib/onboarding/guidedJourney. */
export function useGuidedJourney() {
  const [state, setState] = useBrowserState<GuidedState | null>(load, null)

  // El estado actual vive también en una ref: guardar en localStorage es un efecto
  // secundario y no puede ir dentro del updater de setState (React lo puede correr dos veces).
  const ref = useRef<GuidedState | null>(state)
  useEffect(() => { ref.current = state }, [state])

  const apply = useCallback((fn: (s: GuidedState) => GuidedState) => {
    const prev = ref.current
    if (!prev) return
    const next = fn(prev)
    ref.current = next
    save(next)
    setState(next)
  }, [setState])

  const start = useCallback((goal: GuidedGoal, visit: VisitChoice) => {
    const next = startJourney(goal, visit)
    ref.current = next
    save(next)
    setState(next)
  }, [setState])

  const reset = useCallback(() => { ref.current = null; save(null); setState(null) }, [setState])

  return {
    state,
    start,
    reset,
    next: useCallback(() => apply(nextStep), [apply]),
    prev: useCallback(() => apply(prevStep), [apply]),
    goTo: useCallback((id: string) => apply(s => goToStep(s, id)), [apply]),
    close: useCallback(() => apply(dismiss), [apply]),
    reopen: useCallback(() => apply(reopen), [apply]),
    change: useCallback((goal: GuidedGoal, visit: VisitChoice) => apply(s => changeChoice(s, goal, visit)), [apply]),
  }
}
