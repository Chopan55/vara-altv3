'use client'
import { useEffect, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { GuidedJourneyBar } from './GuidedJourneyBar'
import { GuidedJourneyDialog } from './GuidedJourneyDialog'
import { GuidedSpotlight } from './GuidedSpotlight'
import { guidedBarHidden, hrefAfterNext, hrefAfterPrev } from '@/lib/onboarding/spotlight'
import { FIRST_LEG, allDone, progress, stepsFor, type GuidedGoal, type VisitChoice } from '@/lib/onboarding/guidedJourney'
import { celebrate } from '@/lib/onboarding/celebrate'
import { OPEN_GUIDED_EVENT, claimGuidedOffer, openGuidedJourney, hasGuidedJourney, readGuidedOffer, useGuidedJourney, useGuidedJourneySync } from '@/hooks/useGuidedJourney'
import { shouldOfferJourney } from '@/lib/onboarding/offer'

/**
 * Recorrido guiado en TODA la plataforma (también en las páginas públicas que no tienen
 * menú lateral): la barra fija sigue a la persona y el diálogo se abre desde la barra o
 * desde el menú Guíame. Montado una sola vez en el layout raíz.
 */
export function GuidedJourneyDock() {
  const [open, setOpen] = useState(false)
  const [spotOn, setSpotOn] = useState(false)
  const [milestone, setMilestone] = useState(false)
  const guided = useGuidedJourney()
  useGuidedJourneySync()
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

  // Al terminar el alta se ofrece el recorrido, una sola vez, cuando la persona ya está dentro de la plataforma.
  useEffect(() => {
    if (!shouldOfferJourney({ ...readGuidedOffer(), hasJourney: hasGuidedJourney(), pathname })) return
    // Si hay otro diálogo abierto no se le pone encima: se vuelve a intentar en la próxima pantalla.
    if (document.querySelector('[aria-modal="true"]:not([aria-hidden="true"])')) return
    void claimGuidedOffer().then(ok => { if (ok) openGuidedJourney() }) // mismo camino que el menú Guíame
  }, [pathname])

  // Al HACER todas las misiones (no solo recorrerlas): confeti y el cartel de «¡Recorrido completo!».
  // Solo cuando se ve la transición (de «en curso» a «todo hecho»), no al recargar un recorrido ya terminado.
  const wasRunning = useRef(false)
  const allDoneNow = !!guided.state && allDone(guided.state)
  useEffect(() => {
    if (allDoneNow && wasRunning.current) { void celebrate(); setOpen(true) }
    wasRunning.current = !!guided.state && !allDoneNow
  }, [allDoneNow, guided.state])

  // Al empezar, la persona va directo a la primera pantalla y ahí aparece el foco.
  const startAndGo = (goal: GuidedGoal, visit: VisitChoice) => {
    guided.start(goal, visit)
    setOpen(false)
    const first = stepsFor(goal, visit)[0]
    if (first) router.push(first.href)
  }

  // En la portada y en las pantallas de entrada la barra no se muestra (ver guidedBarHidden): se retoma desde adentro de la plataforma.
  // La barra avanza/retrocede y lleva a la pantalla del paso (igual que el cartel).
  const nextAndGo = () => {
    const href = guided.state ? hrefAfterNext(guided.state) : null
    guided.next()
    if (href) router.push(href)
  }
  const prevAndGo = () => {
    const href = guided.state ? hrefAfterPrev(guided.state) : null
    guided.prev()
    if (href) router.push(href)
  }

  // Primer hito: al completar «lo básico» se festeja, pero el recorrido sigue a gusto de la persona.
  const prevDone = useRef<number | null>(null)
  const doneNow = guided.state ? progress(guided.state).done : null
  const totalNow = guided.state ? progress(guided.state).total : 0
  useEffect(() => {
    if (doneNow === null) { prevDone.current = null; return }
    if (prevDone.current !== null && prevDone.current < FIRST_LEG && doneNow >= FIRST_LEG && totalNow > FIRST_LEG && doneNow < totalNow) {
      void celebrate()
      setMilestone(true)
      const t = setTimeout(() => setMilestone(false), 7000)
      prevDone.current = doneNow
      return () => clearTimeout(t)
    }
    prevDone.current = doneNow
  }, [doneNow, totalNow])

  return (
    <>
      <div aria-live="polite" role="status">
        {milestone && !guidedBarHidden(pathname) && (
          <p className="vara-rise fixed bottom-24 left-4 right-4 z-[10002] mx-auto max-w-sm rounded-2xl bg-emerald-600 px-4 py-3 text-center text-sm font-bold text-white shadow-xl sm:bottom-28">
            ¡Ya hiciste lo básico! El resto lo seguís cuando quieras.
          </p>
        )}
      </div>
      <GuidedSpotlight state={guided.state} suspended={open} onNext={guided.next} onPrev={guided.prev} onVisibleChange={setSpotOn} />
      {!open && !spotOn && !guidedBarHidden(pathname) && (
        <GuidedJourneyBar state={guided.state} onNext={nextAndGo} onPrev={prevAndGo} onOpen={() => setOpen(true)} onDismiss={guided.close} />
      )}
      <GuidedJourneyDialog
        open={open}
        state={guided.state}
        onClose={() => setOpen(false)}
        onStart={startAndGo}
        onNext={nextAndGo}
        onPrev={prevAndGo}
        onGoTo={guided.goTo}
        onChange={guided.change}
        onReset={guided.reset}
      />
    </>
  )
}
