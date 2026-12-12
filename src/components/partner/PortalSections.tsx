'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Check, Clock, MapPin, Navigation, Pause, Play, Share2, X, Loader2, TrendingUp, SlidersHorizontal } from 'lucide-react'
import {
  SERVICE_LABELS, VISIT_STATUS_LABELS, payoutSplit,
  type PartnerPublicProfile, type VisitBooking,
} from '@/types/varaVisit'
import { formatVisitPrice } from '@/lib/varaVisit/pricing'
import {
  agendaGroups, dayLabel, relativeStart, startOf, tierProgress, REJECT_REASONS,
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
      </div>
      {booking.instructions && (
        <p className="mt-3 rounded-xl bg-white/10 px-3 py-2 text-xs leading-relaxed text-white/90">{booking.instructions}</p>
      )}
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Link href={`/visit/${booking.visitCode}`}
          className="flex min-h-12 items-center justify-center gap-1.5 rounded-xl bg-[var(--color-sun)] hover:bg-[var(--color-sun-hover)] px-3 text-sm font-bold text-ink transition-colors">
          Abrir Visit Mode <ArrowRight size={14} aria-hidden="true" />
        </Link>
        <a href={mapsUrl(booking.locationLabel)} target="_blank" rel="noopener noreferrer"
          className="flex min-h-12 items-center justify-center gap-1.5 rounded-xl border border-white/25 px-3 text-sm font-semibold text-white hover:bg-white/10 transition-colors">
          <Navigation size={14} aria-hidden="true" /> Cómo llegar
        </a>
      </div>
      <p className="mt-3 text-[11px] text-white/50">La dirección exacta y el acceso aparecen en Visit Mode cuando la visita está confirmada.</p>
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
          {/* Lo que recibe el partner (el precio menos el 5% de VARA) y, debajo, lo que paga el cliente. */}
          <p className="mt-1.5 text-sm font-bold text-ink">Recibís {formatVisitPrice(payoutSplit(booking.price).partner, booking.currency)}</p>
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
        <p className="text-xs font-semibold text-ink">¿Por qué no podés tomarla?</p>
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
        className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-ink px-3 text-sm font-bold text-white hover:opacity-90 disabled:opacity-50">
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
                    Abrir Visit Mode <ArrowRight size={12} aria-hidden="true" />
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
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--color-cream-deep)]" role="progressbar"
            aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p.visitsShare * 100)} aria-label="Visitas completadas para el próximo nivel">
            <div className="h-full rounded-full bg-[var(--color-sun)]" style={{ width: `${Math.round(p.visitsShare * 100)}%` }} />
          </div>
          {p.gaps.length > 0 ? (
            <ul className="mt-2.5 space-y-1">
              {p.gaps.map(g => <li key={g} className="text-xs text-ink">• {g}</li>)}
            </ul>
          ) : (
            <p className="mt-2.5 text-xs text-ink">Ya cumplís lo medible. El cambio de nivel lo confirma VARA.</p>
          )}
          <p className="mt-2 text-[11px] text-ink-soft">Los niveles se calculan con criterios públicos; no los elige nadie a mano.</p>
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
          className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-cream-line bg-white px-3 text-xs font-semibold text-ink hover:border-[var(--color-line-strong)]">
          Ver mi perfil público
        </Link>
        <button type="button" onClick={share}
          className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-cream-line bg-white px-3 text-xs font-semibold text-ink hover:border-[var(--color-line-strong)]">
          <Share2 size={13} aria-hidden="true" /> {copied ? 'Enlace copiado' : 'Compartir perfil'}
        </button>
        <Link href="/partner/onboarding?paso=WORK_ZONE"
          className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-cream-line bg-white px-3 text-xs font-semibold text-ink hover:border-[var(--color-line-strong)]">
          Zona, horarios y tarifa
        </Link>
      </div>
      {canPause && (
        <div className={cn('mt-3 flex items-center justify-between gap-3 rounded-xl px-3 py-2.5', paused ? 'bg-[var(--color-warn-soft)]' : 'bg-cream')}>
          <p className="text-xs text-ink">
            {paused ? 'Estás en pausa: no te llegan visitas nuevas. Las confirmadas siguen en pie.' : 'Si no podés trabajar unos días, pausá y no te llegan visitas nuevas.'}
          </p>
          <button type="button" onClick={onTogglePause} disabled={busy}
            className="flex min-h-10 flex-shrink-0 items-center gap-1.5 rounded-xl bg-ink px-3 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50">
            {busy ? <Loader2 size={13} className="animate-spin" aria-hidden="true" /> : paused ? <Play size={13} aria-hidden="true" /> : <Pause size={13} aria-hidden="true" />}
            {paused ? 'Volver a recibir' : 'Pausar'}
          </button>
        </div>
      )}
    </div>
  )
}
