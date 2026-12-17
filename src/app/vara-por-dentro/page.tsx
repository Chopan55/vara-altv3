import { breadcrumbJsonLd, pageMetadata } from '@/lib/seo'
import { JsonLd } from '@/components/seo/JsonLd'
import type { Metadata } from 'next'
import { VaraLogo } from '@/components/ui/VaraLogo'
import { ButtonLink } from '@/components/ui/Button'
import { Section } from '@/components/ui/Section'
import { PageFaq } from '@/components/home/PageFaq'
import { ExampleVoices } from '@/components/home/ExampleVoices'
import { CompareSection, NegotiateSection, VisitSection, JourneySection, AiSection, ProductsSection } from '@/components/home/HomeSections'

export const metadata: Metadata = pageMetadata({
  path: '/vara-por-dentro',
  title: 'Qué hace VARA para comprar o vender sin inmobiliaria',
  absoluteTitle: true,
  description: 'Comparar precios, negociar, VARA Visit, el asistente con IA y el recorrido completo hasta la escritura, en Argentina y México. Sin comisión inmobiliaria.',
  ownImage: true,
})

/** Lo que antes estaba en la portada y la hacía larga: la portada queda corta y esto queda a un clic. */
export default function VaraPorDentroPage() {
  return (
    <main id="main-content" tabIndex={-1} className="home-warm min-h-screen bg-surface text-ink">
      <JsonLd data={breadcrumbJsonLd([{ name: 'Todo lo que hace VARA', path: '/vara-por-dentro' }])} />
      <header className="sticky top-0 z-50 border-b border-line/70 bg-surface/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <VaraLogo size={26} />
          <ButtonLink href="/login" variant="secondary">Entrar</ButtonLink>
        </div>
      </header>

      <Section width="narrow" space="md">
        <h1 className="font-display text-center text-3xl font-extrabold text-brand-900 text-balance md:text-5xl">Todo lo que hace VARA</h1>
        <p className="mt-4 text-center text-lg text-ink-soft">Cada herramienta para comprar o vender sin inmobiliaria, con su detalle. Si preferís empezar por lo simple, pegá el link de un aviso.</p>
        <div className="mt-6 flex justify-center">
          <ButtonLink href="/#comprar" size="lg" variant="sun">Pegar el link de un aviso</ButtonLink>
        </div>
      </Section>

      <CompareSection />
      <NegotiateSection />
      <VisitSection />
      <JourneySection />
      <AiSection />
      <ProductsSection />
      <ExampleVoices />

      <Section width="narrow" space="md">
        <PageFaq className="" questions={['¿Qué es VARA?', '¿Cuánto cuesta?', '¿VARA reemplaza al escribano o al abogado?', '¿En qué países funciona?']} />
      </Section>

      <Section width="narrow" space="md">
        <div className="text-center">
          <ButtonLink href="/" variant="secondary" size="lg">Volver al inicio</ButtonLink>
        </div>
      </Section>
    </main>
  )
}
