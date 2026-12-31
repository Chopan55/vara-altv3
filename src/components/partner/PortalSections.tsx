'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Check, Clock, MapPin, Navigation, Pause, Play, Share2, X, Loader2, TrendingUp, SlidersHorizontal, Wallet, ShieldAlert } from 'lucide-react'
import {
  SERVICE_LABELS, VISIT_STATUS_LABELS, TIER_PRICE_PREMIUM, VARA_COMMISSION_RATE, PAYMENT_NOTE_PARTNER,
  CANCELLATION_POLICY, payoutSplit,
  type PartnerPublicProfile, type VisitBooking,
} from '@/types/varaVisit'
import { formatVisitPrice } from '@/lib/varaVisit/pricing'
import {
  agendaGroups, dayLabel, relativeStart, startOf, tierProgress, REJECT_REASONS,
  type EarningsSummary,
} from '@/lib/varaVisit/partnerDashboard'
import { cn } from '@/lib/utils'

/**
 * Piezas del portal del Visit Partner (marca Medida): la próxima visita en grande,
 * solicitudes con motivos en botones, agenda por día, progreso de nivel y pausa.
 */

const mapsUrl = (label: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(label)}`

/** La próxima visita, en grande: es lo que el partner abre el portal para ver. */
export function NextVisitCard({ booking, now }: { booking: VisitBooking; now: Date }) {
  const start = startOf(booking)
  return (
    <div className="rounded-[var(--radius-panel)] bg-[var(--color-night)] p-5 text-white shadow-[var(--shadow-elevated)]">
      <p className="text-[11px] font-bold uppercase tracking-widest text-[var(--color-sun)]">Tu próxima visita</p>
      <p className="mt-2 text-3xl font-extrabold tracking-tight">
        {dayLabel(booking.requestedDate, now)} · {booking.requestedTime}
      </p>
      {start && <p className="mt-0.5 text-sm text-white/70">{relativeStart(start, now)} · {booking.durationMinutes} min</p>}
      <div className="mt-4 space-y-1.5 text-sm">
        <p className="flex items-center gap-2"><MapPin size={14} className="text-white/60" aria-hidden="true" />{booking.locationLabel}</p>
        <p className="flex items-center gap-2"><Clock size={14} className="text-white/60" aria-hidden="true" />{SERVICE_LABELS[booking.serviceType]} · {VISIT_STATUS_LABELS[booking.status]}</p>
        <p className="flex items-center gap-2"><Wallet size={14} className="text-white/60" aria-hidden="true" />Recibes {formatVisitPrice(payoutSplit(booking.price).partner, booking.currency)} <span className="text-white/60">· cliente paga {formatVisitPrice(booking.price, booking.currency)}</span></p>
      </div>
      {booking.instructions && (
        <p className="mt-3 rounded-xl bg-white/10 px-3 py-2 text-xs leading-relaxed text-white/90">{booking.instructions}</p>
      )}
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Link href={`/visit/${booking.visitCode}`}
          className="flex min-h-12 items-center justify-center gap-1.5 rounded-full bg-[var(--color-sun)] hover:bg-[var(--color-sun-hover)] px-3 text-sm font-bold text-ink transition-colors">
          Abrir modo visita <ArrowRight size={14} aria-hidden="true" />
        </Link>
        <a href={mapsUrl(booking.locationLabel)} target="_blank" rel="noopener noreferrer"
          className="flex min-h-12 items-center justify-center gap-1.5 rounded-full border border-white/25 px-3 text-sm font-semibold text-white hover:bg-white/10 transition-colors">
          <Navigation size={14} aria-hidden="true" /> Cómo llegar
        </a>
      </div>
      <p className="mt-3 text-[11px] text-white/50">La dirección exacta y el acceso aparecen en el modo visita cuando la visita está confirmada.</p>
    </div>
  )
}

/** Fila compacta de una visita. */
export function VisitRow({ booking, now, children }: { booking: VisitBooking; now: Date; children?: React.ReactNode }) {
  return (
    <div className="rounded-[var(--radius-panel)] border border-cream-line bg-[var(--color-cream-card)] p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-bold text-ink">{dayLabel(booking.requestedDate, now)} · {booking.requestedTime} <span className="font-normal text-ink-soft">· {booking.durationMinutes} min</span></p>
          <p className="mt-0.5 text-xs text-ink-soft">{SERVICE_LABELS[booking.serviceType]}</p>
          <p className="mt-1 flex items-center gap-1 text-xs text-ink-soft"><MapPin size={11} aria-hidden="true" />{booking.locationLabel}</p>
          {booking.guestsExpected ? <p className="text-xs text-ink-soft">{booking.guestsExpected} persona{booking.guestsExpected > 1 ? 's' : ''} esperada{booking.guestsExpected > 1 ? 's' : ''}</p> : null}
        </div>
        <div className="flex-shrink-0 text-right">
          <span className="inline-block rounded-full bg-[var(--color-cream-deep)] px-2 py-0.5 text-[10px] font-bold text-ink-soft">{VISIT_STATUS_LABELS[booking.status]}</span>
          <p className="mt-1.5 text-sm font-bold text-ink">Recibes {formatVisitPrice(payoutSplit(booking.price).partner, booking.currency)}</p>
          <p className="text-[10px] text-ink-soft">Cliente paga {formatVisitPrice(booking.price, booking.currency)}</p>
        </div>
      </div>
      {booking.instructions && <p className="mt-2.5 rounded-lg bg-cream px-3 py-2 text-xs text-ink">{booking.instructions}</p>}
      {children && <div className="mt-3">{children}</div>}
    </div>
  )
}

/** Solicitud nueva: aceptar, o «no puedo» con el motivo en un toque (sin ventanas del navegador). */
export function RequestActions({
  busy, onAccept, onReject,
}: {
  busy: boolean
  onAccept: () => void
  onReject: (reason: string) => void
}) {
  const [rejecting, setRejecting] = useState(false)
  if (rejecting) {
    return (
      <div>
        <p className="text-xs font-semibold text-ink">¿Por qué no puedes aceptar esta visita?</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {REJECT_REASONS.map(r => (
            <button key={r} type="button" disabled={busy} onClick={() => onReject(r)}
              className="rounded-full border border-cream-line bg-white px-3 py-1.5 text-xs text-ink hover:border-[var(--color-line-strong)] disabled:opacity-50">
              {r}
            </button>
          ))}
          <button type="button" disabled={busy} onClick={() => onReject('')}
            className="rounded-full px-3 py-1.5 text-xs text-ink-soft hover:text-ink disabled:opacity-50">Prefiero no decir</button>
        </div>
        <button type="button" onClick={() => setRejecting(false)} className="mt-2 text-xs font-semibold text-ink-soft hover:text-ink">Volver</button>
      </div>
    )
  }
  return (
    <div className="flex gap-2">
      <button type="button" onClick={onAccept} disabled={busy}
        className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-ink px-3 text-sm font-bold text-white hover:opacity-90 disabled:opacity-50">
        {busy ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : <Check size={14} aria-hidden="true" />} Aceptar
      </button>
      <button type="button" onClick={() => setRejecting(true)} disabled={busy}
        className="flex min-h-11 items-center gap-1.5 rounded-xl border border-cream-line bg-white px-3 text-sm font-semibold text-ink-soft hover:text-ink disabled:opacity-50">
        <X size={14} aria-hidden="true" /> No puedo
      </button>
    </div>
  )
}

/** Agenda por día: hoy, mañana y lo que sigue. */
export function Agenda({ bookings, now, empty }: { bookings: VisitBooking[]; now: Date; empty: string }) {
  const days = agendaGroups(bookings, now)
  if (days.length === 0) {
    return <p className="rounded-[var(--radius-panel)] border border-cream-line bg-[var(--color-cream-card)] p-5 text-sm text-ink-soft">{empty}</p>
  }
  return (
    <div className="space-y-5">
      {days.map(d => (
        <section key={d.dateKey}>
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-soft">{d.label}</h3>
          <div className="space-y-2.5">
            {d.bookings.map(b => (
              <VisitRow key={b.id} booking={b} now={now}>
                {b.status !== 'ASSIGNED' && (
                  <Link href={`/visit/${b.visitCode}`} className="inline-flex items-center gap-1 text-xs font-bold text-ink hover:underline">
                    Abrir modo visita <ArrowRight size={12} aria-hidden="true" />
                  </Link>
                )}
              </VisitRow>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

/** Cuánto falta para el próximo nivel, con los criterios publicados. */
export function TierProgressCard({ partner }: { partner: PartnerPublicProfile }) {
  const p = tierProgress(partner.tier, partner.metrics)
  return (
    <div className="rounded-[var(--radius-panel)] border border-cream-line bg-[var(--color-cream-card)] p-4">
      <h2 className="flex items-center gap-2 text-sm font-bold text-ink"><TrendingUp size={14} aria-hidden="true" /> Tu nivel</h2>
      {!p.next ? (
        <p className="mt-1.5 text-sm text-ink">Estás en {p.current?.label ?? 'el nivel más alto'}. Es el nivel más alto de VARA Visit.</p>
      ) : (
        <>
          <p className="mt-1.5 text-sm text-ink">
            {p.current?.label ?? 'Sin nivel'} → <strong>{p.next.label}</strong>
          </p>
          {TIER_PRICE_PREMIUM[p.next.tier] > TIER_PRICE_PREMIUM[partner.tier] && (
            <p className="mt-1 text-xs text-ink-soft">
              En {p.next.label} puedes cobrar hasta un {Math.round((TIER_PRICE_PREMIUM[p.next.tier] - 1) * 100)}% por encima del tope de la banda
              {TIER_PRICE_PREMIUM[partner.tier] > 1 ? ` (hoy, hasta un ${Math.round((TIER_PRICE_PREMIUM[partner.tier] - 1) * 100)}%)` : ''}.
            </p>
          )}
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--color-cream-deep)]" role="progressbar"
            aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p.visitsShare * 100)} aria-label="Visitas completadas para el próximo nivel">
            <div className="h-full rounded-full bg-[var(--color-sun)]" style={{ width: `${Math.round(p.visitsShare * 100)}%` }} />
          </div>
          {p.gaps.length > 0 ? (
            <ul className="mt-2.5 space-y-1">
              {p.gaps.map(g => <li key={g} className="text-xs text-ink">• {g}</li>)}
            </ul>
          ) : (
            <p className="mt-2.5 text-xs text-ink">Ya cumples los criterios medibles. VARA confirma el cambio de nivel.</p>
          )}
          <p className="mt-2 text-[11px] text-ink-soft">Los niveles se calculan con criterios públicos y objetivos.</p>
        </>
      )}
    </div>
  )
}

/** Perfil público, disponibilidad y pausa: lo que el partner controla de su trabajo. */
export function WorkControls({
  partner, busy, onTogglePause,
}: {
  partner: PartnerPublicProfile
  busy: boolean
  onTogglePause: () => void
}) {
  const [copied, setCopied] = useState(false)
  const canPause = partner.status === 'ACTIVE' || partner.status === 'PAUSED_BY_PARTNER'
  const paused = partner.status === 'PAUSED_BY_PARTNER'

  async function share() {
    const url = `${window.location.origin}/visitador/${partner.id}`
    try {
      if (navigator.share) { await navigator.share({ title: `${partner.displayName} · Visit Partner VARA`, url }); return }
      await navigator.clipboard.writeText(url)
      setCopied(true); setTimeout(() => setCopied(false), 2500)
    } catch { /* se puede abrir el perfil y copiar el enlace a mano */ }
  }

  return (
    <div className="rounded-[var(--radius-panel)] border border-cream-line bg-[var(--color-cream-card)] p-4">
      <h2 className="flex items-center gap-2 text-sm font-bold text-ink"><SlidersHorizontal size={14} aria-hidden="true" /> Tu trabajo</h2>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <Link href={`/visitador/${partner.id}`}
          className="flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-cream-line bg-white px-3 text-xs font-semibold text-ink hover:border-[var(--color-line-strong)]">
          Ver mi perfil público
        </Link>
        <button type="button" onClick={share}
          className="flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-cream-line bg-white px-3 text-xs font-semibold text-ink hover:border-[var(--color-line-strong)]">
          <Share2 size={13} aria-hidden="true" /> {copied ? 'Enlace copiado' : 'Compartir perfil'}
        </button>
        <Link href="/partner/onboarding?paso=WORK_ZONE"
          className="flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-cream-line bg-white px-3 text-xs font-semibold text-ink hover:border-[var(--color-line-strong)]">
          Zona, horarios y tarifa
        </Link>
      </div>
      {canPause && (
        <div className={cn('mt-3 flex items-center justify-between gap-3 rounded-xl px-3 py-2.5', paused ? 'bg-[var(--color-warn-soft)]' : 'bg-cream')}>
          <p className="text-xs text-ink">
            {paused ? 'Tu disponibilidad está en pausa. No recibirás nuevas visitas y las confirmadas se mantienen.' : 'Puedes pausar tu disponibilidad cuando no puedas trabajar para dejar de recibir nuevas visitas.'}
          </p>
          <button type="button" onClick={onTogglePause} disabled={busy}
            className="flex min-h-10 flex-shrink-0 items-center gap-1.5 rounded-full bg-ink px-3 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50">
            {busy ? <Loader2 size={13} className="animate-spin" aria-hidden="true" /> : paused ? <Play size={13} aria-hidden="true" /> : <Pause size={13} aria-hidden="true" />}
            {paused ? 'Reactivar visitas' : 'Pausar'}
          </button>
        </div>
      )}
    </div>
  )
}

const COMMISSION_PCT = `${Math.round(VARA_COMMISSION_RATE * 100)}%`

/** Una fila «cliente paga / VARA / recibes», igual que en la landing y el simulador. */
function SplitRows({ gross, vara, partner, currency }: { gross: number; vara: number; partner: number; currency: VisitBooking['currency'] }) {
  return (
    <dl className="mt-3 space-y-1 text-sm tabular-nums">
      <div className="flex justify-between gap-3 text-ink-soft"><dt>Pagaron los clientes</dt><dd>{formatVisitPrice(gross, currency)}</dd></div>
      <div className="flex justify-between gap-3 text-ink-soft"><dt>VARA retiene {COMMISSION_PCT}</dt><dd>− {formatVisitPrice(vara, currency)}</dd></div>
      <div className="flex justify-between gap-3 border-t border-cream-line pt-1 font-bold text-ink"><dt>Te corresponde</dt><dd>{formatVisitPrice(partner, currency)}</dd></div>
    </dl>
  )
}

/** Resumen corto en «Hoy»: cuánto lleva el mes y cuánto tiene confirmado. */
export function EarningsGlance({ summary, onOpen }: { summary: EarningsSummary; onOpen: () => void }) {
  const money = (n: number) => formatVisitPrice(n, summary.currency)
  return (
    <button type="button" onClick={onOpen}
      className="w-full rounded-[var(--radius-panel)] border border-cream-line bg-[var(--color-cream-card)] p-4 text-left hover:border-[var(--color-line-strong)]">
      <p className="flex items-center gap-2 text-sm font-bold text-ink"><Wallet size={14} aria-hidden="true" /> Tus ingresos</p>
      <div className="mt-2 grid grid-cols-2 gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-soft">Este mes</p>
          <p className="text-lg font-extrabold text-ink tabular-nums">{money(summary.month.partner)}</p>
          <p className="text-[11px] text-ink-soft">{summary.month.visits} visita{summary.month.visits === 1 ? '' : 's'} completada{summary.month.visits === 1 ? '' : 's'}</p>
        </div>
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-soft">Confirmado por hacer</p>
          <p className="text-lg font-extrabold text-ink tabular-nums">{money(summary.upcoming.partner)}</p>
          <p className="text-[11px] text-ink-soft">{summary.upcoming.visits} visita{summary.upcoming.visits === 1 ? '' : 's'}</p>
        </div>
      </div>
      <p className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-ink">Ver detalle <ArrowRight size={12} aria-hidden="true" /></p>
    </button>
  )
}

/** Pestaña de ingresos: el mismo modelo de cobro que promete la landing, con sus números. */
export function EarningsPanel({ summary }: { summary: EarningsSummary }) {
  const money = (n: number) => formatVisitPrice(n, summary.currency)
  return (
    <div className="space-y-4">
      <div className="rounded-[var(--radius-panel)] bg-[var(--color-night)] p-5 text-white">
        <p className="text-[11px] font-bold uppercase tracking-widest text-[var(--color-sun)]">Este mes te corresponde</p>
        <p className="mt-2 text-3xl font-extrabold tracking-tight tabular-nums">{money(summary.month.partner)}</p>
        <p className="mt-0.5 text-sm text-white/70">{summary.month.visits} visita{summary.month.visits === 1 ? '' : 's'} completada{summary.month.visits === 1 ? '' : 's'} · confirmado por hacer {money(summary.upcoming.partner)}</p>
      </div>

      <div className="rounded-[var(--radius-panel)] border border-cream-line bg-[var(--color-cream-card)] p-4">
        <h2 className="text-sm font-bold text-ink">Este mes</h2>
        <SplitRows gross={summary.month.gross} vara={summary.month.vara} partner={summary.month.partner} currency={summary.currency} />
        <h2 className="mt-5 text-sm font-bold text-ink">Desde que empezaste</h2>
        <SplitRows gross={summary.total.gross} vara={summary.total.vara} partner={summary.total.partner} currency={summary.currency} />
      </div>

      <div className="rounded-[var(--radius-panel)] border border-cream-line bg-[var(--color-cream-card)] p-4">
        <h2 className="text-sm font-bold text-ink">Cómo se cobra</h2>
        <p className="mt-1.5 text-xs leading-relaxed text-ink">{PAYMENT_NOTE_PARTNER}</p>
        <p className="mt-1.5 text-xs leading-relaxed text-ink">{CANCELLATION_POLICY.partnerText}</p>
        <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">
          El medio de pago y el plazo de transferencia todavía no están definidos: antes de tu primera transferencia los vas a ver por escrito.
          Estos montos son lo que te corresponde por cada visita completada, antes de impuestos y de tus gastos. No son un comprobante de pago.
        </p>
      </div>

      {summary.completed.length > 0 && (
        <section>
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-soft">Visitas completadas</h3>
          <ul className="divide-y divide-[var(--color-cream-line)] rounded-[var(--radius-panel)] border border-cream-line bg-white">
            {summary.completed.map(({ booking, split }) => (
              <li key={booking.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">{booking.locationLabel}</p>
                  <p className="text-[11px] text-ink-soft">{booking.requestedDate} · {booking.durationMinutes} min · {SERVICE_LABELS[booking.serviceType]}</p>
                </div>
                <div className="flex-shrink-0 text-right tabular-nums">
                  <p className="text-sm font-bold text-ink">{money(split.partner)}</p>
                  <p className="text-[10px] text-ink-soft">de {money(split.total)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

const ROLE_DO = [
  'Llegas a horario y pides el PIN antes de empezar.',
  'Sigues el checklist y registras hechos, no opiniones.',
  'Cargas el reporte al terminar.',
]
const ROLE_DONT = [
  'No negocias precios ni condiciones.',
  'No recibes dinero, señas ni pagos por fuera de VARA.',
  'No representas a compradores ni a vendedores, ni atiendes propiedades de tu cartera.',
]

/** Las reglas del rol y qué hacer si algo sale mal: lo que sostiene la confianza del cliente. */
export function RoleCard() {
  return (
    <div className="rounded-[var(--radius-panel)] border border-cream-line bg-[var(--color-cream-card)] p-4">
      <h2 className="text-sm font-bold text-ink">Tu rol es la visita, no la venta</h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <ul className="space-y-1.5 text-xs text-ink">
          {ROLE_DO.map(t => <li key={t} className="flex gap-1.5"><Check size={13} className="mt-0.5 flex-shrink-0 text-emerald-600" aria-hidden="true" />{t}</li>)}
        </ul>
        <ul className="space-y-1.5 text-xs text-ink">
          {ROLE_DONT.map(t => <li key={t} className="flex gap-1.5"><X size={13} className="mt-0.5 flex-shrink-0 text-amber-600" aria-hidden="true" />{t}</li>)}
        </ul>
      </div>
      <p className="mt-3 flex gap-1.5 rounded-xl bg-[var(--color-warn-soft)] px-3 py-2 text-xs leading-relaxed text-ink">
        <ShieldAlert size={14} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
        Si hay un riesgo para alguien durante una visita, primero llama al 911. Después marca el incidente en el modo visita: queda en revisión y VARA mira el registro antes de cerrarla.
      </p>
    </div>
  )
}
