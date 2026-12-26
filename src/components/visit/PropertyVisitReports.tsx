'use client'

import { useCallback, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, CalendarCheck, KeyRound } from 'lucide-react'
import { useLoad } from '@/hooks/useLoad'
import { listMyBookings, getReport } from '@/lib/supabase/visits'
import { ACTIVE_VISIT_STATUSES, VISIT_STATUS_LABELS, type VisitBooking, type VisitReport } from '@/types/varaVisit'
import { VisitInsightsPanel, BuyerQuestions } from '@/components/visit/VisitInsightsPanel'
import { VaraVisitLogo } from '@/components/ui/VaraVisitLogo'

/**
 * VARA Visit dentro de la ficha de una casa.
 *
 * La visita deja de ser un servicio aparte: lo que el Visit Partner vio en ESTA casa aparece
 * acá, leído por VARA, junto al análisis. Sin visitas todavía, ofrece pedir una para esta casa
 * (el formulario llega con la casa ya elegida).
 */

interface Done { booking: VisitBooking; report: VisitReport }

const fmtDate = (d: string) => {
  const [y, m, day] = d.split('-').map(Number)
  if (!y || !m || !day) return d
  return new Date(y, m - 1, day).toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' })
}

export function PropertyVisitReports({ propertyId, mode }: { propertyId: string; mode: 'buy' | 'sell' }) {
  const [active, setActive] = useState<VisitBooking[]>([])
  const [done, setDone] = useState<Done[]>([])
  const [loaded, setLoaded] = useState(false)

  const load = useCallback(async () => {
    try {
      const mine = (await listMyBookings()).filter(b => b.propertyId === propertyId)
      setActive(mine.filter(b => ACTIVE_VISIT_STATUSES.includes(b.status)))
      const completed = mine.filter(b => b.status === 'COMPLETED')
      const withReports = await Promise.all(completed.map(async b => {
        const report = await getReport(b.id).catch(() => null)
        return report ? { booking: b, report } : null
      }))
      setDone(withReports.filter((x): x is Done => x !== null))
    } catch {
      // Sin base o sin sesión: la sección muestra solo la invitación.
    } finally {
      setLoaded(true)
    }
  }, [propertyId])
  useLoad(load)

  if (!loaded) return null

  const service = mode === 'sell' ? 'SHOW_PROPERTY' : 'ACCOMPANY_VISIT'
  const requestHref = `/vara-visit/solicitar?servicio=${service}&propiedad=${encodeURIComponent(propertyId)}`

  return (
    <section id="visitas-vara" className="scroll-mt-20 rounded-[var(--radius-panel)] border border-cream-line bg-[var(--color-cream-card)] p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-bold text-ink">Visitas de VARA Visit a esta casa</h2>
        <VaraVisitLogo size={22} href="/vara-visit" />
      </div>

      {active.length > 0 && (
        <ul className="mt-3 space-y-2">
          {active.map(b => (
            <li key={b.id} className="flex items-center justify-between gap-3 rounded-xl border border-cream-line bg-cream px-3 py-2.5">
              <span className="flex items-center gap-2 text-xs text-ink">
                <CalendarCheck size={13} aria-hidden="true" />
                {fmtDate(b.requestedDate)} · {b.requestedTime} · {VISIT_STATUS_LABELS[b.status]}
              </span>
              <Link href="/mis-visitas" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline">
                <KeyRound size={12} aria-hidden="true" /> PIN y detalle
              </Link>
            </li>
          ))}
        </ul>
      )}

      {done.length === 0 && active.length === 0 && (
        <div className="mt-2">
          <p className="text-xs leading-relaxed text-ink-soft">
            {mode === 'sell'
              ? 'Un Visit Partner verificado muestra tu casa con tu PIN y te deja un reporte con lo que preguntaron los interesados. Acá vas a ver qué repiten y qué cambiar en el aviso.'
              : '¿No podés ir o querés otra mirada? Un Visit Partner verificado va con un checklist y te deja hechos, no opiniones. Acá vas a ver qué significa cada hallazgo y qué preguntarle al vendedor.'}
          </p>
          <Link href={requestHref}
            className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--color-sun)] hover:bg-[var(--color-sun-hover)] px-4 py-2.5 text-sm font-bold text-ink transition-colors">
            Pedir una visita para esta casa <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      )}

      {mode === 'sell' && done.length > 0 && (
        <BuyerQuestions reports={done.map(d => d.report)} className="mt-3" />
      )}

      {done.map(d => (
        <div key={d.booking.id} className="mt-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-soft">
            Visita del {fmtDate(d.booking.requestedDate)} · {d.booking.visitCode}
          </p>
          <VisitInsightsPanel report={d.report} serviceType={d.booking.serviceType} className="mt-1.5" />
        </div>
      ))}

      {done.length > 0 && (
        <Link href={requestHref} className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline">
          Pedir otra visita <ArrowRight size={12} aria-hidden="true" />
        </Link>
      )}
    </section>
  )
}
