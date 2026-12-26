import type { Metadata } from 'next'
import Link from 'next/link'
import { PublicHeader } from '@/components/layout/PublicHeader'
import { PageHero } from '@/components/ui/PageHero'
import { JsonLd } from '@/components/seo/JsonLd'
import { GUIDES, guidePath } from '@/data/guides'
import { breadcrumbJsonLd, pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  path: '/guias',
  title: 'Guías para comprar o vender una propiedad sin inmobiliaria',
  absoluteTitle: true,
  description: 'Costo total de comprar, qué documentos pedir, cómo vender sin comisión, comprar en CDMX, gastos notariales en México y qué mirar en una visita. Con fuentes oficiales.',
})

export default function GuiasPage() {
  return (
    <main id="main-content" tabIndex={-1} className="home-warm min-h-screen bg-surface text-ink">
      <JsonLd data={breadcrumbJsonLd([{ name: 'Guías', path: '/guias' }])} />
      <PublicHeader />
      <PageHero title="Guías para comprar o vender sin inmobiliaria" lead="Respuestas claras, con fuentes oficiales, para Argentina y México." />
      <div className="mx-auto max-w-3xl px-5 py-12">
        <ul className="grid gap-4">
          {GUIDES.map(g => (
            <li key={g.slug}>
              <Link href={guidePath(g.slug)} className="block rounded-2xl border border-line bg-white p-5 transition hover:border-brand-300">
                <p className="font-display text-lg font-bold text-brand-900">{g.h1}</p>
                <p className="mt-1 text-sm text-ink-soft">{g.description}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}
