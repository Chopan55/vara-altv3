'use client'
import { useEffect, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { GuidedJourneyBar } from './GuidedJourneyBar'
import { GuidedJourneyDialog } from './GuidedJourneyDialog'
import { GuidedSpotlight } from './GuidedSpotlight'
import { isFinished, stepsFor, type GuidedGoal, type VisitChoice } from '@/lib/onboarding/guidedJourney'
import { celebrate } from '@/lib/onboarding/celebrate'
import { OPEN_GUIDED_EVENT, useGuidedJourney } from '@/hooks/useGuidedJourney'

/**
 * Recorrido guiado en TODA la plataforma (también en las páginas públicas que no tienen
 * menú lateral): la barra fija sigue a la persona y el diálogo se abre desde la barra o
 * desde el menú Guíame. Montado una sola vez en el layout raíz.
 */
export function GuidedJourneyDock() {
  const [open, setOpen] = useState(false)
  const guided = useGuidedJourney()
  const router = useRouter()
  // Si la ruta cambia (atrás/adelante, enlaces), el cartel no se queda abierto sobre otra pantalla.
  const pathname = usePathname()
  const [seenPath, setSeenPath] = useState(pathname)
  if (seenPath !== pathname) { setSeenPath(pathname); setOpen(false) }

  useEffect(() => {
    const onOpen = () => setOpen(true)
    window.addEventListener(OPEN_GUIDED_EVENT, onOpen)
    return () => window.removeEventListener(OPEN_GUIDED_EVENT, onOpen)
  }, [])

  // Al completar el último paso: confeti y el cartel de «¡Recorrido completo!».
  // Solo cuando se ve la transición (de «en curso» a «terminado»), no al recargar un recorrido ya terminado.
  const wasRunning = useRef(false)
  const finishedNow = !!guided.state && isFinished(guided.state)
  useEffect(() => {
    if (finishedNow && wasRunning.current) { void celebrate(); setOpen(true) }
    wasRunning.current = !!guided.state && !finishedNow
  }, [finishedNow, guided.state])

  // Al empezar, la persona va directo a la primera pantalla y ahí aparece el foco.
  const startAndGo = (goal: GuidedGoal, visit: VisitChoice) => {
    guided.start(goal, visit)
    setOpen(false)
    const first = stepsFor(goal, visit)[0]
    if (first) router.push(first.href)
  }

  return (
    <>
      <GuidedSpotlight state={guided.state} suspended={open} onNext={guided.next} onPrev={guided.prev} />
      {!open && (
        <GuidedJourneyBar state={guided.state} onNext={guided.next} onPrev={guided.prev} onOpen={() => setOpen(true)} onDismiss={guided.close} />
      )}
      <GuidedJourneyDialog
        open={open}
        state={guided.state}
        onClose={() => setOpen(false)}
        onStart={startAndGo}
        onNext={guided.next}
        onPrev={guided.prev}
        onGoTo={guided.goTo}
        onChange={guided.change}
        onReset={guided.reset}
      />
    </>
  )
}
