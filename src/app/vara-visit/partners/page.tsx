import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ArrowRight, BadgeCheck, ChevronDown, ClipboardCheck, GraduationCap, KeyRound, MapPin,
  FileText, ShieldCheck, Sparkles, UserRoundCheck, Users, Clock, TrendingUp, Check, X, Wallet, Inbox,
} from 'lucide-react'
import { VaraVisitLogo } from '@/components/ui/VaraVisitLogo'
import { EarningsSimulator } from '@/components/partner/EarningsSimulator'
import { CoverageDemand } from '@/components/partner/CoverageDemand'
import { Reveal } from '@/components/ui/Reveal'
import {
  ONBOARDING_STEPS, ONBOARDING_STEP_LABELS, TIER_CRITERIA, TIER_PRICE_PREMIUM, PAYMENT_NOTE_PARTNER,
  CANCELLATION_POLICY, VARA_COMMISSION_RATE, VISIT_MARKETS, PRICES_PENDING_CONFIRMATION,
  SERVICE_LABELS, bandFor, bandsFor, payoutSplit,
  type PartnerOnboardingStep, type PartnerTier,
} from '@/types/varaVisit'
import { formatVisitPrice, formatBandRange } from '@/lib/varaVisit/pricing'

const META_TITLE = 'Sé Visit Partner en CABA y GBA · Ingresos por visitas verificadas · VARA'
const META_DESCRIPTION =
  'Hacé visitas a propiedades como servicio: elegís tus horarios y tu tarifa, el cliente le paga a VARA y VARA te transfiere tu parte menos un 5%. Sin exclusividad y sin vender.'

export const metadata: Metadata = {
  title: META_TITLE,
  description: META_DESCRIPTION,
  alternates: { canonical: '/vara-visit/partners' },
  openGraph: {
    type: 'website',
    url: '/vara-visit/partners',
    title: META_TITLE,
    description: META_DESCRIPTION,
    siteName: 'VARA',
    locale: 'es_AR',
  },
  twitter: { card: 'summary_large_image', title: META_TITLE, description: META_DESCRIPTION },
}

/**
 * Landing de captación de Visit Partners.
 *
 * Reglas de copy (Pancho + Codex, 2026-12-04):
 * - Ingresos variables, sin garantía de cantidad de visitas ni de monto. Nada de «ganá X por mes».
 * - Ningún porcentaje ni bono ligado a ventas: la visita es un servicio, no una comisión por venta.
 * - Sin testimonios inventados: todavía no hay red activa. Se dice tal cual.
 * - Modelo de cobro (Pancho, 12/12/2026): el cliente le paga a VARA, VARA retiene el 5% y transfiere el resto.
 *   La pasarela y el plazo de transferencia todavía no están implementados ni definidos: no se promete plazo.
 * - Solo se promete lo que el producto ya hace (identidad verificada, PIN, reporte, niveles calculados, perfil público).
 */

const STEP_TEXT: Record<PartnerOnboardingStep, string> = {
  PERSONAL_DATA: 'Quién sos y cómo te contactamos.',
  WORK_ZONE: 'Zonas y horarios en los que te queda cómodo trabajar.',
  IDENTITY: 'Verificamos tu identidad. No alcanza con subir documentos: la aprueba una persona de VARA.',
  REFERENCES: 'Dos referencias que podamos comprobar.',
  INTERVIEW: 'Una charla corta para conocernos.',
  TRAINING: 'Capacitación y examen: cómo se hace una visita bien hecha.',
  SUPERVISED_VISITS: 'Tus primeras visitas con acompañamiento, para arrancar con confianza.',
}

/** Los 7 pasos reales del alta, agrupados en 3 etapas para leerlos de un vistazo. */
const STAGES: { title: string; body: string; steps: PartnerOnboardingStep[] }[] = [
  { title: 'Postulación y verificación', body: 'Tus datos, tu zona, tu identidad (la aprueba una persona), dos referencias y una charla corta.',
    steps: ['PERSONAL_DATA', 'WORK_ZONE', 'IDENTITY', 'REFERENCES', 'INTERVIEW'] },
  { title: 'Capacitación', body: 'El protocolo de una visita bien hecha y un examen con intentos limitados.', steps: ['TRAINING'] },
  { title: 'Operación', body: 'Primeras visitas con acompañamiento. Después aceptás visitas por tu cuenta y entregás tu reporte.', steps: ['SUPERVISED_VISITS'] },
]

/** Qué pasa después de postularte. Sin plazos: todavía no hay tiempos medidos para prometer. */
const AFTER_APPLY = [
  'Te postulás en unos minutos.',
  'VARA revisa cada solicitud, una por una.',
  'Si tu zona está abierta, seguís con verificación y capacitación. Si no, te avisamos cuando abra.',
  'Hacés tus primeras visitas acompañado y quedás listo para operar.',
]

const DO = [
  'Mostrás la propiedad o acompañás al cliente en su visita.',
  'Seguís el checklist de VARA.',
  'Entregás un reporte con hechos: lo que viste, no lo que opinás.',
  'Cuidás la casa y a las personas: la visita empieza y termina con registro.',
]
const DONT = [
  'No negociás precios ni condiciones.',
  'No recibís dinero, señas ni pagos por fuera de VARA.',
  'No representás a compradores ni a vendedores.',
  'No atendés por VARA propiedades de tu propia cartera.',
]

const COMMISSION_PCT = `${Math.round(VARA_COMMISSION_RATE * 100)}%`

const TRUST = [
  { icon: ShieldCheck, title: 'Identidad verificada', body: 'Cada partner pasa por una revisión de VARA antes de su primera visita. Eso te protege a vos y le da confianza al cliente.' },
  { icon: KeyRound, title: 'La visita empieza con PIN', body: 'El cliente te da un PIN de 4 números al llegar. Queda registrado quién entró y cuándo.' },
  { icon: FileText, title: 'Reporte con hechos', body: 'Entregás un reporte claro de lo observado. Tu trabajo queda documentado.' },
  { icon: GraduationCap, title: 'Capacitación y examen', body: 'Te formamos en el protocolo de visita. Un examen con intentos limitados valida lo aprendido.' },
]

const FAQ: { q: string; a: string }[] = [
  { q: '¿Me piden exclusividad?', a: 'No. Podés seguir trabajando donde estás. VARA Visit es un ingreso adicional por visitas que vos decidís aceptar.' },
  { q: '¿Puedo seguir en mi inmobiliaria?', a: 'Sí, pero revisá tu contrato con ella. Si exige avisar o autorizar actividades por fuera, avisá antes de postularte. Tampoco corresponde atender por VARA propiedades de tu propia cartera.' },
  { q: '¿Me garantizan visitas o un monto por mes?', a: 'No. Los ingresos son variables: dependen de la demanda en tu zona, tu disponibilidad, tu nivel y los resultados de tus visitas. El simulador es una cuenta de ejemplo, no una promesa.' },
  { q: '¿Quién define el precio?', a: 'Vos fijás tu tarifa dentro de las bandas que VARA define por zona. Los niveles más altos pueden cobrar un poco más, porque su trayectoria está comprobada.' },
  { q: '¿Cuándo y cómo cobro?', a: PAYMENT_NOTE_PARTNER },
  { q: '¿Puedo negociar, recibir señas o representar a alguien?', a: 'No. Mostrás o acompañás la visita y entregás tu reporte. No negociás precios, no recibís dinero por fuera de VARA y no representás a compradores ni a vendedores.' },
  { q: '¿Necesito matrícula?', a: 'La visita en sí es un servicio de acompañamiento, no de corretaje. Igual, las reglas cambian según la jurisdicción y estamos revisándolas con asesoramiento legal. Si tenés matrícula, contalo en tu perfil.' },
  { q: '¿Qué pasa si rechazo una visita?', a: 'Nada. Elegís qué visitas aceptar. Lo que sí cuenta para tu nivel es la puntualidad y la calidad de las que aceptás.' },
  { q: '¿Qué pasa si el cliente cancela?', a: `Si cancela con 24 horas o más de anticipación, no se cobra. ${CANCELLATION_POLICY.partnerText}` },
  { q: '¿Y si pasa algo durante la visita?', a: 'Si hay un riesgo para alguien, primero llamás al 911. Después marcás el incidente en la visita: queda en revisión y VARA mira el registro (PIN, horarios, checklist y reporte) antes de cerrarla. Un incidente grave afecta tu nivel.' },
  { q: '¿Puedo hacer visitas de propiedades de mi propia cartera?', a: 'No. Si la propiedad la comercializás vos o tu inmobiliaria, no la atendés por VARA: el cliente tiene que poder confiar en que su acompañante no tiene interés en la operación.' },
]

const TIER_ORDER: PartnerTier[] = ['VERIFIED', 'PRO', 'EXPERT', 'ELITE']

export default function PartnersLandingPage() {
  const tiers = TIER_ORDER.map(t => TIER_CRITERIA.find(c => c.tier === t)!)

  return (
    <div className="min-h-screen bg-cream text-ink">
      {/* ─────────── Hero oscuro: fuerza, crecimiento, futuro ─────────── */}
      <div className="relative isolate overflow-hidden bg-brand-950 text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -left-32 -top-40 h-[34rem] w-[34rem] rounded-full bg-brand-600/40 blur-3xl" />
          <div className="absolute -right-24 top-10 h-[30rem] w-[30rem] rounded-full bg-teal-400/25 blur-3xl" />
          <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-emerald-400/15 blur-3xl" />
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent,rgba(24,26,58,0.9))]" />
        </div>

        <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5">
          <VaraVisitLogo size={34} tone="light" href="/vara-visit" />
          <nav aria-label="Principal" className="hidden items-center gap-7 text-sm font-medium text-slate-200 md:flex">
            <a href="#como-funciona" className="transition-colors hover:text-white">Cómo funciona</a>
            <a href="#niveles" className="transition-colors hover:text-white">Niveles</a>
            <a href="#cobro" className="transition-colors hover:text-white">Cómo se cobra</a>
            <a href="#simulador" className="transition-colors hover:text-white">Simulador</a>
            <a href="#preguntas" className="transition-colors hover:text-white">Preguntas</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/partner/entrar" className="rounded-full px-4 py-2 text-sm font-semibold text-slate-100 ring-1 ring-white/25 transition hover:bg-white/10">Entrar</Link>
          </div>
        </header>

        <section id="main-content" tabIndex={-1} className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-10 md:pb-28 md:pt-16 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-200 ring-1 ring-white/15">
              <Sparkles size={13} aria-hidden="true" /> Primera red de Visit Partners · CABA y Gran Buenos Aires
            </p>
            <h1 className="font-display mt-6 text-4xl font-black leading-[1.04] tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Convertí tus visitas en un{' '}
              <span className="bg-gradient-to-r from-emerald-300 via-teal-200 to-amber-200 bg-clip-text text-transparent">servicio profesional</span>.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-300 text-balance">
              Visitas a propiedades como servicio: en tus horarios, con tu tarifa y sin tener que vender.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link
                href="/vara-visit/postular"
                className="group inline-flex min-h-12 items-center gap-2 rounded-full bg-amber-300 px-7 text-base font-bold text-brand-950 shadow-[0_10px_40px_-10px_rgba(252,211,77,0.7)] transition hover:-translate-y-0.5 hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
              >
                Quiero ser Visit Partner
                <ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
              <a href="#como-funciona" className="inline-flex min-h-12 items-center rounded-full px-6 text-base font-semibold text-white ring-1 ring-white/30 transition hover:bg-white/10">
                Ver cómo funciona
              </a>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-300" aria-label="Condiciones">
              {['Ingresos variables', 'Sin garantía de cantidad de visitas', 'Sin exclusividad'].map(t => (
                <li key={t} className="inline-flex items-center gap-2"><BadgeCheck size={15} className="text-emerald-300" aria-hidden="true" />{t}</li>
              ))}
            </ul>
          </div>

          {/* Escalera de crecimiento: los niveles se ganan con trayectoria. */}
          <div aria-hidden="true" className="relative mx-auto w-full max-w-md">
            <div className="rounded-3xl bg-white/[0.07] p-6 ring-1 ring-white/15 backdrop-blur">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                <span className="inline-flex items-center gap-1.5"><TrendingUp size={14} className="text-emerald-300" /> Tu camino</span>
                <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-emerald-200">se calcula con tus visitas</span>
              </div>
              <div className="mt-6 flex h-44 items-end gap-3">
                {[34, 56, 80, 108, 140].map((h, i) => (
                  <div key={i} className="flex flex-1 flex-col items-center justify-end gap-2">
                    <div
                      className="w-full rounded-t-xl bg-gradient-to-t from-brand-600 via-teal-400 to-emerald-300 shadow-[0_0_30px_-6px_rgba(52,211,153,0.6)]"
                      style={{ height: h }}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-2 grid grid-cols-5 gap-2 text-center text-[9px] sm:gap-3 sm:text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                {['Inicio', 'Verified', 'Pro', 'Expert', 'Elite'].map(l => <span key={l} className="truncate">{l}</span>)}
              </div>
            </div>
            <div className="absolute -bottom-5 -left-3 hidden rounded-2xl bg-white px-4 py-3 text-brand-950 shadow-2xl sm:block">
              <p className="text-xs font-semibold text-slate-500">Tu reputación</p>
              <p className="text-sm font-extrabold">Es tuya y se construye visita a visita</p>
            </div>
          </div>
        </section>
      </div>

      {/* ─────────── El problema ─────────── */}
      <section className="mx-auto max-w-4xl px-5 py-16 text-center md:py-24">
        <Reveal>
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-brand-900 text-balance md:text-5xl">
            Muchas visitas. Mucho tiempo. Pocos cierres.
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-ink-soft text-balance">
            Si ya conocés propiedades y barrios, podés ofrecer una visita profesional como servicio, sin depender de que la operación termine en una venta.
          </p>
        </Reveal>
        <Reveal delay={120}>
          <div className="mt-10 grid gap-4 text-left sm:grid-cols-3">
            {[
              { icon: Clock, t: 'Tus horarios', d: 'Aceptás las visitas que te quedan bien. Podés pausar cuando quieras.' },
              { icon: MapPin, t: 'Tu zona', d: 'Elegís dónde trabajar. Tu conocimiento local es lo que el cliente busca.' },
              { icon: UserRoundCheck, t: 'Tu marca', d: 'Tenés un perfil público con tu nombre, tus reseñas y tu nivel.' },
            ].map(({ icon: Icon, t, d }) => (
              <div key={t} className="rounded-3xl border border-cream-line bg-cream-card p-6 shadow-card">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-700"><Icon size={20} aria-hidden="true" /></span>
                <h3 className="mt-4 text-lg font-extrabold text-brand-900">{t}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{d}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* ─────────── Cómo funciona ─────────── */}
      <section id="como-funciona" className="scroll-mt-6 bg-white py-16 md:py-24">
        <div className="mx-auto max-w-5xl px-5">
          <div className="text-center">
            <p className="text-sm font-bold text-teal-700">Cómo funciona</p>
            <h2 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-brand-900 text-balance md:text-4xl">
              Siete pasos y ninguno se saltea
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-ink-soft">
              Cuidamos a quien entra a una casa ajena. Por eso el alta es seria: esa seriedad es la que hace que los clientes confíen en vos.
            </p>
          </div>
          <ol className="mt-12 grid gap-4 md:grid-cols-3">
            {STAGES.map((stage, i) => (
              <li key={stage.title} className="flex flex-col rounded-3xl border border-line bg-cream p-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-900 text-sm font-extrabold text-white">{i + 1}</span>
                <h3 className="mt-4 text-lg font-extrabold text-brand-900">{stage.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-soft">{stage.body}</p>
                <p className="mt-3 text-xs font-semibold text-teal-700">
                  {stage.steps.map(st => ONBOARDING_STEP_LABELS[st]).join(' · ')}
                </p>
              </li>
            ))}
          </ol>

          <details className="group mt-4 rounded-3xl border border-line bg-white">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5 text-sm font-bold text-brand-900">
              Ver los 7 pasos en detalle
              <ChevronDown size={18} className="flex-shrink-0 text-slate-400 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <ol className="grid gap-3 px-5 pb-5 md:grid-cols-2">
              {ONBOARDING_STEPS.map((step, i) => (
                <li key={step} className="flex gap-3 rounded-2xl bg-cream p-4">
                  <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl bg-brand-900 text-xs font-extrabold text-white">{i + 1}</span>
                  <div>
                    <h4 className="text-sm font-bold text-brand-900">{ONBOARDING_STEP_LABELS[step]}</h4>
                    <p className="mt-0.5 text-sm leading-relaxed text-ink-soft">{STEP_TEXT[step]}</p>
                  </div>
                </li>
              ))}
            </ol>
          </details>

          <div className="mt-8 rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-600 p-6 text-white">
            <h3 className="flex items-center gap-2 font-bold"><ClipboardCheck size={18} aria-hidden="true" /> Qué pasa después de postularte</h3>
            <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {AFTER_APPLY.map((t, i) => (
                <li key={t} className="rounded-2xl bg-white/15 p-4 text-sm leading-relaxed">
                  <span className="block text-xs font-bold text-emerald-100">Paso {i + 1}</span>
                  {t}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ─────────── Niveles ─────────── */}
      <section id="niveles" className="mx-auto max-w-6xl scroll-mt-6 px-5 py-16 md:py-24">
        <div className="text-center">
          <p className="text-sm font-bold text-teal-700">Crecimiento</p>
          <h2 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-brand-900 text-balance md:text-4xl">
            Cuanta más trayectoria, más podés cobrar por tu visita
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-ink-soft">
            Los niveles no se compran ni se editan: se calculan con tus visitas completadas, tus calificaciones, tu puntualidad y la ausencia de incidentes.
          </p>
        </div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {tiers.map((c, i) => {
            const premium = Math.round((TIER_PRICE_PREMIUM[c.tier] - 1) * 100)
            return (
              <div
                key={c.tier}
                className={`relative flex flex-col rounded-3xl border border-cream-line bg-cream-card p-6 shadow-card ${['lg:mt-[42px]', 'lg:mt-7', 'lg:mt-3.5', 'lg:mt-0'][i]}`}
              >
                <span className="inline-flex w-fit items-center rounded-full bg-brand-900 px-3 py-1 text-xs font-bold text-white">{c.label}</span>
                <p className="mt-4 text-sm font-semibold text-brand-900">
                  {premium > 0 ? `Hasta +${premium}% sobre la banda de tarifa` : 'Tarifa dentro de la banda base'}
                </p>
                <ul className="mt-3 space-y-1.5 text-sm text-ink-soft">
                  {c.requirements.map(r => (
                    <li key={r} className="flex gap-2"><BadgeCheck size={14} className="mt-0.5 flex-shrink-0 text-emerald-600" aria-hidden="true" />{r}</li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
        <p className="mx-auto mt-6 max-w-2xl text-center text-xs text-ink-soft">
          El plus por nivel es por tu trayectoria como Visit Partner. Nunca depende del precio de la propiedad ni de que la operación se cierre.
        </p>
      </section>

      {/* ─────────── Así se cobra ─────────── */}
      <section id="cobro" className="scroll-mt-6 bg-white py-16 md:py-24">
        <div className="mx-auto max-w-5xl px-5">
          <div className="text-center">
            <p className="text-sm font-bold text-teal-700">Transparencia</p>
            <h2 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-brand-900 text-balance md:text-4xl">
              Así se cobra
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-ink-soft">{PAYMENT_NOTE_PARTNER}</p>
          </div>
          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              { icon: Wallet, t: 'El cliente le paga a VARA', d: 'Nunca te paga a vos ni en mano. Así no tenés que cobrar, perseguir pagos ni manejar efectivo.' },
              { icon: ShieldCheck, t: `VARA retiene el ${COMMISSION_PCT}`, d: 'Es la comisión de VARA por la visita. Nunca depende del precio de la propiedad ni de que se venda.' },
              { icon: TrendingUp, t: 'VARA te transfiere el resto', d: 'Ves cuánto recibís antes de aceptar cada visita.' },
            ].map(({ icon: Icon, t, d }) => (
              <li key={t} className="rounded-3xl border border-cream-line bg-cream-card p-6 shadow-card">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 text-teal-700"><Icon size={20} aria-hidden="true" /></span>
                <h3 className="mt-4 font-extrabold text-brand-900">{t}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{d}</p>
              </li>
            ))}
          </ol>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {VISIT_MARKETS.map(m => {
              const price = bandFor(60, m.currency).defaultPrice
              const split = payoutSplit(price)
              return (
                <div key={m.country} className="rounded-3xl border border-line bg-cream p-6">
                  <p className="text-sm font-bold text-brand-900">Ejemplo en {m.label}: visita de 60 minutos</p>
                  <dl className="mt-3 space-y-1.5 text-sm tabular-nums">
                    <div className="flex justify-between gap-3 text-ink-soft"><dt>El cliente paga</dt><dd>{formatVisitPrice(split.total, m.currency)}</dd></div>
                    <div className="flex justify-between gap-3 text-ink-soft"><dt>VARA retiene {COMMISSION_PCT}</dt><dd>− {formatVisitPrice(split.vara, m.currency)}</dd></div>
                    <div className="flex justify-between gap-3 border-t border-line pt-1.5 font-bold text-brand-900"><dt>Recibís</dt><dd>{formatVisitPrice(split.partner, m.currency)}</dd></div>
                  </dl>
                </div>
              )
            })}
          </div>
          <p className="mx-auto mt-4 max-w-3xl text-center text-xs leading-relaxed text-ink-soft">
            {CANCELLATION_POLICY.partnerText} Antes de impuestos y de tus gastos.
            {PRICES_PENDING_CONFIRMATION && ' Los montos en pesos son de referencia y todavía no son definitivos.'}
          </p>
        </div>
      </section>

      {/* ─────────── Simulador ─────────── */}
      <section id="simulador" className="relative isolate scroll-mt-6 overflow-hidden bg-brand-950 py-16 text-white md:py-24">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -right-20 top-0 h-96 w-96 rounded-full bg-teal-400/20 blur-3xl" />
          <div className="absolute -left-20 bottom-0 h-96 w-96 rounded-full bg-brand-600/30 blur-3xl" />
        </div>
        <div className="mx-auto max-w-5xl px-5">
          <div className="mb-10 text-center">
            <p className="text-sm font-bold text-emerald-300">Hacé la cuenta</p>
            <h2 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-balance md:text-4xl">¿Cuánto podría representar para vos?</h2>
          </div>
          <EarningsSimulator />
        </div>
      </section>

      {/* ─────────── De dónde salen las visitas ─────────── */}
      <section id="demanda" className="mx-auto max-w-6xl scroll-mt-6 px-5 py-16 md:py-24">
        <div className="text-center">
          <p className="text-sm font-bold text-teal-700">Demanda</p>
          <h2 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-brand-900 text-balance md:text-4xl">
            ¿Me van a llegar visitas? De dónde salen
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-ink-soft">
            No te prometemos un número. Sí te contamos de dónde vienen los pedidos y dónde faltan partners hoy.
          </p>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            { icon: Users, t: SERVICE_LABELS.ACCOMPANY_VISIT, d: 'Personas que usan VARA para comprar o alquilar y piden que alguien las acompañe a ver una propiedad, desde la ficha de la casa o desde el comparador.' },
            { icon: KeyRound, t: SERVICE_LABELS.SHOW_PROPERTY, d: 'Dueños que venden o alquilan con VARA y piden que un partner muestre su propiedad a los interesados.' },
            { icon: Inbox, t: 'Lista de espera por zona', d: 'Pedidos que quedaron esperando porque todavía no hay partners donde los necesitan.' },
          ].map(({ icon: Icon, t, d }) => (
            <div key={t} className="rounded-3xl border border-cream-line bg-cream-card p-6 shadow-card">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-700"><Icon size={20} aria-hidden="true" /></span>
              <h3 className="mt-4 font-extrabold text-brand-900">{t}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{d}</p>
            </div>
          ))}
        </div>
        <div className="mt-6"><CoverageDemand tone="light" /></div>

        <div className="mt-10 overflow-x-auto rounded-3xl border border-cream-line bg-cream-card p-6 shadow-card">
          <h3 className="font-extrabold text-brand-900">Bandas de tarifa base por país</h3>
          <p className="mt-1 text-sm text-ink-soft">Fijás tu tarifa dentro de la banda. Los niveles PRO, EXPERT y ELITE pueden cobrar hasta un 10%, 20% y 30% más.</p>
          <table className="mt-4 w-full min-w-[28rem] text-left text-sm tabular-nums">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-slate-500">
                <th scope="col" className="py-2 pr-3 font-semibold">País</th>
                {bandsFor(VISIT_MARKETS[0].currency).map(b => (
                  <th key={b.durationMinutes} scope="col" className="py-2 pr-3 font-semibold">{b.durationMinutes} min</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {VISIT_MARKETS.map(m => (
                <tr key={m.country} className="border-t border-cream-line">
                  <th scope="row" className="py-2.5 pr-3 font-bold text-brand-900">{m.label}</th>
                  {bandsFor(m.currency).map(b => (
                    <td key={b.durationMinutes} className="py-2.5 pr-3 text-ink">{formatBandRange(b.minPrice, b.maxPrice, m.currency)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {PRICES_PENDING_CONFIRMATION && <p className="mt-3 text-xs text-ink-soft">Montos de referencia, todavía no definitivos. Por ahora la banda es la misma en todo el país: no varía por barrio.</p>}
        </div>
      </section>

      {/* ─────────── Confianza e independencia ─────────── */}
      <section className="mx-auto max-w-6xl px-5 py-16 md:py-24">
        <div className="text-center">
          <p className="text-sm font-bold text-teal-700">Seguridad</p>
          <h2 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-brand-900 text-balance md:text-4xl">
            Un sistema pensado para que trabajes tranquilo
          </h2>
        </div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TRUST.map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-3xl border border-cream-line bg-cream-card p-6 shadow-card">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 text-teal-700"><Icon size={20} aria-hidden="true" /></span>
              <h3 className="mt-4 font-extrabold text-brand-900">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{body}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 rounded-3xl bg-brand-900 p-7 text-white md:p-9">
          <h3 className="text-xl font-extrabold">Tu rol es la visita, no la venta</h3>
          <div className="mt-5 grid gap-6 md:grid-cols-2">
            <div>
              <p className="text-sm font-bold text-emerald-300">Qué hacés</p>
              <ul className="mt-2 space-y-2 text-sm text-slate-100">
                {DO.map(t => <li key={t} className="flex gap-2"><Check size={16} className="mt-0.5 flex-shrink-0 text-emerald-300" aria-hidden="true" />{t}</li>)}
              </ul>
            </div>
            <div>
              <p className="text-sm font-bold text-amber-200">Qué no hacés</p>
              <ul className="mt-2 space-y-2 text-sm text-slate-100">
                {DONT.map(t => <li key={t} className="flex gap-2"><X size={16} className="mt-0.5 flex-shrink-0 text-amber-200" aria-hidden="true" />{t}</li>)}
              </ul>
            </div>
          </div>
          <p className="mt-5 text-sm leading-relaxed text-slate-300">
            Por eso podemos decirle al cliente que su acompañante no tiene interés en que compre.
          </p>
        </div>
      </section>

      {/* ─────────── Quiénes somos hoy ─────────── */}
      <section className="mx-auto max-w-3xl px-5 pb-10 text-center">
        <p className="rounded-3xl border border-dashed border-brand-300 bg-brand-50/60 px-6 py-6 text-brand-900">
          <span className="block text-base font-extrabold">Estamos formando la primera red de Visit Partners.</span>
          <span className="mt-1 block text-sm text-brand-800">Empezamos en CABA y Gran Buenos Aires. Postulate hoy: revisamos cada solicitud una por una y te avisamos cuando se abra tu zona.</span>
        </p>
      </section>

      {/* ─────────── Preguntas ─────────── */}
      <section id="preguntas" className="mx-auto max-w-3xl scroll-mt-6 px-5 py-14 md:py-20">
        <h2 className="font-display text-center text-3xl font-extrabold tracking-tight text-brand-900 md:text-4xl">Preguntas frecuentes</h2>
        <div className="mt-10 space-y-3">
          {FAQ.map(({ q, a }) => (
            <details key={q} className="group rounded-2xl border border-cream-line bg-cream-card open:shadow-card">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5 text-base font-bold text-brand-900">
                {q}
                <ChevronDown size={18} className="flex-shrink-0 text-slate-400 transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <p className="px-5 pb-5 text-sm leading-relaxed text-ink-soft">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ─────────── Cierre ─────────── */}
      <section className="relative isolate overflow-hidden bg-gradient-to-br from-brand-900 via-brand-800 to-teal-800 py-16 text-center text-white md:py-24">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_50%_0%,rgba(110,231,183,0.25),transparent_60%)]" />
        <div className="mx-auto max-w-3xl px-5">
          <h2 className="font-display text-3xl font-black tracking-tight text-balance md:text-5xl">Empezá a construir tu reputación.</h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-slate-200 text-balance">Ofrecé visitas profesionales y seguí siendo independiente.</p>
          <Link
            href="/vara-visit/postular"
            className="group mt-9 inline-flex min-h-12 items-center gap-2 rounded-full bg-amber-300 px-8 text-base font-bold text-brand-950 shadow-[0_10px_40px_-10px_rgba(252,211,77,0.7)] transition hover:-translate-y-0.5 hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
          >
            Quiero ser Visit Partner
            <ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
          <p className="mt-6 text-xs text-slate-300">¿Ya tenés cuenta? <Link href="/partner/entrar" className="font-semibold text-white underline underline-offset-4">Entrá a tu portal</Link></p>
        </div>
      </section>

      {/* CTA fijo en mobile: el botón de postularse siempre a mano. */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-brand-950/95 px-4 py-3 backdrop-blur md:hidden">
        <Link href="/vara-visit/postular"
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-amber-300 text-base font-bold text-brand-950">
          Quiero ser Visit Partner <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </div>

      <footer className="bg-brand-950 px-5 pb-28 pt-8 text-center text-xs leading-relaxed text-slate-400 md:pb-8">
        Ingresos variables, sin garantía de cantidad de visitas ni de monto. Las cifras del simulador son ejemplos. VARA no ofrece garantía de resultados.
      </footer>
    </div>
  )
}
