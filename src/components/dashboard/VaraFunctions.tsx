'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useCountryPreference } from '@/hooks/useCountryPreference'
import { VARA_CONTENT, VARA_FUNCTIONS } from '@/data/varaFunctions'

export function VaraFunctions() {
  const { country } = useCountryPreference()
  const c = VARA_CONTENT[country === 'MX' ? 'MX' : 'AR']
  const figures = [
    { n: c.risk, t: 'sobre riesgos legales y prácticos' },
    { n: c.architect, t: 'para mirar la propiedad como un arquitecto' },
    { n: c.decor, t: 'de ambientación' },
    { n: c.process, t: 'sobre los pasos de la operación' },
  ]
  return (
    <section aria-labelledby="vara-funciones" className="space-y-4">
      <h2 id="vara-funciones" className="font-display text-xl font-extrabold text-ink">Todo lo que VARA hace por ti</h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {VARA_FUNCTIONS.map(f => (
          <li key={f.title}>
            <Link href={f.href} className="block h-full overflow-hidden rounded-2xl border border-slate-200 bg-white hover:border-brand-400">
              <div className="relative h-32 bg-slate-100">
                <Image src={f.image} alt="" fill sizes="(min-width: 640px) 360px, 100vw" className="object-cover object-top" />
              </div>
              <div className="p-4">
                <h3 className="text-sm font-bold text-slate-900">{f.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{f.what}</p>
                <p className="mt-2 text-sm font-semibold text-brand-700">{f.gain}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="text-sm font-bold text-slate-900">Con qué información te responde VARA</h3>
        <p className="mt-1 text-sm text-slate-600">
          {c.total} fichas sobre compra y venta en {country === 'MX' ? 'México' : 'Argentina'}:
        </p>
        <ul className="mt-3 grid grid-cols-2 gap-3">
          {figures.map(f => (
            <li key={f.t}>
              <p className="font-display text-2xl font-extrabold text-brand-700">{f.n}</p>
              <p className="text-xs text-slate-600">{f.t}</p>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-slate-600">
          Cita más de {c.laws} leyes y normas, por ejemplo {c.lawExamples}. VARA orienta: la revisión formal la confirma tu {country === 'MX' ? 'notario' : 'escribano'}.
        </p>
      </div>
    </section>
  )
}
