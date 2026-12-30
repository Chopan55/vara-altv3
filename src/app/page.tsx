import { Suspense } from 'react'
import type { Metadata } from 'next'
import { COUNTRY_ALTERNATES, pageMetadata } from '@/lib/seo'
import { Check } from 'lucide-react'
import { Glyph } from '@/components/ui/Glyph'
import Link from 'next/link'
import { VaraLogo } from '@/components/ui/VaraLogo'
import { NightGlow } from '@/components/ui/NightGlow'
import { PublicHeader } from '@/components/layout/PublicHeader'
import { Section } from '@/components/ui/Section'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { ButtonLink } from '@/components/ui/Button'
import { ContactForm } from '@/components/home/ContactForm'
import { FaqAssistant } from '@/components/home/FaqAssistant'
import { HeroAnalyze } from '@/components/home/HeroAnalyze'
import { FaroAvatar } from '@/components/ai/FaroAvatar'
import { HeroScene } from '@/components/home/HeroScene'
import { HeroVideo } from '@/components/home/HeroVideo'
import { HomeTour } from '@/components/home/HomeTour'
import { HomeSteps } from '@/components/home/HomeSteps'
import { FaqList } from '@/components/home/FaqList'
import { FAQS, KEY_QUESTIONS } from '@/lib/faq/faq'
import { StickyCta } from '@/components/home/StickyCta'
import { RealCases } from '@/components/home/RealCases'
import { LlavecitaBanner } from '@/components/home/LlavecitaBanner'
import { HomeNeeds } from '@/components/home/HomeNeeds'
import { HomeMoments } from '@/components/home/HomeMoments'
import { ParadigmSection, BenefitsSection, AnalyzeSection, OperationSection, TrustSection } from '@/components/home/HomeSections'

export const metadata: Metadata = pageMetadata({
  path: '/',
  title: 'VARA: comprá o vendé tu propiedad en Argentina y México',
  absoluteTitle: true,
  description: 'Analizá un aviso gratis, conocé el costo total de comprar, entendé documentos y riesgos, y avanzá a tu ritmo con tu escribano o notario.',
  ownImage: true,
  languages: { ...COUNTRY_ALTERNATES },
})

/**
 * Home pública. Primero la promesa, después los resultados, después el producto real.
 * El estilo vive en los tokens de globals.css y en components/ui (no hay estilos propios de página).
 */
const FEATURE_GROUPS: { title: string; items: { t: string; beta?: boolean }[] }[] = [
  { title: 'Comprendé', items: [{ t: 'Cada paso de la operación, hasta la escritura' }, { t: 'Qué preguntarle al escribano o notario y al agrimensor' }, { t: 'Lectura de tus documentos con IA', beta: true }] },
  { title: 'Compará', items: [{ t: 'Costo total con gastos y sus fuentes' }, { t: 'Precio frente a avisos parecidos' }, { t: 'Dinero necesario para el cierre, en dólares y pesos' }] },
  { title: 'Negociá y publicá', items: [{ t: 'Ayuda para negociar directo con la otra parte', beta: true }, { t: 'Tu propio aviso: lo creás y elegís dónde publicarlo' }, { t: 'Asistente con IA que responde tus dudas', beta: true }] },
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
      <PublicHeader nav={[
        { href: '/#comprar', label: 'Comprar' },
        { href: '/#vender', label: 'Vender' },
        { href: '/#como-funciona', label: 'Cómo funciona' },
        { href: '/planes', label: 'Planes' },
      ]} />

      {/* 1 · Hero noche: la promesa y la acción a la izquierda; Faro ilumina el barrio a la derecha (debajo, en celular). */}
      <div className="on-night relative isolate overflow-hidden bg-brand-950 text-white">
        <NightGlow />
        <div className="mx-auto grid max-w-6xl items-center gap-4 px-5 pb-12 pt-4 md:pt-14 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12 lg:pb-20">
          <div className="min-w-0">
            {/* En celular la escena queda más abajo: Faro saluda desde arriba para estar en la primera pantalla. */}
            <div className="flex h-16 items-center justify-between lg:hidden"><Eyebrow tone="light">Argentina · México</Eyebrow><FaroAvatar state="greeting" size={76} /></div>
            <div className="hidden lg:block"><Eyebrow tone="light">Argentina · México</Eyebrow></div>
            <h1 className="font-display mt-3 text-4xl font-black leading-[1.04] tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Comprá o vendé tu propiedad <span className="text-highlight">con claridad y control</span>.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-300">
              Pegá un aviso y mirá el costo total, cómo está el precio y qué pedir antes de avanzar con tu escribano o notario.
            </p>
            {/* La acción primero: pegar el link de un aviso y ver cuánto vale. */}
            <HeroAnalyze><HeroVideo /></HeroAnalyze>
          </div>
          <HeroScene />
        </div>
      </div>

      {/* 2 · El producto en movimiento y lo que sigue hasta la escritura. */}
      <HomeTour />
      <HomeSteps />

      <Section space="md" width="wide">
        {/* Lo que la persona necesita y qué aporta VARA, sin comparar con nadie. */}
        <HomeNeeds />
        {/* Una vista clara de lo que VARA ayuda a entender, sin capturas ni cifras de muestra. */}
        <div className="mx-auto mt-12 max-w-6xl rounded-[2rem] border border-line bg-surface p-6 sm:p-9 md:mt-16">
          <p className="text-xs font-bold uppercase tracking-widest text-ink-soft">Antes de decidir</p>
          <h2 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-brand-900 md:text-4xl">Una propiedad. Cuatro preguntas clave.</h2>
          <p className="mt-3 max-w-2xl text-ink-soft">Entendé qué estás comprando, cuánto necesitás y qué conviene revisar antes de avanzar.</p>
          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            {[
              { n: '01', title: '¿El precio tiene sentido?', description: 'Compará el aviso con propiedades similares.' },
              { n: '02', title: '¿Cuánto necesito en total?', description: 'Estimá el precio y los gastos de la operación.' },
              { n: '03', title: '¿Qué debería revisar?', description: 'Identificá dudas, riesgos y preguntas para la visita.' },
              { n: '04', title: '¿Qué documentación falta?', description: 'Prepará los próximos pasos con tu escribano o notario.' },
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
            <ButtonLink href="/casos/palermo" variant="secondary">Explorá un ejemplo</ButtonLink>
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
        <h2 className="font-display text-center text-3xl font-extrabold text-brand-900 text-balance md:text-4xl">¿Todavía tenés dudas?</h2>
        <p className="mb-8 mt-3 text-center text-ink-soft">Preguntale a VARA. Si no sabe la respuesta, te lo dice.</p>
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
        <p className="mb-10 mt-4 text-center text-lg text-slate-300">Entrá con tu cuenta y seguí con tu compra o tu venta.</p>
        <div className="flex justify-center">
          <ButtonLink href="/login" size="lg" variant="sun">Entrar a VARA</ButtonLink>
        </div>
      </Section>

      {/* Hablar con una persona. */}
      <Section id="contacto" width="narrow" space="md">
        <h2 className="font-display text-center text-3xl font-extrabold text-brand-900 text-balance md:text-4xl">Hablá con una persona</h2>
        <p className="mb-8 mt-3 text-center text-ink-soft">Contanos qué querés hacer y te responderemos por correo electrónico.</p>
        {/* El formulario lee ?tema= de la URL: necesita su límite de Suspense para el prerender. */}
        <Suspense fallback={null}><ContactForm /></Suspense>
      </Section>

      <StickyCta />
      <footer className="relative -mt-8 rounded-t-[2rem] bg-night px-5 py-10 text-slate-300 md:-mt-12 md:rounded-t-[3.5rem] md:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 md:flex-row">
          <VaraLogo size={22} tone="light" />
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
