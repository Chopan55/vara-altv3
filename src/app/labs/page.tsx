import type { Metadata } from 'next'
import { breadcrumbJsonLd, pageMetadata } from '@/lib/seo'
import { JsonLd } from '@/components/seo/JsonLd'
import Link from 'next/link'
import { ArrowRight, FlaskConical } from 'lucide-react'
import { PublicHeader } from '@/components/layout/PublicHeader'
import { PageHero } from '@/components/ui/PageHero'

export const metadata: Metadata = pageMetadata({
  path: '/labs',
  title: 'VARA Labs: herramientas en prueba',
  absoluteTitle: true,
  description: 'Herramientas experimentales de VARA, en prueba antes de sumarse al producto. No cambian tus datos sin que lo veas.',
})

const experiments = [
  { title: 'Visual Intelligence', desc: 'Subí una foto y visualizá cómo podría quedar con otra pintura o ambientación. Es una imagen generada, no el estado real.' },
  { title: 'Respuestas a mensajes', desc: 'Pegá lo que te mandaron por WhatsApp o mail y VARA te sugiere qué responder. Vos revisás y decidís.' },
  { title: 'Más experimentos', desc: 'Probamos ideas nuevas antes de sumarlas al producto. Pueden cambiar o desaparecer.' },
]

export default function LabsPage() {
  return (
    <main className="min-h-screen bg-white text-slate-900">
      <JsonLd data={breadcrumbJsonLd([{ name: 'VARA Labs', path: '/labs' }])} />
      <PublicHeader />
      <PageHero
        width="max-w-6xl"
        eyebrow={<span className="inline-flex items-center gap-1.5"><FlaskConical size={14} aria-hidden="true" /> Experimental</span>}
        title="VARA Labs"
        lead="Herramientas en prueba. No son parte de tu operación y no cambian tus datos sin que lo veas."
      />
      <div className="mx-auto max-w-6xl px-5 py-14">
        <div className="grid gap-4 md:grid-cols-3">
          {experiments.map(e => (
            <div key={e.title} className="rounded-2xl border border-slate-200 p-5">
              <p className="font-bold">{e.title}</p>
              <p className="mt-2 text-sm text-slate-500">{e.desc}</p>
            </div>
          ))}
        </div>
        <Link href="/vara-labs" className="mt-8 inline-flex items-center gap-2 rounded-full bg-brand-600 px-5 py-3 text-sm font-bold text-white hover:bg-brand-500">
          Probar los experimentos <ArrowRight size={14} />
        </Link>
      </div>
    </main>
  )
}
