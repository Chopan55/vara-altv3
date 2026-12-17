import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { VaraLogo } from '@/components/ui/VaraLogo'
import { ButtonLink } from '@/components/ui/Button'
import { JsonLd } from '@/components/seo/JsonLd'
import { GUIDES, guideBySlug, guidePath } from '@/data/guides'
import { formatCopiedAt } from '@/data/exampleListing'
import { articleJsonLd, breadcrumbJsonLd, pageMetadata } from '@/lib/seo'

/** Guía pública: respuesta directa arriba, secciones, fuentes oficiales y fecha de revisión. */
export const dynamicParams = false

export function generateStaticParams() {
  return GUIDES.map(g => ({ guia: g.slug }))
}

type Props = { params: Promise<{ guia: string }> }

const COUNTRY_LABEL = { AR: 'Argentina', MX: 'México', 'AR-MX': 'Argentina y México' } as const

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { guia } = await params
  const g = guideBySlug(guia)
  if (!g) return {}
  return pageMetadata({ path: guidePath(g.slug), title: g.title, description: g.description })
}

export default async function GuiaPage({ params }: Props) {
  const { guia } = await params
  const g = guideBySlug(guia)
  if (!g) notFound()
  const path = guidePath(g.slug)
  const others = GUIDES.filter(o => o.slug !== g.slug)
  return (
    <main id="main-content" tabIndex={-1} className="home-warm min-h-screen bg-surface text-ink">
      <JsonLd data={articleJsonLd({ title: g.h1, description: g.description, path, reviewed: g.reviewed, sources: g.sources, inLanguage: g.country === 'MX' ? 'es-MX' : g.country === 'AR' ? 'es-AR' : 'es' })} />
      <JsonLd data={breadcrumbJsonLd([{ name: 'Guías', path: '/guias' }, { name: g.h1, path }])} />
      <header className="sticky top-0 z-50 border-b border-line/70 bg-surface/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <VaraLogo size={26} />
          <ButtonLink href="/login" variant="secondary">Entrar</ButtonLink>
        </div>
      </header>

      <article className="mx-auto max-w-3xl px-5 py-12">
        <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">
          <Link href="/guias" className="hover:underline">Guías</Link> · {COUNTRY_LABEL[g.country]}
        </p>
        <h1 className="font-display mt-2 text-3xl font-extrabold text-brand-900 text-balance md:text-4xl">{g.h1}</h1>
        <p className="mt-2 text-sm text-ink-soft">Revisada el <time dateTime={g.reviewed}>{formatCopiedAt(g.reviewed)}</time>. Es orientación general: tu escribano o notario confirma cada caso.</p>
        <p className="mt-6 rounded-xl border border-brand-100 bg-white p-5 text-lg leading-relaxed text-ink">{g.answer}</p>

        {g.sections.map(s => (
          <section key={s.h2} className="mt-10">
            <h2 className="text-xl font-extrabold text-brand-900">{s.h2}</h2>
            {s.paragraphs.map(p => <p key={p} className="mt-3 leading-relaxed text-ink-soft">{p}</p>)}
            {s.list && (
              <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-ink-soft">
                {s.list.map(i => <li key={i}>{i}</li>)}
              </ul>
            )}
          </section>
        ))}

        <div className="mt-10 flex justify-center">
          <ButtonLink href={g.cta.href} size="lg" variant="sun">{g.cta.label}</ButtonLink>
        </div>

        <section className="mt-12 border-t border-line pt-6">
          <h2 className="text-base font-bold text-ink">Fuentes</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {g.sources.map(s => (
              <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer" className="text-brand-700 hover:underline">{s.label}</a></li>
            ))}
          </ul>
        </section>

        <nav aria-label="Otras guías" className="mt-10">
          <h2 className="text-base font-bold text-ink">Otras guías</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {others.map(o => <li key={o.slug}><Link href={guidePath(o.slug)} className="text-brand-700 hover:underline">{o.h1}</Link></li>)}
            <li><Link href="/preguntas-frecuentes" className="text-brand-700 hover:underline">Preguntas frecuentes</Link></li>
          </ul>
        </nav>
      </article>
    </main>
  )
}
