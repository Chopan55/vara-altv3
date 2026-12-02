'use client'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { GuidedJourneyBar } from './GuidedJourneyBar'
import { GuidedJourneyDialog } from './GuidedJourneyDialog'
import { OPEN_GUIDED_EVENT, useGuidedJourney } from '@/hooks/useGuidedJourney'

/**
 * Recorrido guiado en TODA la plataforma (también en las páginas públicas que no tienen
 * menú lateral): la barra fija sigue a la persona y el diálogo se abre desde la barra o
 * desde el menú Guíame. Montado una sola vez en el layout raíz.
 */
export function GuidedJourneyDock() {
  const [open, setOpen] = useState(false)
  const guided = useGuidedJourney()
  // Si la ruta cambia (atrás/adelante, enlaces), el cartel no se queda abierto sobre otra pantalla.
  const pathname = usePathname()
  const [seenPath, setSeenPath] = useState(pathname)
  if (seenPath !== pathname) { setSeenPath(pathname); setOpen(false) }

  useEffect(() => {
    const onOpen = () => setOpen(true)
    window.addEventListener(OPEN_GUIDED_EVENT, onOpen)
    return () => window.removeEventListener(OPEN_GUIDED_EVENT, onOpen)
  }, [])

  return (
    <>
      {!open && (
        <GuidedJourneyBar state={guided.state} onNext={guided.next} onPrev={guided.prev} onOpen={() => setOpen(true)} onDismiss={guided.close} />
      )}
      <GuidedJourneyDialog
        open={open}
        state={guided.state}
        onClose={() => setOpen(false)}
        onStart={guided.start}
        onNext={guided.next}
        onPrev={guided.prev}
        onGoTo={guided.goTo}
        onChange={guided.change}
        onReset={guided.reset}
      />
    </>
  )
}
