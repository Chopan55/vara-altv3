'use client'
import { useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useGuidedJourney, openGuidedJourney } from '@/hooks/useGuidedJourney'
import { stepsFor } from '@/lib/onboarding/guidedJourney'
import { isSafeInternalHref, type JourneyAction } from '@/lib/assistant/guidedJourney'

/**
 * Ejecuta el botón que ofrece el asistente. Lo ofrece VARA, pero solo empieza cuando la persona lo toca.
 * Devuelve el estado del recorrido (para mandárselo al asistente) y la función que corre el botón.
 */
export function useJourneyAction() {
  const router = useRouter()
  const guided = useGuidedJourney()

  const run = useCallback((action: JourneyAction, afterStart?: () => void) => {
    afterStart?.()
    if (action.kind === 'resume') {
      if (!isSafeInternalHref(action.href)) return
      guided.reopen()
      router.push(action.href)
      return
    }
    if (action.goal) {
      // Con un recorrido ya empezado se CAMBIA el objetivo (conserva lo hecho); sin recorrido, se empieza uno.
      const visit = guided.state?.visit ?? 'undecided'
      if (guided.state) guided.change(action.goal, visit)
      else guided.start(action.goal, 'undecided')
      const first = stepsFor(action.goal, visit)[0]
      if (first) router.push(first.href)
    } else {
      openGuidedJourney() // sin objetivo claro: se abre la bienvenida para que elija
    }
  }, [guided, router])

  return { journeyState: guided.state, run }
}
