'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronLeft, ChevronRight, Compass, X, Check } from 'lucide-react'
import { Glyph } from '@/components/ui/Glyph'
import { currentStep, isFinished, isStepDone, progress, type GuidedState } from '@/lib/onboarding/guidedJourney'
import { onStepRoute } from '@/lib/onboarding/spotlight'
import { replaySpotlight } from './GuidedSpotlight'

interface Props {
  state: GuidedState | null
  onNext: () => void
  onPrev: () => void
  onOpen: () => void
  onDismiss: () => void
}

/**
 * Barra fija del recorrido guiado. Sigue a la persona por toda la plataforma para que
 * siempre pueda volver atrás, ver el recorrido completo, saltar al paso siguiente o salir.
 * No tapa la pantalla ni bloquea nada (no es un modal).
 */
export function GuidedJourneyBar({ state, onNext, onPrev, onOpen, onDismiss }: Props) {
  const pathname = usePathname()
  if (!state || state.dismissed || isFinished(state)) return null
  const step = currentStep(state)
  if (!step) return null
  const { done, total } = progress(state)
  const onStepPage = onStepRoute(pathname, step)

  return (
    <div
      role="region"
      aria-label="Recorrido guiado"
      className="fixed bottom-4 left-4 right-20 z-30 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl sm:right-auto sm:left-1/2 sm:w-[26rem] sm:-translate-x-1/2"
    >
      <div className="flex items-start gap-2">
        <span className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
          <Compass size={15} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Recorrido guiado · Paso {Math.min(state.index + 1, total)} de {total}</p>
          <p className="truncate text-sm font-bold text-slate-900">{step.title}{isStepDone(state, step.id) && <span className="ml-1.5 inline-flex items-center gap-0.5 text-xs font-bold text-emerald-700"><Glyph icon={Check} size={12} />Hecho</span>}</p>
          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
            <div className="h-full rounded-full bg-brand-500" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
          </div>
        </div>
        <button type="button" onClick={onDismiss} aria-label="Cerrar el recorrido (podés retomarlo desde Guíame)" className="rounded-full p-3 text-slate-500 hover:bg-slate-100 hover:text-slate-700 sm:p-2">
          <X size={14} aria-hidden="true" />
        </button>
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <button type="button" onClick={onPrev} disabled={state.index === 0} className="inline-flex items-center gap-0.5 rounded-full px-2.5 py-2.5 sm:py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40">
          <ChevronLeft size={14} aria-hidden="true" />Anterior
        </button>
        {!onStepPage && (
          <Link href={step.href} className="rounded-lg border border-brand-200 px-2.5 py-2.5 sm:py-1.5 text-xs font-bold text-brand-700 hover:bg-brand-50">Ir a este paso</Link>
        )}
        {onStepPage && (
          <button type="button" onClick={replaySpotlight} className="rounded-lg border border-brand-200 px-2.5 py-2.5 sm:py-1.5 text-xs font-bold text-brand-700 hover:bg-brand-50">Mostrarme</button>
        )}
        <button type="button" onClick={onOpen} className="rounded-lg px-2.5 py-2.5 sm:py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50">Ver recorrido</button>
        <button type="button" onClick={onNext} className="ml-auto inline-flex items-center gap-0.5 rounded-full bg-brand-600 px-3 py-2.5 sm:py-1.5 text-xs font-bold text-white hover:bg-brand-700">
          Entendido, seguir<ChevronRight size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
