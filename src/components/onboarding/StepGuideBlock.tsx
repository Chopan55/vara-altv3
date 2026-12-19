import { CheckCircle2, LifeBuoy, Target, ListChecks } from 'lucide-react'
import type { StepGuide } from '@/lib/onboarding/stepGuide'

/**
 * El detalle de un paso, siempre con la misma forma: para qué sirve, qué hacer, qué vas a ver y qué
 * hacer si algo falla. Que cada paso se lea igual es lo que evita que alguien se pierda.
 */
export function StepGuideBlock({ guide, what }: { guide: StepGuide; what: string[] }) {
  return (
    <dl className="mt-3 space-y-3 text-sm">
      <div className="flex gap-2.5">
        <Target size={15} className="mt-0.5 flex-shrink-0 text-brand-700" aria-hidden="true" />
        <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Para qué sirve</dt>
          <dd className="mt-0.5 leading-relaxed text-slate-700">{guide.why}</dd></div>
      </div>
      <div className="flex gap-2.5">
        <ListChecks size={15} className="mt-0.5 flex-shrink-0 text-brand-700" aria-hidden="true" />
        <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Qué hacer</dt>
          <dd className="mt-0.5">
            <ul className="list-disc space-y-0.5 pl-4 leading-relaxed text-slate-700">{what.map(w => <li key={w}>{w}</li>)}</ul>
          </dd></div>
      </div>
      <div className="flex gap-2.5">
        <CheckCircle2 size={15} className="mt-0.5 flex-shrink-0 text-emerald-600" aria-hidden="true" />
        <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Qué vas a ver al terminar</dt>
          <dd className="mt-0.5 leading-relaxed text-slate-700">{guide.result}</dd></div>
      </div>
      <div className="flex gap-2.5">
        <LifeBuoy size={15} className="mt-0.5 flex-shrink-0 text-amber-600" aria-hidden="true" />
        <div><dt className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Si algo falla</dt>
          <dd className="mt-0.5 leading-relaxed text-slate-700">{guide.ifFails}</dd></div>
      </div>
    </dl>
  )
}

export function Glossary({ items, title = 'Palabras que vas a ver' }: { items: { term: string; meaning: string }[]; title?: string }) {
  return (
    <section className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card">
      <h2 className="text-sm font-extrabold text-slate-900">{title}</h2>
      <dl className="mt-3 divide-y divide-slate-100">
        {items.map(i => (
          <div key={i.term} className="grid gap-1 py-2 sm:grid-cols-[170px_1fr] sm:gap-4">
            <dt className="text-sm font-semibold text-slate-900">{i.term}</dt>
            <dd className="text-sm leading-relaxed text-slate-600">{i.meaning}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
