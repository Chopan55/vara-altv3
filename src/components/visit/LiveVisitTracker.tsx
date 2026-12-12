'use client'

import { useCallback, useEffect, useState } from 'react'
import { Check, Circle, Radio, X } from 'lucide-react'
import { getSession } from '@/lib/supabase/visits'
import { buildLiveTimeline, LIVE_STATUSES } from '@/lib/varaVisit/liveTimeline'
import type { VisitBooking, VisitSession } from '@/types/varaVisit'
import { cn } from '@/lib/utils'

/**
 * Visita en vivo, del lado del cliente: llegó, PIN, checklist punto por punto, cierre.
 * Lee la sesión que ya escribe Visit Mode (RLS: el cliente lee la sesión de su visita).
 * Refresca cada 15 s mientras la visita está en curso y cada 60 s antes; se detiene al terminar.
 */
export function LiveVisitTracker({ booking }: { booking: VisitBooking }) {
  const [session, setSession] = useState<VisitSession | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null)
  const eligible = LIVE_STATUSES.includes(booking.status)

  const refresh = useCallback(async () => {
    const s = await getSession(booking.id).catch(() => null)
    setSession(s)
    setUpdatedAt(new Date())
    setLoaded(true)
  }, [booking.id])

  const t = buildLiveTimeline(booking, session)
  const finished = t.steps.find(s => s.id === 'checkout')?.state === 'done'
  const delay = t.live ? 15_000 : 60_000

  useEffect(() => {
    if (!eligible || finished) return
    const first = setTimeout(() => { void refresh() }, 0)
    const id = setInterval(() => { void refresh() }, delay)
    return () => { clearTimeout(first); clearInterval(id) }
  }, [eligible, finished, delay, refresh])

  if (!eligible || !loaded) return null

  return (
    <section className="mt-3 rounded-xl border border-cream-line bg-cream p-3.5" aria-live="polite">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-xs font-bold text-ink">
          <Radio size={13} className={cn(t.live && 'text-[var(--color-danger)] animate-pulse')} aria-hidden="true" />
          {t.live ? 'En vivo' : 'Seguimiento de la visita'}
        </p>
        {updatedAt && <span className="text-[10px] text-ink-soft">Actualizado {updatedAt.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false })}</span>}
      </div>
      <p className="mt-1 text-xs text-ink">{t.headline}</p>

      <ol className="mt-3 space-y-2">
        {t.steps.map(s => (
          <li key={s.id} className="flex items-start gap-2.5">
            <span className={cn(
              'mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full',
              s.state === 'done' && 'bg-ink text-white',
              s.state === 'current' && 'bg-[var(--color-sun)] text-ink',
              s.state === 'failed' && 'bg-[var(--color-danger)] text-white',
              s.state === 'pending' && 'border border-cream-line bg-white text-transparent',
            )} aria-hidden="true">
              {s.state === 'done' ? <Check size={10} /> : s.state === 'failed' ? <X size={10} /> : <Circle size={6} />}
            </span>
            <div className="min-w-0">
              <p className={cn('text-xs', s.state === 'pending' ? 'text-ink-soft' : 'font-semibold text-ink')}>
                {s.label}{s.at && <span className="font-normal text-ink-soft"> · {s.at}</span>}
              </p>
              {s.detail && <p className="text-[11px] text-ink-soft">{s.detail}</p>}
              {s.id === 'checklist' && s.state !== 'pending' && (
                <ul className="mt-1 space-y-0.5">
                  {t.checklist.items.map(i => (
                    <li key={i.label} className={cn('text-[11px]', i.done ? 'text-ink' : 'text-ink-soft')}>
                      {i.done ? '✓' : '○'} {i.label}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-[11px] text-ink-soft">
        Si algo no te cierra (llegó otra persona, más gente de la avisada), no des el PIN y reportá un problema.
      </p>
    </section>
  )
}
