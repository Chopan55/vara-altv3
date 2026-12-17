import type { Metadata } from 'next'
import Link from 'next/link'
import { VaraLogo } from '@/components/ui/VaraLogo'
import { ButtonLink } from '@/components/ui/Button'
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
      <header className="sticky top-0 z-50 border-b border-line/70 bg-surface/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <VaraLogo size={26} />
          <ButtonLink href="/login" variant="secondary">Entrar</ButtonLink>
        </div>
      </header>
      <div className="mx-auto max-w-3xl px-5 py-12">
        <h1 className="font-display text-3xl font-extrabold text-brand-900 text-balance md:text-4xl">Guías para comprar o vender sin inmobiliaria</h1>
        <p className="mt-3 text-lg text-ink-soft">Respuestas claras, con fuentes oficiales, para Argentina y México.</p>
        <ul className="mt-8 grid gap-4">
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
