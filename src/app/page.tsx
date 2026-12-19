import { Suspense } from 'react'
import type { Metadata } from 'next'
import { COUNTRY_ALTERNATES, pageMetadata } from '@/lib/seo'
import { Check } from 'lucide-react'
import { Glyph } from '@/components/ui/Glyph'
import Link from 'next/link'
import Image from 'next/image'
import { LoopVideo } from '@/components/ui/LoopVideo'
import { VaraLogo } from '@/components/ui/VaraLogo'
import { Section } from '@/components/ui/Section'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { ButtonLink } from '@/components/ui/Button'
import { ContactForm } from '@/components/home/ContactForm'
import { FaqAssistant } from '@/components/home/FaqAssistant'
import { HeroAnalyze } from '@/components/home/HeroAnalyze'
import { FaqList } from '@/components/home/FaqList'
import { FAQS, KEY_QUESTIONS } from '@/lib/faq/faq'
import { StickyCta } from '@/components/home/StickyCta'
import { RealCases } from '@/components/home/RealCases'
import { LlavecitaBanner } from '@/components/home/LlavecitaBanner'
import { PastelCard } from '@/components/ui/PastelCard'
import { HomeMoments } from '@/components/home/HomeMoments'
import { ParadigmSection, BenefitsSection, AnalyzeSection, OperationSection, TrustSection } from '@/components/home/HomeSections'

export const metadata: Metadata = pageMetadata({
  path: '/',
  title: 'VARA: compra o vende sin inmobiliaria en Argentina y México',
  absoluteTitle: true,
  description: 'Analizá un aviso gratis, conocé el costo total de comprar, entendé documentos y riesgos, y avanzá con tu escribano. Sin comisión inmobiliaria.',
  ownImage: true,
  languages: { ...COUNTRY_ALTERNATES },
})

/**
 * Home pública. Primero la promesa, después los resultados, después el producto real.
 * El estilo vive en los tokens de globals.css y en components/ui (no hay estilos propios de página).
 */
const FEATURE_GROUPS: { title: string; items: { t: string; beta?: boolean }[] }[] = [
  { title: 'Comprende', items: [{ t: 'Cada paso de la operación, hasta la escritura' }, { t: 'Qué preguntarle al escribano o notario y al agrimensor' }, { t: 'Lectura de tus documentos con IA', beta: true }] },
  { title: 'Compara', items: [{ t: 'Costo total con gastos y sus fuentes' }, { t: 'Precio frente a avisos parecidos' }, { t: 'Dinero necesario para el cierre, en dólares y pesos' }] },
  { title: 'Negocia y publica', items: [{ t: 'Ayuda para negociar directo con la otra parte', beta: true }, { t: 'Tu propio aviso: lo creas y eliges dónde publicarlo' }, { t: 'Asistente con IA que responde tus dudas', beta: true }] },
  { title: 'Acompañamiento', items: [{ t: 'VARA Visit: alguien con experiencia te acompaña a visitar' }, { t: 'Tu escribano o notario, o uno que te recomendemos' }] },
]

function HeroFeatures() {
  return (
    <div className="mx-auto mt-8 max-w-3xl text-left">
      <div className="grid gap-4 sm:grid-cols-2">
        {FEATURE_GROUPS.map(g => (
          <div key={g.title} className="rounded-xl border border-line bg-surface p-4">
            <h2 className="text-sm font-bold text-brand-900">{g.title}</h2>
            <ul className="mt-2 space-y-1 text-sm text-ink-soft">
              {g.items.map(i => (
                <li key={i.t} className="flex items-start gap-1.5">
                  <Glyph icon={Check} tone="brand" size={14} className="mt-0.5" />
                  <span>{i.t}{i.beta && <span className="ml-1.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-amber-800">Beta · por invitación</span>}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function LandingPage() {
  return (
    <main id="main-content" tabIndex={-1} className="home-warm min-h-screen bg-surface text-ink">
      {/* Navegación: agrupada por familia, un solo CTA. */}
      <header className="sticky top-0 z-50 border-b border-line/70 bg-surface/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:px-8">
          <VaraLogo size={26} />
          <nav aria-label="Principal" className="hidden items-center gap-8 text-sm font-medium text-ink-soft md:flex">
            <Link href="/#comprar" className="transition-colors hover:text-ink">Comprar</Link>
            <Link href="/#vender" className="transition-colors hover:text-ink">Vender</Link>
            <Link href="/#como-funciona" className="transition-colors hover:text-ink">Cómo funciona</Link>
            <Link href="/planes" className="transition-colors hover:text-ink">Planes</Link>
          </nav>
          <div className="flex items-center gap-2">
            <ButtonLink href="/login" variant="secondary">Entrar</ButtonLink>
          </div>
        </div>
      </header>

      {/* 1 · Hero: la promesa y el producto real. */}
      <Section space="md" width="wide" className="pt-4 md:pt-8">
        <div className="relative isolate mx-auto max-w-6xl overflow-hidden rounded-[2rem] border border-brand-800/40 bg-brand-800 px-5 pb-10 pt-10 text-center shadow-[var(--shadow-product)] sm:px-10 md:pb-14 md:pt-14">
          {/* Fondo: un living real con luz de tarde, muy suave para que el texto se lea siempre. */}
          <Image src="/marketing/video/hero-living.webp" alt="" fill preload sizes="(min-width: 1152px) 1152px, 100vw" className="-z-20 object-cover" />
          <LoopVideo src="/marketing/video/hero-living.mp4" className="absolute inset-0 -z-20 h-full w-full object-cover" />
          {/* Velo cobalto sobre el video: mantiene el video de fondo (decisión de Pancho) y da potencia y contraste al texto blanco. */}
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(160deg,rgba(18,55,255,0.90)_0%,rgba(14,40,200,0.88)_55%,rgba(10,28,143,0.94)_100%)]" />
          <Eyebrow tone="light">Argentina · México</Eyebrow>
          <h1 className="font-display mt-6 text-4xl font-black leading-[1.05] tracking-tight text-white text-balance sm:text-5xl lg:text-6xl">
            Compra o vende tu propiedad sin inmobiliaria, <span className="text-brand-200">con claridad y control</span>.
          </h1>
          <p className="mx-auto mt-6 max-w-3xl text-lg leading-relaxed text-white/85 text-balance md:text-xl">
            VARA analiza el aviso, te muestra el costo total de comprar (con gastos de escrituración e impuestos) y te dice qué documentos pedir antes de avanzar con tu escribano o notario. En Argentina y México.
          </p>
          {/* La acción primero: pegar el link de un aviso y ver cuánto vale. */}
          <div className="mx-auto max-w-3xl">
            <HeroAnalyze />
          </div>
        </div>

        {/* La forma de siempre vs. con VARA: se entiende en un segundo (sin cifras inventadas). */}
        <div className="mx-auto mt-8 grid max-w-4xl gap-4 md:grid-cols-2" aria-label="La forma de siempre y la forma VARA">
          <PastelCard tone="rose" className="text-left">
            <p className="text-xs font-bold uppercase tracking-wide text-ink-soft">La forma de siempre</p>
            <ul className="mt-3 space-y-2 text-sm text-ink">
              <li>Muchas veces pagas una comisión por intermediar.</li>
              <li>Te llegan papeles y a veces nadie te los explica.</li>
              <li>Visitas sin saber bien qué mirar.</li>
              <li>Puede que firmes con dudas y prisa.</li>
            </ul>
          </PastelCard>
          <PastelCard tone="mint" className="text-left">
            <p className="text-xs font-bold uppercase tracking-wide text-brand-800">Con VARA</p>
            <ul className="mt-3 space-y-2 text-sm text-ink">
              <li>VARA no cobra comisión inmobiliaria; si contratas un intermediario, sus honorarios pueden corresponder.</li>
              <li>Cada documento explicado con claridad, con preguntas para tu escribano o notario.</li>
              <li>Una lista de aspectos que debes revisar y, si lo deseas, VARA Visit: acompañamiento en la visita (servicio pago, según la zona).</li>
              <li>Tú decides el ritmo; la revisión legal corresponde a tu escribano o notario.</li>
            </ul>
          </PastelCard>
        </div>
        {/* Una vista clara de lo que VARA ayuda a entender, sin capturas ni cifras de muestra. */}
        <div className="mx-auto mt-12 max-w-4xl rounded-[2rem] border border-line bg-surface p-6 sm:p-9 md:mt-16">
          <p className="text-xs font-bold uppercase tracking-widest text-ink-soft">Antes de decidir</p>
          <h2 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-brand-900 md:text-4xl">Una propiedad. Cuatro preguntas clave.</h2>
          <p className="mt-3 max-w-2xl text-ink-soft">Comprende qué estás comprando, cuánto necesitas y qué conviene revisar antes de avanzar.</p>
          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            {[
              { n: '01', title: '¿El precio tiene sentido?', description: 'Compara el aviso con propiedades similares.' },
              { n: '02', title: '¿Cuánto necesito en total?', description: 'Estima el precio y los gastos de la operación.' },
              { n: '03', title: '¿Qué debería revisar?', description: 'Identifica dudas, riesgos y preguntas para la visita.' },
              { n: '04', title: '¿Qué documentación falta?', description: 'Prepara los próximos pasos con tu escribano o notario.' },
            ].map(item => (
              <div key={item.n} className="flex gap-4 rounded-2xl border border-line bg-cream-card p-5">
                <span aria-hidden="true" className="text-sm font-bold tabular-nums text-brand-800">{item.n}</span>
                <div>
                  <h3 className="font-bold text-brand-900">{item.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink-soft">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <ButtonLink href="/casos/palermo" variant="secondary">Explora un ejemplo</ButtonLink>
            <p className="text-xs text-ink-soft">Información orientativa, no reemplaza la revisión profesional.</p>
          </div>
        </div>
      </Section>

      <LlavecitaBanner />
      <Section width="wide" space="md"><HeroFeatures /></Section>
      <RealCases />
      <HomeMoments />

      {/* Portada corta: promesa, cómo funciona, comprar, vender, confianza y preguntas. El resto vive en /vara-por-dentro. */}
      <ParadigmSection />
      <BenefitsSection />
      <AnalyzeSection />
      <OperationSection />
      <TrustSection />

      <Section width="narrow" space="md">
        <div className="text-center">
          <ButtonLink href="/vara-por-dentro" variant="secondary" size="lg">Ver todo lo que hace VARA</ButtonLink>
          <p className="mt-3 text-sm text-ink-soft">Comparar, negociar, VARA Visit, el asistente con IA y los planes.</p>
        </div>
      </Section>

      {/* Preguntas: el asistente responde solo con textos escritos a mano. */}
      <Section id="preguntas" width="narrow" space="md">
        <h2 className="font-display text-center text-3xl font-extrabold text-brand-900 text-balance md:text-4xl">¿Todavía tienes dudas?</h2>
        <p className="mb-8 mt-3 text-center text-ink-soft">Pregúntale a VARA. Si no sabe la respuesta, te lo dice.</p>
        <FaqAssistant />
        {/* Solo las preguntas clave: todas están en /preguntas-frecuentes (la única con FAQPage). */}
        <FaqList items={FAQS.filter(f => KEY_QUESTIONS.includes(f.q))} />
        <p className="mt-4 text-center text-sm">
          <Link href="/preguntas-frecuentes" className="font-semibold text-brand-700 hover:underline">Ver todas las preguntas</Link>
        </p>
      </Section>

      {/* CTA final: el único acceso para clientes es entrar con su cuenta. */}
      <Section id="entrar" tone="brand" width="narrow">
        <h2 className="font-display text-center text-3xl font-extrabold text-white text-balance md:text-5xl">Tu operación, en un solo lugar.</h2>
        <p className="mb-10 mt-4 text-center text-lg text-brand-200">Entra con tu cuenta y continúa con tu compra o tu venta.</p>
        <div className="flex justify-center">
          <ButtonLink href="/login" size="lg" variant="secondary">Entrar a VARA</ButtonLink>
        </div>
      </Section>

      {/* Hablar con una persona. */}
      <Section id="contacto" width="narrow" space="md">
        <h2 className="font-display text-center text-3xl font-extrabold text-brand-900 text-balance md:text-4xl">Habla con una persona</h2>
        <p className="mb-8 mt-3 text-center text-ink-soft">Cuéntanos qué quieres hacer y te responderemos por correo electrónico.</p>
        {/* El formulario lee ?tema= de la URL: necesita su límite de Suspense para el prerender. */}
        <Suspense fallback={null}><ContactForm /></Suspense>
      </Section>

      <StickyCta />
      <footer className="relative -mt-8 rounded-t-[2rem] bg-night px-5 py-10 text-brand-200 md:-mt-12 md:rounded-t-[3.5rem] md:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 md:flex-row">
          <VaraLogo size={22} textColor="#ffffff" />
          <p className="text-xs text-brand-200">© 2026 VARA · Plataforma inmobiliaria</p>
          <nav aria-label="Pie" className="flex flex-wrap items-center justify-center gap-5 text-xs text-brand-200">
            <Link href="/como-usar" className="hover:text-white">Cómo usar VARA</Link>
            <Link href="/labs" className="hover:text-white">Labs</Link>
            <Link href="/partner/entrar" className="hover:text-white">Visit Partners</Link>
            <Link href="/admin" className="hover:text-white">Admin</Link>
          </nav>
        </div>
      </footer>
    </main>
  )
}
