'use client'
import { useState } from 'react'
import { Bell } from 'lucide-react'
import { cn } from '@/lib/utils'
import { markMyPartnerNoticesRead, type PartnerNotice } from '@/lib/supabase/visits'

function when(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })
}

/**
 * Novedades del alta: cada cambio de estado que hizo VARA (identidad, referencias, entrevista,
 * certificación, supervisadas, activación). Sin avisos, no se muestra nada.
 */
export function PartnerNotices({ notices }: { notices: PartnerNotice[] }) {
  const [seen, setSeen] = useState(false)
  if (notices.length === 0) return null
  const unread = seen ? 0 : notices.filter(n => !n.read).length

  async function markRead() {
    setSeen(true)
    await markMyPartnerNoticesRead()
  }

  return (
    <section aria-label="Novedades de tu alta" className="mt-4 rounded-[var(--radius-panel)] border border-cream-line bg-[var(--color-cream-card)] p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm font-bold text-ink">
          <Bell size={14} aria-hidden="true" /> Novedades
          {unread > 0 && <span className="rounded-full bg-[var(--color-sun)] px-2 py-0.5 text-[10px] font-bold text-ink">{unread} nueva{unread > 1 ? 's' : ''}</span>}
        </p>
        {unread > 0 && (
          <button type="button" onClick={markRead} className="text-xs font-semibold text-ink-soft underline underline-offset-2">
            Marcar como leídas
          </button>
        )}
      </div>
      <ul className="mt-3 space-y-2.5">
        {notices.map(n => (
          <li key={n.id} className={cn('rounded-xl px-3 py-2', !n.read && !seen ? 'bg-white' : '')}>
            <p className="flex items-baseline justify-between gap-3 text-sm font-semibold text-ink">
              {n.title}
              <span className="flex-shrink-0 text-[10px] font-normal text-ink-soft">{when(n.createdAt)}</span>
            </p>
            <p className="text-xs leading-relaxed text-ink-soft">{n.body}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
