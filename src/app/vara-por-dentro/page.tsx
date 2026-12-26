import { breadcrumbJsonLd, pageMetadata } from '@/lib/seo'
import { JsonLd } from '@/components/seo/JsonLd'
import type { Metadata } from 'next'
import { PublicHeader } from '@/components/layout/PublicHeader'
import { PageHero } from '@/components/ui/PageHero'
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
      <PublicHeader />
      <PageHero width="max-w-6xl" title="Todo lo que hace VARA" lead="Cada herramienta para comprar o vender sin inmobiliaria, con su detalle. Si preferís empezar por lo simple, pegá el link de un aviso.">
        <ButtonLink href="/#comprar" variant="sun" size="lg">Pegar el link de un aviso</ButtonLink>
      </PageHero>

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
