import type { Metadata } from 'next'
import Link from 'next/link'
import { VaraLogo } from '@/components/ui/VaraLogo'
import { ButtonLink } from '@/components/ui/Button'
import { Section } from '@/components/ui/Section'
import { FaqList } from '@/components/home/FaqList'
import { JsonLd } from '@/components/seo/JsonLd'
import { FAQS, FAQ_TOPICS } from '@/lib/faq/faq'
import { breadcrumbJsonLd, faqJsonLd, pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  path: '/preguntas-frecuentes',
  title: 'Preguntas frecuentes sobre comprar o vender sin inmobiliaria',
  absoluteTitle: true,
  description: 'Qué es VARA, cuánto cuesta, si reemplaza al escribano, qué pasa con la plata, en qué países funciona y qué es VARA Visit. Respuestas cortas y claras.',
})

/**
 * Página única de preguntas frecuentes: todas las preguntas, agrupadas por tema.
 * Es la única con FAQPage (JSON-LD), con el mismo texto que se ve en pantalla.
 * La portada y otras páginas muestran 3 o 4 y linkean acá.
 */
export default function PreguntasFrecuentesPage() {
  const groups = FAQ_TOPICS.map(t => ({ ...t, items: FAQS.filter(f => f.topic === t.id) })).filter(g => g.items.length > 0)
  return (
    <main id="main-content" tabIndex={-1} className="home-warm min-h-screen bg-surface text-ink">
      <JsonLd data={faqJsonLd(groups.flatMap(g => g.items))} />
      <JsonLd data={breadcrumbJsonLd([{ name: 'Preguntas frecuentes', path: '/preguntas-frecuentes' }])} />
      <header className="sticky top-0 z-50 border-b border-line/70 bg-surface/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <VaraLogo size={26} />
          <ButtonLink href="/login" variant="secondary">Entrar</ButtonLink>
        </div>
      </header>

      <Section width="narrow" space="md">
        <h1 className="font-display text-center text-3xl font-extrabold text-brand-900 text-balance md:text-5xl">Preguntas frecuentes</h1>
        <p className="mt-4 text-center text-lg text-ink-soft">Sobre comprar o vender una propiedad sin inmobiliaria con VARA, en Argentina y México.</p>
        <nav aria-label="Temas" className="mt-6 flex flex-wrap justify-center gap-2">
          {groups.map(g => (
            <a key={g.id} href={`#${g.id}`} className="rounded-full border border-line bg-white px-3 py-1.5 text-sm font-semibold text-brand-800 hover:border-brand-300">{g.title}</a>
          ))}
        </nav>

        {groups.map(g => (
          <section key={g.id} id={g.id} aria-labelledby={`${g.id}-titulo`} className="mt-12 scroll-mt-20">
            <h2 id={`${g.id}-titulo`} className="text-xl font-extrabold text-brand-900">{g.title}</h2>
            <FaqList items={g.items} className="mt-4" />
          </section>
        ))}

        <div className="mt-12 text-center">
          <p className="text-ink-soft">¿Querés más detalle? Mirá las <Link href="/guias" className="font-semibold text-brand-700 hover:underline">guías para comprar o vender sin inmobiliaria</Link>.</p>
          <p className="mt-2 text-ink-soft">¿No encontraste tu pregunta? En la portada podés preguntarle a VARA o escribirnos.</p>
          <div className="mt-4 flex justify-center">
            <ButtonLink href="/#preguntas" variant="secondary">Preguntarle a VARA</ButtonLink>
          </div>
        </div>
      </Section>
    </main>
  )
}
