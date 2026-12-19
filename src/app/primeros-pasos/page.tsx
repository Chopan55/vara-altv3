'use client'
import { useState } from 'react'
import Link from 'next/link'
import { Check, ChevronDown, ChevronUp, ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useGuidedJourney } from '@/hooks/useGuidedJourney'
import { useHydrated } from '@/hooks/useHydrated'
import { stepsFor, progress, isStepDone, type GuidedGoal } from '@/lib/onboarding/guidedJourney'
import { CLIENT_STEP_GUIDE, CLIENT_GLOSSARY, CLIENT_FAQ } from '@/lib/onboarding/stepGuide'
import { StepGuideBlock, Glossary } from '@/components/onboarding/StepGuideBlock'

const GOALS: { id: GuidedGoal; title: string; desc: string }[] = [
  { id: 'BUY', title: 'Quiero comprar', desc: 'Busco una propiedad.' },
  { id: 'SELL', title: 'Quiero vender', desc: 'Tengo una propiedad para vender.' },
  { id: 'BOTH', title: 'Las dos cosas', desc: 'Compro y vendo a la vez.' },
]

/**
 * Tus primeros pasos, completos: el mapa del recorrido y, en cada paso, para qué sirve, qué hacer, qué
 * vas a ver al terminar y qué hacer si algo falla. Usa el mismo recorrido y el mismo avance que la barra
 * guiada: acá se ve todo junto y se puede entrar a cualquier paso.
 */
export default function PrimerosPasosPage() {
  const { state, start } = useGuidedJourney()
  // Hasta leer lo guardado no mostramos la elección inicial: evita que parpadee y se pise un recorrido ya empezado.
  const hydrated = useHydrated()
  const [open, setOpen] = useState<string | null>(null)

  if (!hydrated) return <div className="min-h-[40vh]" aria-busy="true" />
  if (!state) {
    return (
      <main id="main-content" className="mx-auto w-full max-w-2xl px-4 py-8 pb-16 sm:px-6">
        <h1 className="text-[26px] font-bold tracking-tight text-slate-900">Tus primeros pasos</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">Contanos qué querés hacer y armamos tu recorrido, paso por paso. Cada paso te explica para qué sirve, qué hacer y qué vas a ver al terminar.</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {GOALS.map(g => (
            <button key={g.id} type="button" onClick={() => start(g.id, 'undecided')}
              className="rounded-2xl border border-slate-200/70 bg-white p-4 text-left shadow-card transition-colors hover:border-brand-300">
              <p className="text-sm font-bold text-slate-900">{g.title}</p>
              <p className="mt-1 text-xs text-slate-500">{g.desc}</p>
            </button>
          ))}
        </div>
      </main>
    )
  }

  const steps = stepsFor(state.goal, state.visit)
  const { done, total } = progress(state)
  const pct = total ? Math.round((done / total) * 100) : 0

  return (
    <main id="main-content" className="mx-auto w-full max-w-3xl space-y-5 px-4 py-8 pb-16 sm:px-6">
      <div>
        <h1 className="text-[26px] font-bold tracking-tight text-slate-900">Tus primeros pasos</h1>
        <p className="mt-1 text-sm text-slate-500">Del primer ingreso a tener tu operación ordenada. Podés hacerlos en otro orden y volver cuando quieras.</p>
      </div>

      <section className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card" aria-label="Avance">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-extrabold text-slate-900">{done === total && total > 0 ? 'Recorrido completo' : 'Tu avance'}</p>
          <p className="text-xs font-semibold tabular-nums text-slate-500">{done} de {total}</p>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Avance del recorrido">
          <div className="h-full rounded-full bg-brand-700 transition-all" style={{ width: `${pct}%` }} />
        </div>
      </section>

      <ol className="space-y-3">
        {steps.map((s, i) => {
          const g = CLIENT_STEP_GUIDE[s.id]
          const isDone = isStepDone(state, s.id)
          const isOpen = open === s.id
          return (
            <li key={s.id} className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-card">
              <button type="button" onClick={() => setOpen(isOpen ? null : s.id)} aria-expanded={isOpen}
                className="flex w-full items-center gap-3 p-4 text-left">
                <span className={cn('flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold',
                  isDone ? 'bg-emerald-600 text-white' : 'bg-brand-50 text-brand-800')}>
                  {isDone ? <Check size={14} aria-hidden="true" /> : i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-slate-900">{s.title}</span>
                  <span className="block text-xs text-slate-500">{s.body}</span>
                </span>
                {isOpen ? <ChevronUp size={16} className="flex-shrink-0 text-slate-400" aria-hidden="true" /> : <ChevronDown size={16} className="flex-shrink-0 text-slate-400" aria-hidden="true" />}
              </button>
              {isOpen && g && (
                <div className="border-t border-slate-100 px-4 pb-4">
                  <StepGuideBlock guide={g} what={[s.action]} />
                  <Link href={s.href} className="mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-800">
                    Ir a este paso <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </div>
              )}
            </li>
          )
        })}
      </ol>

      <Glossary items={CLIENT_GLOSSARY} />

      <section className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card">
        <h2 className="text-sm font-extrabold text-slate-900">Preguntas frecuentes</h2>
        <dl className="mt-3 space-y-3">
          {CLIENT_FAQ.map(f => (
            <div key={f.q}><dt className="text-sm font-semibold text-slate-900">{f.q}</dt><dd className="mt-0.5 text-sm leading-relaxed text-slate-600">{f.a}</dd></div>
          ))}
        </dl>
      </section>
    </main>
  )
}
