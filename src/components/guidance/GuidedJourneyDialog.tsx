'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Home, Tag, Repeat, X, Check, ChevronLeft, ArrowRight, Sparkles, PartyPopper } from 'lucide-react'
import {
  stepsFor, currentStep, progress, isFinished, allDone, pendingSteps, isStepDone,
  type GuidedGoal, type VisitChoice, type GuidedState,
} from '@/lib/onboarding/guidedJourney'

const GOALS: { id: GuidedGoal; title: string; hint: string; Icon: typeof Home }[] = [
  { id: 'BUY', title: 'Quiero comprar', hint: 'Buscar, comparar y cerrar sin intermediarios de más', Icon: Home },
  { id: 'SELL', title: 'Quiero vender', hint: 'Precio, publicación, interesados y ofertas', Icon: Tag },
  { id: 'BOTH', title: 'Las dos cosas', hint: 'Vendo una propiedad y compro otra', Icon: Repeat },
]

const VISITS: { id: VisitChoice; title: string; hint: string }[] = [
  { id: 'yes', title: 'Sí, me interesa', hint: 'Que una persona verificada visite por mí' },
  { id: 'undecided', title: 'Todavía no sé', hint: 'Te lo muestro y decidís después' },
  { id: 'no', title: 'No, voy yo', hint: 'Sin VARA Visit' },
]

const HOW = ['Elegís qué querés hacer', 'Te llevo a cada pantalla y te marco qué tocar', 'Seguís cuando quieras']

/** Teclado de un grupo de opciones (ARIA radiogroup): flechas mueven y eligen, un solo punto de tabulación. */
function radioKeys<T extends string>(e: React.KeyboardEvent<HTMLElement>, ids: readonly T[], current: T | null, choose: (id: T) => void) {
  const forward = e.key === 'ArrowDown' || e.key === 'ArrowRight'
  const back = e.key === 'ArrowUp' || e.key === 'ArrowLeft'
  if (!forward && !back && e.key !== 'Home' && e.key !== 'End') return
  e.preventDefault()
  const at = current ? ids.indexOf(current) : -1
  const next = e.key === 'Home' ? 0 : e.key === 'End' ? ids.length - 1
    : forward ? (at + 1) % ids.length : (at <= 0 ? ids.length - 1 : at - 1)
  choose(ids[next])
  const group = e.currentTarget // el evento de React ya no existe dentro del callback
  requestAnimationFrame(() => group.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus())
}

interface Props {
  open: boolean
  state: GuidedState | null
  onClose: () => void
  onStart: (goal: GuidedGoal, visit: VisitChoice) => void
  onNext: () => void
  onPrev: () => void
  onGoTo: (id: string) => void
  onChange: (goal: GuidedGoal, visit: VisitChoice) => void
  onReset: () => void
}

/** Recorrido guiado: elegís qué querés hacer, si querés VARA Visit, y VARA te lleva paso a paso. */
export function GuidedJourneyDialog({ open, state, onClose, onStart, onNext, onPrev, onGoTo, onChange, onReset }: Props) {
  const [goal, setGoal] = useState<GuidedGoal | null>(null)
  const [visit, setVisit] = useState<VisitChoice>('undecided')
  const [changing, setChanging] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const opener = document.activeElement as HTMLElement | null
    panelRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onClose(); return }
      if (e.key !== 'Tab' || !panelRef.current) return
      // Focus trap: Tab y Shift+Tab se quedan dentro del diálogo.
      const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'))
      if (items.length === 0) { e.preventDefault(); return }
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      if (e.shiftKey && (active === first || active === panelRef.current)) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus() }
    }
    window.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      if (opener && document.contains(opener)) opener.focus()
    }
  }, [open, onClose])

  if (!open) return null

  const choosing = !state || changing
  const steps = state ? stepsFor(state.goal, state.visit) : []
  const step = state ? currentStep(state) : null
  const { done, total } = state ? progress(state) : { done: 0, total: 0 }
  const pct = total ? Math.round((done / total) * 100) : 0
  const finished = state ? isFinished(state) : false

  const confirmChoice = () => {
    if (!goal) return
    if (state && changing) onChange(goal, visit)
    else onStart(goal, visit)
    setChanging(false)
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4" role="presentation">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="guided-title"
        className="vara-dialog-in relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl outline-none sm:max-w-lg sm:rounded-3xl"
      >
        <div className="relative px-6 pb-5 pt-6 text-white" style={{ background: 'linear-gradient(155deg, var(--color-brand-800) 0%, var(--color-brand-600) 55%, var(--color-brand-500) 100%)' }}>
          <button type="button" onClick={onClose} aria-label="Cerrar recorrido" className="absolute right-2 top-2 rounded-full p-3 text-white/80 hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-white">
            <X size={18} aria-hidden="true" />
          </button>
          <p className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-white/80">
            <Sparkles size={13} aria-hidden="true" /> Recorrido VARA
          </p>
          <h2 id="guided-title" className="text-xl font-extrabold leading-tight">
            {choosing ? 'Te acompañamos, paso a paso' : finished ? (state && allDone(state) ? '¡Recorrido completo!' : 'Te faltan algunas misiones') : step?.title}
          </h2>
          {!choosing && (
            <div className="mt-3" aria-label={`Avance: ${done} de ${total} pasos`}>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/25">
                <div className="h-full rounded-full bg-white transition-all duration-500" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-1 text-xs text-white/80">{done} de {total} pasos</p>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {choosing ? (
            <div className="space-y-5">
              <div>
                <p className="text-sm leading-relaxed text-slate-600">
                  No hace falta saber de propiedades. Te mostramos qué mirar, qué preguntar y qué dejar en manos de tu escribano.
                </p>
                <ol className="mt-4 grid grid-cols-3 gap-2" aria-label="Cómo funciona">
                  {HOW.map((h, i) => (
                    <li key={h} className="vara-node text-center" style={{ animationDelay: `${180 + i * 160}ms` }}>
                      <span className="relative mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-brand-600 text-sm font-extrabold text-white shadow-sm">
                        {i + 1}
                        {i < HOW.length - 1 && <span aria-hidden="true" className="vara-line absolute left-full top-1/2 h-0.5 w-[calc(100%+0.5rem)] -translate-y-1/2 bg-brand-200" style={{ animationDelay: `${300 + i * 160}ms` }} />}
                      </span>
                      <span className="mt-1.5 block text-xs font-semibold leading-tight text-slate-600">{h}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <p className="text-sm font-bold text-slate-900">¿Qué querés hacer?</p>
              <div className="space-y-2.5" role="radiogroup" aria-label="Qué querés hacer" onKeyDown={e => radioKeys(e, GOALS.map(g => g.id), goal, setGoal)}>
                {GOALS.map(({ id, title, hint, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={goal === id}
                    tabIndex={goal === id || (!goal && id === GOALS[0].id) ? 0 : -1}
                    onClick={() => setGoal(id)}
                    className={`flex w-full items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-left transition-all active:scale-[0.99] ${goal === id ? 'border-brand-500 bg-brand-50 shadow-sm' : 'border-slate-100 hover:border-brand-200'}`}
                  >
                    <span className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full ${goal === id ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                      <Icon size={18} aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block text-sm font-bold text-slate-900">{title}</span>
                      <span className="block text-xs text-slate-500">{hint}</span>
                    </span>
                  </button>
                ))}
              </div>
              {goal && (
                <div>
                  <p className="mb-2 text-sm font-bold text-slate-900">¿Querés que una persona verificada visite por vos? <span className="font-normal text-slate-500">(VARA Visit, servicio pago)</span></p>
                  <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="VARA Visit" onKeyDown={e => radioKeys(e, VISITS.map(v => v.id), visit, setVisit)}>
                    {VISITS.map(v => (
                      <button
                        key={v.id}
                        type="button"
                        role="radio"
                        aria-checked={visit === v.id}
                        tabIndex={visit === v.id ? 0 : -1}
                        onClick={() => setVisit(v.id)}
                        className={`rounded-xl border-2 px-2 py-2.5 text-center transition-all ${visit === v.id ? 'border-brand-500 bg-brand-50' : 'border-slate-100 hover:border-brand-200'}`}
                      >
                        <span className="block text-xs font-bold text-slate-900">{v.title}</span>
                        <span className="mt-0.5 block text-[11px] leading-tight text-slate-500">{v.hint}</span>
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-slate-400">Elegir VARA Visit acá no lo contrata. Podés cambiar esto cuando quieras.</p>
                </div>
              )}
            </div>
          ) : finished ? (
            state && allDone(state) ? (
              <div className="py-4 text-center">
                <PartyPopper className="mx-auto mb-3 text-brand-600" size={36} aria-hidden="true" />
                <p className="text-sm text-slate-600">Hiciste todo el camino. Podés volver a abrir este recorrido cuando quieras desde «Guíame», o preguntarle a VARA lo que no te quedó claro.</p>
              </div>
            ) : (
              <div>
                <p className="text-sm leading-relaxed text-slate-600">Ya pasaste por todas las pantallas. Para completar el recorrido te falta hacer {state ? pendingSteps(state).length : 0} {state && pendingSteps(state).length === 1 ? 'cosa' : 'cosas'}:</p>
                <ul className="mt-3 space-y-1.5">
                  {state && pendingSteps(state).map(s => (
                    <li key={s.id}>
                      <Link href={s.href} onClick={() => { onGoTo(s.id); onClose() }} className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 px-3 py-3 text-sm font-semibold text-slate-800 hover:border-brand-200 hover:bg-brand-50">
                        <span>{s.title}</span>
                        <ArrowRight size={14} aria-hidden="true" className="text-brand-600" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )
          ) : step ? (
            <div>
              <p className="text-sm leading-relaxed text-slate-600">{step.body}</p>
              {state && isStepDone(state, step.id) && (
                <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700"><Check size={12} aria-hidden="true" /> Ya lo hiciste</p>
              )}
              <ol className="mt-5 space-y-1.5" aria-label="Todos los pasos">
                {steps.map(s => {
                  const isDone = state!.completed.includes(s.id)
                  const isCurrent = s.id === step.id
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => onGoTo(s.id)}
                        aria-current={isCurrent ? 'step' : undefined}
                        className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-3 text-left text-xs sm:py-1.5 transition-colors ${isCurrent ? 'bg-brand-50 font-bold text-brand-700' : 'text-slate-500 hover:bg-slate-50'}`}
                      >
                        <span className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-[10px] ${isDone ? 'bg-emerald-500 text-white' : isCurrent ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
                          {isDone ? <Check size={11} aria-hidden="true" /> : steps.indexOf(s) + 1}
                        </span>
                        {s.title}
                      </button>
                    </li>
                  )
                })}
              </ol>
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 px-6 py-4">
          {choosing ? (
            <>
              {changing && <button type="button" onClick={() => setChanging(false)} className="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 hover:bg-slate-50">Cancelar</button>}
              <button type="button" disabled={!goal} onClick={confirmChoice} className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-700 disabled:opacity-40">
                Empezar el recorrido <ArrowRight size={15} aria-hidden="true" />
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={onPrev} aria-label="Paso anterior" className="rounded-xl p-2.5 text-slate-500 hover:bg-slate-50 disabled:opacity-30" disabled={!state || state.index === 0}>
                <ChevronLeft size={18} aria-hidden="true" />
              </button>
              <button type="button" onClick={() => { setGoal(state!.goal); setVisit(state!.visit); setChanging(true) }} className="rounded-xl px-3 py-3 text-xs font-semibold text-slate-500 hover:bg-slate-50 sm:px-2 sm:py-2">Cambiar objetivo</button>
              <button type="button" onClick={() => { onReset(); setGoal(null); onClose() }} className="rounded-xl px-3 py-3 text-xs font-semibold text-slate-500 hover:bg-slate-50 sm:px-2 sm:py-2">Reiniciar</button>
              {step && !finished && (
                <div className="ml-auto flex gap-2">
                  <Link href={step.href} onClick={onClose} className="inline-flex items-center rounded-full border-2 border-brand-100 px-4 py-2.5 text-sm font-bold text-brand-700 hover:bg-brand-50">Ir a verlo</Link>
                  <button type="button" onClick={onNext} className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-700">
                    Siguiente <ArrowRight size={15} aria-hidden="true" />
                  </button>
                </div>
              )}
              {finished && <button type="button" onClick={onClose} className="ml-auto rounded-full bg-brand-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-700">Listo</button>}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
