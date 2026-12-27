'use client'

import { useCallback, useState } from 'react'
import Link from 'next/link'
import { MapPin, ArrowRight } from 'lucide-react'
import { useLoad } from '@/hooks/useLoad'
import { coverageDemand } from '@/lib/supabase/visits'

/**
 * «Dónde hacen falta Visit Partners»: pedidos reales de la lista de espera, por zona.
 * Solo totales y solo zonas con 3 pedidos o más (lo filtra la base). Sin datos, no se muestra:
 * nada de números de ejemplo.
 */
export function CoverageDemand({ tone = 'dark', cta = true }: { tone?: 'dark' | 'light'; cta?: boolean }) {
  const [rows, setRows] = useState<{ zone: string; requests: number }[]>([])
  const load = useCallback(async () => { setRows(await coverageDemand(8)) }, [])
  useLoad(load)
  if (rows.length === 0) return null

  const dark = tone === 'dark'
  return (
    <div className={dark ? 'mt-8 rounded-3xl border border-white/10 bg-white/[0.06] p-6' : 'rounded-[var(--radius-panel)] border border-cream-line bg-[var(--color-cream-card)] p-4'}>
      <p className={dark ? 'text-sm font-bold text-[var(--color-sun)]' : 'text-sm font-bold text-ink'}>Dónde hacen falta Visit Partners hoy</p>
      <p className={dark ? 'mt-1 text-xs text-slate-300' : 'mt-1 text-xs text-ink-soft'}>
        Personas que pidieron una visita y quedaron en lista de espera porque todavía no hay partners en su zona.
      </p>
      <ul className="mt-4 flex flex-wrap gap-2">
        {rows.map(r => (
          <li key={r.zone} className={dark ? 'inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs text-white' : 'inline-flex items-center gap-1.5 rounded-full bg-cream px-3 py-1.5 text-xs text-ink'}>
            <MapPin size={12} aria-hidden="true" /> {r.zone} · <strong>{r.requests}</strong> pedido{r.requests > 1 ? 's' : ''}
          </li>
        ))}
      </ul>
      {cta && <Link href="/vara-visit/postular"
        className="mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[var(--color-sun)] hover:bg-[var(--color-sun-hover)] px-4 text-sm font-bold text-ink transition-colors">
        Postularme en mi zona <ArrowRight size={14} aria-hidden="true" />
      </Link>}
    </div>
  )
}
