import { Suspense } from 'react'
import type { Metadata } from 'next'
import { COUNTRY_ALTERNATES, pageMetadata } from '@/lib/seo'
import { Check, ClipboardCheck, Eye, FileText, KeyRound, Link2 } from 'lucide-react'
import { Glyph } from '@/components/ui/Glyph'
import Link from 'next/link'
import Image from 'next/image'
import { LoopVideo } from '@/components/ui/LoopVideo'
import { VaraLogo } from '@/components/ui/VaraLogo'
import { NightGlow } from '@/components/ui/NightGlow'
import { PublicHeader } from '@/components/layout/PublicHeader'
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

const HERO_STEPS = [
  { icon: Link2, title: 'Pegas el aviso', body: 'Ves el costo total y cómo está el precio frente a avisos parecidos.' },
  { icon: Eye, title: 'Preparas la visita', body: 'Llevas la lista de qué mirar. Si quieres, VARA Visit te acompaña.' },
  { icon: FileText, title: 'Revisas los papeles', body: 'Sabes qué pedir y qué preguntarle a tu escribano o notario.' },
  { icon: KeyRound, title: 'Ofertas y escrituras', body: 'Armas la oferta con argumentos y sabes cuánto dinero llevar al cierre.' },
]

/** Tarjeta del hero: qué hace VARA en cada paso de una compra. Sin cifras. */
function HeroJourney() {
  return (
    <div className="mx-auto w-full max-w-md rounded-[2rem] bg-white p-6 text-ink shadow-2xl sm:p-8">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <p className="text-sm font-semibold text-teal-700">Así te ayuda VARA</p>
          <h2 className="mt-1 text-xl font-extrabold">Una compra, de principio a fin</h2>
        </div>
        <span className="rounded-full bg-teal-50 p-3 text-teal-700"><ClipboardCheck size={22} aria-hidden="true" /></span>
      </div>
      <ol className="mt-5 space-y-5">
        {HERO_STEPS.map(({ icon: Icon, title, body }, i) => (
          <li key={title} className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-800"><Icon size={19} aria-hidden="true" /></span>
            <div><p className="text-sm font-bold">{i + 1}. {title}</p><p className="mt-1 text-sm leading-relaxed text-ink-soft">{body}</p></div>
          </li>
        ))}
      </ol>
      <p className="mt-6 border-t border-slate-200 pt-4 text-xs leading-relaxed text-ink-soft">También acompaña a quien vende. La revisión legal la hace tu escribano o notario.</p>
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

      {/* 1 · Hero noche: la promesa a la izquierda y el recorrido a la derecha (mismo armado que la landing de Visit Partner). */}
      <div className="on-night relative isolate overflow-hidden bg-brand-950 text-white">
        {/* Video de fondo (decisión de Pancho), muy tenue: el velo noche garantiza el contraste del texto. */}
        <Image src="/marketing/video/hero-living.webp" alt="" fill preload sizes="100vw" className="-z-20 object-cover" />
        <LoopVideo src="/marketing/video/hero-living.mp4" className="absolute inset-0 -z-20 h-full w-full object-cover" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-brand-950/88" />
        <NightGlow />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-10 md:pb-28 md:pt-16 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="min-w-0">
            <Eyebrow tone="light">Argentina · México</Eyebrow>
            <h1 className="font-display mt-6 text-4xl font-black leading-[1.04] tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Compra o vende tu propiedad sin inmobiliaria, <span className="text-highlight">con claridad y control</span>.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-300">
              VARA analiza el aviso, te muestra el costo total de comprar (con gastos de escrituración e impuestos) y te dice qué documentos pedir antes de avanzar con tu escribano o notario. En Argentina y México.
            </p>
            {/* La acción primero: pegar el link de un aviso y ver cuánto vale. */}
            <HeroAnalyze />
          </div>
          <HeroJourney />
        </div>
      </div>

      <Section space="md" width="wide">
        {/* La forma de siempre vs. con VARA: se entiende en un segundo (sin cifras inventadas). */}
        <div className="mx-auto grid max-w-6xl gap-4 md:grid-cols-2" aria-label="La forma de siempre y la forma VARA">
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
        <div className="mx-auto mt-12 max-w-6xl rounded-[2rem] border border-line bg-surface p-6 sm:p-9 md:mt-16">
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
        <p className="mb-10 mt-4 text-center text-lg text-slate-300">Entra con tu cuenta y continúa con tu compra o tu venta.</p>
        <div className="flex justify-center">
          <ButtonLink href="/login" size="lg" variant="sun">Entrar a VARA</ButtonLink>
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
