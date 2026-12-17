import type { SubjectProperty } from '@/lib/analysis/types'
import { visitGuide } from '@/lib/propertyJourneyTools'

export function VisitPreparation({ subject }: { subject: SubjectProperty }) {
  const questions = visitGuide(subject)
  return (
    <details className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 print:hidden">
      <summary className="cursor-pointer font-semibold text-slate-900">Prepará tu visita</summary>
      <p className="mt-2 text-sm text-slate-600">Una guía para llevar al recorrido. Marcá cada punto cuando lo confirmes.</p>
      <ul className="mt-3 space-y-3">
        {questions.map(q => <li key={q}><label className="flex items-start gap-2 text-sm text-slate-700">
          <input type="checkbox" className="mt-1 accent-brand-700" /> <span>{q}</span>
        </label></li>)}
      </ul>
      <p className="mt-3 text-xs text-slate-500">La visita orienta tus preguntas. Las condiciones técnicas y legales requieren revisión profesional.</p>
    </details>
  )
}
