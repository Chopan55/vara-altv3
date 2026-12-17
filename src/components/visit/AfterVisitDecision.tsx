'use client'

import { useState } from 'react'
import Link from 'next/link'

const OPTIONS = [
  { id: 'clarify', label: 'Me faltan datos', text: 'Pedí por escrito las respuestas pendientes antes de avanzar.' },
  { id: 'again', label: 'Quiero volver a verla', text: 'Anotá qué necesitás comprobar y coordiná una segunda visita.' },
  { id: 'offer', label: 'Quiero evaluar una oferta', text: 'Revisá precio, gastos y documentación antes de definir importe y plazos.' },
  { id: 'pass', label: 'Prefiero seguir buscando', text: 'Guardá los motivos para comparar con otras propiedades.' },
] as const

/** Reflexión privada de esta pantalla, separada del reporte del Partner. */
export function AfterVisitDecision() {
  const [choice, setChoice] = useState<(typeof OPTIONS)[number]['id'] | null>(null)
  return (
    <details className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <summary className="cursor-pointer text-sm font-semibold text-slate-900">¿Qué querés hacer después?</summary>
      <p className="mt-2 text-xs text-slate-600">Elegí una opción para orientar tu próximo paso. Esta selección no se envía al Partner.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {OPTIONS.map(o => <button key={o.id} type="button" aria-pressed={choice === o.id} onClick={() => setChoice(o.id)}
          className={`rounded-lg border px-3 py-2 text-xs font-semibold ${choice === o.id ? 'border-brand-600 bg-brand-50' : 'border-slate-200 bg-white'}`}>{o.label}</button>)}
      </div>
      {choice && <p role="status" className="mt-3 text-sm text-slate-700">{OPTIONS.find(o => o.id === choice)?.text}</p>}
      {choice === 'offer' && <Link href="/negociacion" className="mt-2 inline-block text-sm font-semibold text-brand-700 underline">Ver herramientas de negociación</Link>}
    </details>
  )
}
