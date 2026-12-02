'use client'
import { useCallback, useEffect, useRef } from 'react'
import { useBrowserState } from '@/hooks/useHydrated'
import {
  parseGuidedState, startJourney, nextStep, prevStep, goToStep, dismiss, reopen, changeChoice,
  type GuidedState, type GuidedGoal, type VisitChoice,
} from '@/lib/onboarding/guidedJourney'

export const GUIDED_STORAGE_KEY = 'vara_guided_journey'
/** Aviso interno: el estado cambió (lo escuchan todas las copias del hook en la página). */
const CHANGE_EVENT = 'vara-guided-change'
/** Pedido de abrir el recorrido completo (lo manda el menú Guíame, lo atiende GuidedJourneyDock). */
export const OPEN_GUIDED_EVENT = 'vara-guided-open'
export const openGuidedJourney = () => { try { window.dispatchEvent(new Event(OPEN_GUIDED_EVENT)) } catch {} }

/** Copia en memoria: si el navegador bloquea localStorage, las partes de la pantalla igual se sincronizan. */
let memory: GuidedState | null | undefined

function load(): GuidedState | null {
  try { return parseGuidedState(localStorage.getItem(GUIDED_STORAGE_KEY)) } catch { return memory ?? null }
}

function save(state: GuidedState | null) {
  memory = state
  try {
    if (state) localStorage.setItem(GUIDED_STORAGE_KEY, JSON.stringify(state))
    else localStorage.removeItem(GUIDED_STORAGE_KEY)
  } catch { /* sin storage: el recorrido sigue funcionando en esta pestaña */ }
  try { window.dispatchEvent(new Event(CHANGE_EVENT)) } catch {}
}

/** Borra el recorrido de este navegador y avisa a toda la pantalla. Se usa al cerrar sesión: no debe pasar a la persona que entre después. */
export function clearGuidedJourney() {
  save(null)
  try { sessionStorage.removeItem('vara_spotlight_paused') } catch {}
}

/** Estado del recorrido guiado, guardado en este navegador. Lógica en lib/onboarding/guidedJourney. */
export function useGuidedJourney() {
  const [state, setState] = useBrowserState<GuidedState | null>(load, null)

  // El estado actual vive también en una ref: guardar en localStorage es un efecto
  // secundario y no puede ir dentro del updater de setState (React lo puede correr dos veces).
  const ref = useRef<GuidedState | null>(state)
  useEffect(() => { ref.current = state }, [state])

  // Varias partes de la pantalla usan este hook (menú, barra, diálogo): se mantienen sincronizadas.
  useEffect(() => {
    const sync = () => { const s = load(); ref.current = s; setState(s) }
    window.addEventListener(CHANGE_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => { window.removeEventListener(CHANGE_EVENT, sync); window.removeEventListener('storage', sync) }
  }, [setState])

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
