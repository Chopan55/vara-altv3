'use client'
import { useCallback, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Users, CreditCard, LineChart, Filter, ShieldCheck, MapPin, Loader2, Lock,
} from 'lucide-react'
import { useLoad } from '@/hooks/useLoad'
import { getMyRole } from '@/lib/supabase/visits'
import { tryCreateClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

/**
 * Marco común de /admin: navegación y puerta por rol. La protección real de los
 * datos está en la base (cada función rechaza a quien no es ADMIN); esto evita
 * mostrar pantallas vacías a quien no corresponde.
 */

const NAV: { href: string; label: string; icon: React.ElementType; exact?: boolean }[] = [
  { href: '/admin', label: 'Resumen', icon: LayoutDashboard, exact: true },
  { href: '/admin/cuentas', label: 'Cuentas', icon: Users },
  { href: '/admin/facturacion', label: 'Facturación', icon: CreditCard },
  { href: '/admin/indicadores', label: 'Indicadores', icon: LineChart },
  { href: '/admin/embudo', label: 'Embudo', icon: Filter },
  { href: '/admin/identidad', label: 'Identidad', icon: ShieldCheck },
  { href: '/admin/visitas', label: 'Visit', icon: MapPin },
]

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [state, setState] = useState<'loading' | 'ok' | 'denied'>('loading')
  const check = useCallback(async () => {
    // Con la migración aplicada, la base dice si el admin sigue activo (no suspendido ni de baja).
    // Sin ella, se usa el rol: las pantallas viejas de /admin siguen andando.
    const supabase = tryCreateClient() as unknown as { rpc: (fn: string) => Promise<{ data: unknown; error: unknown }> } | null
    const r = supabase ? await supabase.rpc('admin_is_active') : null
    if (r && !r.error) return setState(r.data === true ? 'ok' : 'denied')
    setState((await getMyRole()) === 'ADMIN' ? 'ok' : 'denied')
  }, [])
  useLoad(check)

  if (state === 'loading') {
    return <div role="status" className="flex min-h-[60vh] items-center justify-center"><Loader2 size={22} className="animate-spin text-slate-300" aria-label="Cargando" /></div>
  }
  if (state === 'denied') {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4 text-center">
        <div><Lock size={26} className="mx-auto text-slate-300" aria-hidden="true" /><p className="mt-2 text-sm text-slate-600">Solo para el equipo de VARA.</p></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4">
          <Link href="/admin" className="py-3 text-sm font-extrabold tracking-tight text-slate-900">VARA <span className="font-medium text-slate-400">admin</span></Link>
          <nav aria-label="Administración" className="-mb-px flex flex-1 gap-1 overflow-x-auto">
            {NAV.map(({ href, label, icon: Icon, exact }) => {
              const active = exact ? pathname === href : pathname.startsWith(href)
              return (
                <Link key={href} href={href} aria-current={active ? 'page' : undefined}
                  className={cn('flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-3 text-xs font-semibold',
                    active ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800')}>
                  <Icon size={14} aria-hidden="true" /> {label}
                </Link>
              )
            })}
          </nav>
        </div>
      </header>
      {children}
    </div>
  )
}
