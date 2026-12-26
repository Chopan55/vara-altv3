'use client'
import { useState, useCallback, useEffect } from 'react'
import { useLoad } from '@/hooks/useLoad'
import Link from 'next/link'
import {
  MapPin, Clock, Loader2, Check, ArrowRight, ShieldCheck,
  AlertTriangle, Star, TrendingUp, FileText, Lock,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  SERVICE_LABELS, VISIT_STATUS_LABELS, ACTIVE_VISIT_STATUSES,
  ONBOARDING_STEPS, ONBOARDING_STEP_LABELS, VERIFICATION_STATUS_LABELS,
  PARTNER_STATUS_LABELS, PAYMENT_NOTE_PARTNER, CANCELLATION_POLICY, payoutSplit, tierLabel,
  type VisitBooking, type PartnerPublicProfile,
  type PartnerVerification, type PartnerTraining, type VerificationStatus,
} from '@/types/varaVisit'
import {
  getMyPartner, listPartnerBookings, acceptAssignment, rejectAssignment,
  getMyVerification, getMyTraining, getReport, setMyPartnerPaused, listMyReferences,
  listMyPartnerNotices, type PartnerNotice,
} from '@/lib/supabase/visits'
import { onboardingProgress } from '@/lib/varaVisit/onboardingProgress'
import { OnboardingProgressCard } from '@/components/partner/OnboardingProgressCard'
import { PartnerNotices } from '@/components/partner/PartnerNotices'
import { NextVisitCard, VisitRow, RequestActions, Agenda, TierProgressCard, WorkControls, EarningsGlance, EarningsPanel, RoleCard } from '@/components/partner/PortalSections'
import { CoverageDemand } from '@/components/partner/CoverageDemand'
import { nextVisit, earningsSummary } from '@/lib/varaVisit/partnerDashboard'
import { formatVisitPrice } from '@/lib/varaVisit/pricing'
import { TierBadge } from '@/components/visit/PartnerCard'

/**
 * Portal del Visit Partner.
 *
 * Una pantalla, cuatro preguntas: qué tengo hoy, qué me falta para poder
 * trabajar, cuánto me corresponde y cómo vengo. Español neutro (tú).
 *
 * Decisión central: si el partner NO está activo, lo primero y más grande de
 * la pantalla es qué le falta. Un portal que muestra "0 visitas" sin explicar
 * por qué no llegan es una pantalla que genera bronca.
 */

type Tab = 'hoy' | 'agenda' | 'ingresos' | 'perfil'

function BookingRow({ booking, children }: { booking: VisitBooking; children?: React.ReactNode }) {
  return (
    <div className="bg-white rounded-[var(--radius-panel)] border border-cream-line p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[10px] text-slate-400">{booking.visitCode}</p>
          <p className="font-semibold text-slate-900 text-sm mt-0.5">
            {SERVICE_LABELS[booking.serviceType]}
          </p>
          <p className="flex items-center gap-1 text-xs text-slate-500 mt-1">
            <MapPin size={10} aria-hidden="true" />{booking.locationLabel}
          </p>
          <p className="flex items-center gap-1 text-xs text-slate-500">
            <Clock size={10} aria-hidden="true" />
            {booking.requestedDate} · {booking.requestedTime} · {booking.durationMinutes} min
          </p>
        </div>
        <div className="text-right flex-shrink-0">
          <span className="inline-block rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
            {VISIT_STATUS_LABELS[booking.status]}
          </span>
          <p className="text-sm font-bold text-slate-900 mt-1.5">
            Recibes {formatVisitPrice(payoutSplit(booking.price).partner, booking.currency)}
          </p>
          <p className="text-[10px] text-slate-500">Cliente paga {formatVisitPrice(booking.price, booking.currency)}</p>
        </div>
      </div>
      {booking.instructions && (
        <p className="mt-2.5 text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2">
          {booking.instructions}
        </p>
      )}
      {children && <div className="mt-3">{children}</div>}
    </div>
  )
}

function Metric({
  icon: Icon, label, value, sub,
}: {
  icon: React.ElementType
  label: string
  value: string
  sub: string
}) {
  return (
    <div className="rounded-2xl bg-pastel-lilac p-3 text-ink">
      <Icon size={13} className="text-ink-soft mb-1" aria-hidden="true" />
      <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-soft">{label}</p>
      <p className="text-base font-bold text-slate-900 mt-0.5">{value}</p>
      <p className="text-[10px] text-ink-soft">{sub}</p>
    </div>
  )
}

function MetricsPanel({ partner }: { partner: PartnerPublicProfile }) {
  const m = partner.metrics
  return (
    <div className="bg-white rounded-[var(--radius-panel)] border border-cream-line p-4">
      <h2 className="text-sm font-bold text-slate-900 mb-3">Cómo vienes</h2>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Metric icon={Star} label="Calificación"
          value={m.averageRating === null ? '—' : m.averageRating.toFixed(2)}
          sub={`${m.reviewCount} reseñas`} />
        <Metric icon={Check} label="Completadas" value={String(m.completedVisits)}
          sub={`de ${m.totalVisits}`} />
        <Metric icon={Clock} label="Puntualidad"
          value={m.punctualityRate === null ? '—' : `${Math.round(m.punctualityRate * 100)}%`}
          sub="check-in a horario" />
        <Metric icon={TrendingUp} label="Nivel" value={tierLabel(partner.tier)}
          sub="según criterios" />
      </div>
      {m.incidentCount > 0 && (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-red-700">
          <AlertTriangle size={12} aria-hidden="true" />
          {m.incidentCount} incidente{m.incidentCount > 1 ? 's' : ''} registrado{m.incidentCount > 1 ? 's' : ''}
        </p>
      )}
    </div>
  )
}

function VerificationPanel({
  verification, training,
}: {
  verification: PartnerVerification | null
  training: PartnerTraining | null
}) {
  const rows: { label: string; status: VerificationStatus }[] = [
    { label: 'Identidad', status: verification?.identityStatus ?? 'NOT_STARTED' },
    { label: 'Documento', status: verification?.documentVerificationStatus ?? 'NOT_STARTED' },
    { label: 'Domicilio', status: verification?.addressVerificationStatus ?? 'NOT_STARTED' },
    { label: 'Referencias', status: verification?.referenceCheckStatus ?? 'NOT_STARTED' },
    { label: 'Entrevista', status: verification?.interviewStatus ?? 'NOT_STARTED' },
    {
      label: 'Capacitación',
      status: training?.certificationStatus === 'CERTIFIED' ? 'VERIFIED'
        : training?.certificationStatus === 'QUIZ_PENDING' ? 'IN_REVIEW' : 'NOT_STARTED',
    },
  ]

  return (
    <div className="bg-white rounded-[var(--radius-panel)] border border-cream-line p-4">
      <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 mb-1">
        <ShieldCheck size={14} className="text-brand-600" aria-hidden="true" /> Verificaciones
      </h2>
      <p className="text-[11px] text-slate-500 mb-3 leading-relaxed">
        Estos estados los define VARA, no tú. Es lo que hace que un cliente pueda
        confiar en el badge.
      </p>
      <ul className="divide-y divide-slate-100">
        {rows.map(r => (
          <li key={r.label} className="flex items-center justify-between py-2.5">
            <span className="text-sm text-slate-700">{r.label}</span>
            <span className={cn(
              'rounded-lg px-2 py-0.5 text-[10px] font-bold',
              r.status === 'VERIFIED' ? 'bg-emerald-50 text-emerald-700'
                : r.status === 'REJECTED' ? 'bg-red-50 text-red-700'
                : r.status === 'IN_REVIEW' || r.status === 'SUBMITTED'
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-slate-100 text-slate-500',
            )}>
              {VERIFICATION_STATUS_LABELS[r.status]}
            </span>
          </li>
        ))}
      </ul>

      {/* Antecedentes: solo estado, nunca contenido. Ver nota legal en varaVisit.ts. */}
      <p className="text-[11px] text-slate-400 mt-3 leading-relaxed">
        De los antecedentes guardamos únicamente si el proceso está aprobado o no.
        Nunca el certificado ni su contenido.
      </p>
    </div>
  )
}

function BlockedBanner({
  partner, verification, training, referenceCount,
}: {
  partner: PartnerPublicProfile
  verification: PartnerVerification | null
  training: PartnerTraining | null
  referenceCount: number
}) {
  // En pausa por decisión propia no hay nada bloqueado: se reactiva desde los controles de trabajo.
  if (partner.status === 'PAUSED_BY_PARTNER') return null

  if (partner.status === 'SUSPENDED') {
    return (
      <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4">
        <p className="flex items-center gap-2 text-sm font-bold text-red-900">
          <Lock size={14} aria-hidden="true" /> Tu cuenta está suspendida
        </p>
        <p className="text-xs text-red-800 mt-1.5 leading-relaxed">
          Hay una revisión de seguridad abierta. Soporte de VARA te va a contactar.
          Mientras tanto no se te asignan visitas.
        </p>
      </div>
    )
  }

  const progress = onboardingProgress({ partner, verification, training, referenceCount })
  return (
    <div className="mt-4">
      <p className="flex items-center gap-2 text-sm font-bold text-amber-900">
        <AlertTriangle size={14} aria-hidden="true" />
        {progress.ready ? 'Alta completa: falta que VARA te active' : 'Todavía no puedes recibir visitas'}
      </p>
      <OnboardingProgressCard progress={progress} />
    </div>
  )
}

export default function PartnerPortalPage() {
  const [partner, setPartner] = useState<PartnerPublicProfile | null>(null)
  const [bookings, setBookings] = useState<VisitBooking[]>([])
  const [reported, setReported] = useState<Set<string>>(new Set())
  const [verification, setVerification] = useState<PartnerVerification | null>(null)
  const [training, setTraining] = useState<PartnerTraining | null>(null)
  const [referenceCount, setReferenceCount] = useState(0)
  const [notices, setNotices] = useState<PartnerNotice[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<Tab>('hoy')
  const [now, setNow] = useState(() => new Date())
  const [pauseBusy, setPauseBusy] = useState(false)
  // El reloj del portal: «en 2 h 10 min» se mantiene al día sin recargar.
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(t)
  }, [])
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
    const me = await getMyPartner()
    setPartner(me)
    if (me) {
      const list = await listPartnerBookings(me.id)
      setBookings(list)
      setVerification(await getMyVerification(me.id))
      setTraining(await getMyTraining(me.id))
      if (me.status !== 'ACTIVE') setReferenceCount((await listMyReferences(me.id)).length)
      setNotices(await listMyPartnerNotices(5))

      // Saber qué visitas ya tienen reporte: es lo que el partner adeuda.
      const done = list.filter(b => b.status === 'COMPLETED')
      const withReport = await Promise.all(
        done.map(async b => ((await getReport(b.id)) ? b.id : null)),
      )
      setReported(new Set(withReport.filter((x): x is string => x !== null)))
    }
    } catch {
      setPartner(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useLoad(load)

  async function accept(b: VisitBooking) {
    if (!partner) return
    setBusyId(b.id)
    await acceptAssignment(b.id, partner.id)
    await load()
    setBusyId(null)
  }

  async function reject(b: VisitBooking, reason: string) {
    if (!partner) return
    setBusyId(b.id)
    await rejectAssignment(b.id, partner.id, reason || undefined)
    await load()
    setBusyId(null)
  }

  async function togglePause() {
    if (!partner) return
    setPauseBusy(true)
    await setMyPartnerPaused(partner.id, partner.status === 'ACTIVE')
    await load()
    setPauseBusy(false)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center">
        <Loader2 size={24} className="animate-spin text-slate-400" aria-hidden="true" />
      </div>
    )
  }

  // Sin perfil de partner: invitación a sumarse, con el proceso a la vista.
  if (!partner) {
    return (
      <div className="min-h-screen bg-cream">
        <div className="max-w-2xl mx-auto px-4 lg:px-6 py-8">
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Todavía no eres Visit Partner
          </h1>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            Muestras propiedades o acompañas visitas, con un checklist y un reporte.
            No eres agente inmobiliario y no participas de la negociación.
          </p>

          <div className="mt-4 grid sm:grid-cols-2 gap-3 text-xs text-slate-600">
            <div className="rounded-[var(--radius-panel)] bg-white border border-cream-line p-4">
              <p className="font-bold text-slate-900 text-sm">Qué haces</p>
              <ul className="mt-1.5 space-y-1">
                <li>• Llegas a horario y pides el PIN antes de empezar.</li>
                <li>• Sigues el checklist y registras hechos, no opiniones.</li>
                <li>• Cargas el reporte al terminar.</li>
              </ul>
            </div>
            <div className="rounded-[var(--radius-panel)] bg-white border border-cream-line p-4">
              <p className="font-bold text-slate-900 text-sm">Qué no haces</p>
              <ul className="mt-1.5 space-y-1">
                <li>• No negocias ni reemplazas a escribano, arquitecto o inspector.</li>
                <li>• No cobras por fuera de VARA.</li>
                <li>• No recibes llaves, salvo un protocolo especial acordado.</li>
              </ul>
            </div>
          </div>

          <div className="mt-6 bg-white rounded-[var(--radius-panel)] border border-cream-line p-5">
            <h2 className="font-bold text-slate-900 text-sm">
              El proceso tiene 7 pasos, y ninguno se saltea
            </h2>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Subir documentos no alcanza para quedar habilitado. Entrás a la casa de
              alguien: el estándar es alto a propósito.
            </p>
            <ol className="mt-4 space-y-2">
              {ONBOARDING_STEPS.map((s, i) => (
                <li key={s} className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-500 text-[11px] font-bold flex items-center justify-center flex-shrink-0">
                    {i + 1}
                  </span>
                  <span className="text-sm text-slate-700">{ONBOARDING_STEP_LABELS[s]}</span>
                </li>
              ))}
            </ol>
            <Link href="/partner/onboarding"
              className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-brand-600 hover:bg-brand-700 px-4 py-3 text-sm font-semibold text-white transition-colors">
              Empezar alta <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <p className="text-[11px] text-slate-500 mt-3 leading-relaxed">
              La revisión final es manual y la hace el equipo de VARA. Si no cumples los
              requisitos de verificación o de referencias, no se habilita el alta.
              {PAYMENT_NOTE_PARTNER} {CANCELLATION_POLICY.partnerText}
            </p>
          </div>
        </div>
      </div>
    )
  }

  const active = bookings.filter(b => ACTIVE_VISIT_STATUSES.includes(b.status))
  const pendingAccept = active.filter(b => b.status === 'ASSIGNED')
  const confirmed = active.filter(b => b.status !== 'ASSIGNED')
  const pendingReports = bookings.filter(b => b.status === 'COMPLETED' && !reported.has(b.id))
  const history = bookings.filter(b => !ACTIVE_VISIT_STATUSES.includes(b.status))
  const next = nextVisit(confirmed, now)
  const earnings = earningsSummary(bookings, partner.currency, now, payoutSplit)

  return (
    <div className="min-h-screen bg-cream">
      <div className="max-w-3xl mx-auto px-4 lg:px-6 py-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            {partner.displayName}
          </h1>
          <div className="flex items-center gap-2 mt-1.5">
            <TierBadge tier={partner.tier} />
            <span className={cn(
              'rounded-full px-2 py-0.5 text-[10px] font-bold',
              partner.status === 'ACTIVE'
                ? 'bg-emerald-50 text-emerald-700'
                : partner.status === 'SUSPENDED'
                  ? 'bg-red-50 text-red-700'
                  : 'bg-amber-50 text-amber-700',
            )}>
              {PARTNER_STATUS_LABELS[partner.status]}
            </span>
          </div>
        </div>

        {/* Lo primero: por qué no recibes visitas, si es el caso. */}
        {partner.status !== 'ACTIVE' && (
          <BlockedBanner partner={partner} verification={verification} training={training} referenceCount={referenceCount} />
        )}

        <PartnerNotices notices={notices} />

        {pendingReports.length > 0 && (
          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <p className="flex items-center gap-2 text-sm font-bold text-amber-900">
              <FileText size={14} aria-hidden="true" />
              Tienes {pendingReports.length} reporte{pendingReports.length > 1 ? 's' : ''} pendiente{pendingReports.length > 1 ? 's' : ''}
            </p>
            <p className="text-xs text-amber-800 mt-1">
              Una visita sin reporte queda incompleta y afecta tu completion rate.
            </p>
            <div className="mt-2.5 space-y-1.5">
              {pendingReports.map(b => (
                <Link key={b.id} href={`/visit/${b.visitCode}/reporte`}
                  className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:text-slate-900">
                  <span>{b.locationLabel} · {b.requestedDate}</span>
                  <ArrowRight size={12} aria-hidden="true" />
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-1 border-b border-cream-line mt-5" role="tablist">
          {(['hoy', 'agenda', 'ingresos', 'perfil'] as Tab[]).map(t => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
              className={cn(
                'px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors',
                tab === t ? 'border-ink text-ink' : 'border-transparent text-ink-soft hover:text-ink',
              )}>
              {t === 'hoy' ? 'Hoy' : t === 'agenda' ? 'Agenda' : t === 'ingresos' ? 'Ingresos' : 'Perfil y nivel'}
            </button>
          ))}
        </div>

        {tab === 'hoy' && (
          <div className="mt-5 space-y-5">
            {next
              ? <NextVisitCard booking={next} now={now} />
              : (
                <div className="rounded-[var(--radius-panel)] border border-cream-line bg-[var(--color-cream-card)] p-5">
                  <p className="text-sm font-bold text-ink">No tienes visitas confirmadas por ahora.</p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                    {partner.status === 'ACTIVE'
                      ? 'Cuando un cliente de tu zona pida una visita y VARA te la asigne, aparece acá. Mientras tanto, comparte tu perfil y revisa que tu zona y tus horarios estén al día.'
                      : 'Cuando estés habilitado, tus visitas aparecen acá.'}
                  </p>
                </div>
              )}

            {pendingAccept.length > 0 && (
              <section>
                <h2 className="mb-2.5 text-sm font-bold text-ink">Solicitudes nuevas</h2>
                <div className="space-y-2.5">
                  {pendingAccept.map(b => (
                    <VisitRow key={b.id} booking={b} now={now}>
                      <RequestActions busy={busyId === b.id} onAccept={() => accept(b)} onReject={r => reject(b, r)} />
                    </VisitRow>
                  ))}
                </div>
              </section>
            )}

            {partner.status === 'ACTIVE' && <EarningsGlance summary={earnings} onOpen={() => setTab('ingresos')} />}

            <WorkControls partner={partner} busy={pauseBusy} onTogglePause={togglePause} />

            <CoverageDemand tone="light" cta={false} />
          </div>
        )}

        {tab === 'ingresos' && (
          <div className="mt-5">
            <EarningsPanel summary={earnings} />
          </div>
        )}

        {tab === 'agenda' && (
          <div className="mt-5 space-y-6">
            <Agenda bookings={active} now={now} empty="No tienes visitas en agenda." />
            {history.length > 0 && (
              <section>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-soft">Historial</h3>
                <div className="space-y-2.5">
                  {history.map(b => <BookingRow key={b.id} booking={b} />)}
                </div>
              </section>
            )}
          </div>
        )}

        {tab === 'perfil' && (
          <div className="mt-5 space-y-4">
            <TierProgressCard partner={partner} />
            <MetricsPanel partner={partner} />
            <VerificationPanel verification={verification} training={training} />
            <RoleCard />
          </div>
        )}
      </div>
    </div>
  )
}
