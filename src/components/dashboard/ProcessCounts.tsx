'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Home, CalendarCheck, Handshake, BadgeCheck, type LucideIcon } from 'lucide-react'
import { loadUserPropertiesOrThrow } from '@/lib/userProperties'
import { fetchAllOffersOrThrow, hasOfferSession } from '@/lib/supabase/offers'
import { listMyBookingsOrThrow } from '@/lib/supabase/visits'
import { summarizeProcess, type ProcessCounts } from '@/lib/dashboard/processCounts'

const ITEMS: { key: keyof ProcessCounts; label: string; href: string; Icon: LucideIcon }[] = [
  { key: 'properties', label: 'Propiedades', href: '/propiedades', Icon: Home },
  { key: 'visits', label: 'Visitas', href: '/mis-visitas', Icon: CalendarCheck },
  { key: 'offers', label: 'Ofertas', href: '/ofertas', Icon: Handshake },
  { key: 'agreements', label: 'Ofertas aceptadas', href: '/ofertas', Icon: BadgeCheck },
]

/** Cuatro números del proceso completo, con datos reales. Mientras carga no muestra nada (no inventa ceros). */
export function ProcessCountsBar() {
  const [counts, setCounts] = useState<ProcessCounts | null>(null)

  useEffect(() => {
    let alive = true
    // Sin cuenta, visitas y ofertas devuelven vacío por falta de sesión (no porque no haya): mostrar ceros sería engañar.
    hasOfferSession().then(logged => {
      if (!logged || !alive) return
      return Promise.allSettled([loadUserPropertiesOrThrow(), listMyBookingsOrThrow(), fetchAllOffersOrThrow()])
    }).then(res => {
      if (!res || !alive) return
      const [p, b, o] = res
      // Si algo falló no mostramos números a medias: es mejor no mostrar el bloque que mostrar uno falso.
      if (p.status !== 'fulfilled' || b.status !== 'fulfilled' || o.status !== 'fulfilled') return
      setCounts(summarizeProcess({ propertyCount: p.value.length, bookings: b.value, offers: o.value }))
    })
    return () => { alive = false }
  }, [])

  if (!counts) return null
  return (
    <section aria-label="Resumen de tu cuenta">
    <p className="mb-2 text-xs font-medium text-slate-600">Resumen de toda tu cuenta</p>
    <nav aria-label="Propiedades, visitas y ofertas de tu cuenta" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {ITEMS.map(({ key, label, href, Icon }) => (
        <Link key={key} href={href}
          className="flex min-h-14 items-center gap-3 rounded-2xl border border-cream-line bg-white px-3 py-2 hover:border-brand-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
          <Icon size={20} strokeWidth={1.75} aria-hidden="true" className="flex-shrink-0 text-brand-600" />
          <span className="min-w-0">
            <span className="block text-xl font-bold leading-none text-slate-900">{counts[key]}</span>
            <span className="block text-xs text-slate-600">{label}</span>
          </span>
        </Link>
      ))}
    </nav>
    </section>
  )
}
