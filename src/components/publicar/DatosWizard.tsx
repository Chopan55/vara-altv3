'use client'
import { useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Check, Info } from 'lucide-react'
import { cn } from '@/lib/utils'
import { FEATURES, PROPERTY_TYPES, type PublishForm } from './model'

const INPUT = 'w-full border border-slate-200 rounded-xl px-3 py-3 text-base text-slate-800 focus:outline-none focus:border-brand-400 focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-1 placeholder:text-slate-300'

interface Step {
  id: string
  question: string
  hint: string
  /** Devuelve el motivo por el que no se puede avanzar; undefined si está bien (o si es opcional). */
  problem?: (f: PublishForm) => string | undefined
  optional?: boolean
}

const STEPS: Step[] = [
  { id: 'type', question: '¿Qué tipo de propiedad es?', hint: 'Elegí la que más se parezca. Después podés corregirlo.' },
  {
    id: 'address', question: '¿Dónde está?', hint: 'Empezá con la calle y el número de casa. Lo usamos para armar tu aviso.',
    problem: f => (f.address.trim().length < 3 ? 'Escribí la calle y el número.' : undefined),
  },
  {
    id: 'price', question: '¿Cuánto querés pedir?', hint: 'Es el precio de salida, en dólares. Más adelante VARA te ayuda a contrastarlo con propiedades parecidas.',
    problem: f => (!(Number(f.price) > 0) ? 'Poné un precio mayor a cero.' : undefined),
  },
  { id: 'surface', question: '¿Cuántos metros tiene?', hint: 'Total del terreno o unidad y, si lo sabés, los cubiertos.', optional: true },
  { id: 'rooms', question: '¿Cómo es por dentro?', hint: 'Ambientes, dormitorios y baños.', optional: true },
  { id: 'features', question: '¿Qué la hace especial?', hint: 'Marcá solo lo que realmente tiene.', optional: true },
  { id: 'title', question: '¿Cómo la titulamos?', hint: 'Un título claro y sin exagerar. Podés usar la sugerencia.', optional: true },
]

function suggestTitle(f: PublishForm): string {
  const rooms = f.rooms ? ` ${f.rooms} amb.` : ''
  const place = f.neighborhood || f.city
  return `${f.type}${rooms}${place ? ` en ${place}` : ''}`
}

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</label>
      {children}
    </div>
  )
}

/**
 * Carga guiada de la propiedad: una pregunta por pantalla, con ayuda concreta. Usa el mismo formulario del aviso,
 * así que lo que se carga acá es lo que después se ve completo en la página.
 */
export function DatosWizard({ form, set, toggleFeature, onDone }: {
  form: PublishForm
  set: (k: keyof PublishForm, v: string) => void
  toggleFeature: (f: string) => void
  /** Termina la guía (al final o con «Prefiero completar todo en una página»). */
  onDone: () => void
}) {
  const [i, setI] = useState(0)
  const [showProblem, setShowProblem] = useState(false)
  const step = STEPS[i]
  const problem = step.problem?.(form)
  const last = i === STEPS.length - 1

  const next = () => {
    if (problem) { setShowProblem(true); return }
    setShowProblem(false)
    if (last) onDone(); else setI(n => n + 1)
  }
  const back = () => { setShowProblem(false); setI(n => Math.max(0, n - 1)) }

  return (
    <section aria-labelledby="wizard-q" className="rounded-2xl border border-cream-line bg-white p-5 shadow-card">
      <div className="mb-4 flex items-center justify-between text-xs text-slate-600">
        <span>Paso {i + 1} de {STEPS.length}</span>
        <button type="button" onClick={onDone} className="min-h-11 font-semibold text-brand-700 hover:text-brand-800">Prefiero completar todo en una página</button>
      </div>
      <div className="mb-5 h-1.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={i + 1} aria-label="Avance de la carga">
        <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${((i + 1) / STEPS.length) * 100}%` }} />
      </div>

      <p className="sr-only" aria-live="polite">Paso {i + 1} de {STEPS.length}: {step.question}</p>
      <form onSubmit={e => { e.preventDefault(); next() }} noValidate>
        <h2 id="wizard-q" className="text-2xl font-bold text-slate-900 [font-family:var(--font-family-serif)]">{step.question}</h2>
        <p className="mt-2 flex gap-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
          <Info size={16} aria-hidden="true" className="mt-0.5 flex-shrink-0 text-slate-500" />{step.hint}
        </p>

        <div className="mt-5 space-y-4">
          {step.id === 'type' && (
            <div role="radiogroup" aria-labelledby="wizard-q" className="flex flex-wrap gap-2">
              {PROPERTY_TYPES.map(t => (
                <button key={t} type="button" role="radio" aria-checked={form.type === t} onClick={() => set('type', t)}
                  className={cn('min-h-11 rounded-xl border px-4 text-sm font-semibold transition-colors',
                    form.type === t ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-700 hover:border-slate-300')}>
                  {t}
                </button>
              ))}
            </div>
          )}
          {step.id === 'address' && (
            <>
              <Field id="w-address" label="Calle y número"><input id="w-address" autoFocus aria-invalid={showProblem && !!problem} aria-describedby={showProblem && problem ? 'wizard-err' : undefined} value={form.address} onChange={e => set('address', e.target.value)} placeholder="Av. Los Robles 432" className={INPUT} /></Field>
              <Field id="w-neighborhood" label="Barrio"><input id="w-neighborhood" value={form.neighborhood} onChange={e => set('neighborhood', e.target.value)} className={INPUT} /></Field>
              <Field id="w-city" label="Ciudad"><input id="w-city" value={form.city} onChange={e => set('city', e.target.value)} className={INPUT} /></Field>
            </>
          )}
          {step.id === 'price' && (
            <Field id="w-price" label="Precio en USD"><input id="w-price" autoFocus aria-invalid={showProblem && !!problem} aria-describedby={showProblem && problem ? 'wizard-err' : undefined} type="number" inputMode="numeric" min={0} value={form.price} onChange={e => set('price', e.target.value)} placeholder="185000" className={INPUT} /></Field>
          )}
          {step.id === 'surface' && (
            <div className="grid grid-cols-2 gap-3">
              <Field id="w-surface" label="Total (m²)"><input id="w-surface" autoFocus inputMode="numeric" value={form.surface} onChange={e => set('surface', e.target.value)} className={INPUT} /></Field>
              <Field id="w-covered" label="Cubiertos (m²)"><input id="w-covered" inputMode="numeric" value={form.coveredSurface} onChange={e => set('coveredSurface', e.target.value)} className={INPUT} /></Field>
            </div>
          )}
          {step.id === 'rooms' && (
            <div className="grid grid-cols-3 gap-3">
              <Field id="w-rooms" label="Ambientes"><input id="w-rooms" autoFocus inputMode="numeric" value={form.rooms} onChange={e => set('rooms', e.target.value)} className={INPUT} /></Field>
              <Field id="w-bedrooms" label="Dormitorios"><input id="w-bedrooms" inputMode="numeric" value={form.bedrooms} onChange={e => set('bedrooms', e.target.value)} className={INPUT} /></Field>
              <Field id="w-bathrooms" label="Baños"><input id="w-bathrooms" inputMode="numeric" value={form.bathrooms} onChange={e => set('bathrooms', e.target.value)} className={INPUT} /></Field>
            </div>
          )}
          {step.id === 'features' && (
            <div className="flex flex-wrap gap-2">
              {FEATURES.map(f => {
                const on = form.features.includes(f)
                return (
                  <button key={f} type="button" aria-pressed={on} onClick={() => toggleFeature(f)}
                    className={cn('inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-4 text-sm font-semibold transition-colors',
                      on ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-700 hover:border-slate-300')}>
                    {on && <Check size={14} aria-hidden="true" />}{f}
                  </button>
                )
              })}
            </div>
          )}
          {step.id === 'title' && (
            <>
              <Field id="w-title" label="Título del aviso"><input id="w-title" autoFocus value={form.title} onChange={e => set('title', e.target.value)} className={INPUT} /></Field>
              <button type="button" onClick={() => set('title', suggestTitle(form))} className="min-h-11 text-sm font-semibold text-brand-700 hover:text-brand-800">Usar sugerencia: «{suggestTitle(form)}»</button>
            </>
          )}
        </div>

        {showProblem && problem && <p id="wizard-err" role="alert" className="mt-3 text-sm font-medium text-red-600">{problem}</p>}

        <div className="mt-6 flex items-center justify-between gap-3">
          <button type="button" onClick={back} disabled={i === 0}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-slate-600 hover:text-slate-900 disabled:invisible">
            <ArrowLeft size={14} aria-hidden="true" /> Atrás
          </button>
          <div className="flex items-center gap-3">
            {step.optional && !last && (
              <button type="button" onClick={() => { setShowProblem(false); setI(n => n + 1) }} className="min-h-11 px-2 text-sm font-semibold text-slate-600 hover:text-slate-900">Saltar</button>
            )}
            <button type="submit" className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
              {last ? 'Listo, ver mi aviso' : 'Siguiente'} <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      </form>
    </section>
  )
}
