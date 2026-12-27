'use client'
import { useCallback, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard, Users, CreditCard, LineChart, Filter, ShieldCheck, MapPin, Ticket, Mail, LogOut, ExternalLink, Lock,
} from 'lucide-react'
import { useLoad } from '@/hooks/useLoad'
import { getMyRole } from '@/lib/supabase/visits'
import { tryCreateClient } from '@/lib/supabase/client'
import { VaraMark } from '@/components/ui/VaraLogo'
import { ADMIN_LOGIN_PATH } from '@/lib/auth/adminAccess'
import { NightGlow } from '@/components/ui/NightGlow'
import { cn } from '@/lib/utils'

/**
 * Marco de /admin: su propia barra lateral y su propia puerta. No usa el menú de quien compra o vende
 * (AppShell lo deja pasar sin menú). Sin sesión manda a /admin/entrar; con sesión sin permiso avisa y
 * deja salir. La protección real de los datos está en la base: cada función rechaza a quien no es ADMIN.
 */

type NavItem = { href: string; label: string; icon: React.ElementType; exact?: boolean }
const NAV: { title: string; items: NavItem[] }[] = [
  {
    title: 'Producto',
    items: [
      { href: '/admin', label: 'Resumen', icon: LayoutDashboard, exact: true },
      { href: '/admin/indicadores', label: 'Indicadores', icon: LineChart },
      { href: '/admin/embudo', label: 'Embudo', icon: Filter },
    ],
  },
  {
    title: 'Gestión',
    items: [
      { href: '/admin/cuentas', label: 'Cuentas', icon: Users },
      { href: '/admin/facturacion', label: 'Facturación', icon: CreditCard },
      { href: '/admin/identidad', label: 'Identidad', icon: ShieldCheck },
      { href: '/admin/visitas', label: 'Visit', icon: MapPin },
      { href: '/admin/beta', label: 'Beta', icon: Ticket },
      { href: '/admin/mensajes', label: 'Mensajes', icon: Mail },
    ],
  },
]

type State = { status: 'loading' } | { status: 'ok'; email: string } | { status: 'denied'; email: string }

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [state, setState] = useState<State>({ status: 'loading' })
  const isEntry = pathname === ADMIN_LOGIN_PATH

  const check = useCallback(async () => {
    if (isEntry) return
    const supabase = tryCreateClient()
    const { data } = supabase ? await supabase.auth.getSession() : { data: { session: null } }
    const email = data.session?.user.email ?? ''
    if (!data.session) { router.replace(`${ADMIN_LOGIN_PATH}?next=${encodeURIComponent(pathname)}`); return }
    // Con la migración aplicada, la base dice si el admin sigue activo (no suspendido ni de baja).
    // Sin ella, se usa el rol: las pantallas viejas de /admin siguen andando.
    const rpc = supabase as unknown as { rpc: (fn: string) => Promise<{ data: unknown; error: unknown }> }
    const r = await rpc.rpc('admin_is_active')
    const ok = r && !r.error ? r.data === true : (await getMyRole()) === 'ADMIN'
    setState({ status: ok ? 'ok' : 'denied', email })
  }, [isEntry, pathname, router])
  useLoad(check)

  async function signOut() {
    await tryCreateClient()?.auth.signOut()
    router.replace(ADMIN_LOGIN_PATH)
  }

  // La pantalla de entrada no lleva la barra ni la puerta: es justamente donde se llega sin sesión.
  if (isEntry) return <>{children}</>

  if (state.status === 'loading') {
    return <div role="status" aria-label="Cargando" className="flex min-h-screen items-center justify-center bg-slate-50"><div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-slate-500" /></div>
  }

  if (state.status === 'denied') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
        <div className="w-full max-w-sm rounded-2xl bg-white p-7 text-center shadow-elevated">
          <Lock size={26} className="mx-auto text-slate-300" aria-hidden="true" />
          <h1 className="mt-3 text-lg font-bold text-slate-900">Sin acceso al panel</h1>
          <p className="mt-1.5 text-sm text-slate-500">{state.email ? `La cuenta ${state.email} no es del equipo de VARA.` : 'Esta cuenta no es del equipo de VARA.'}</p>
          <button type="button" onClick={() => void signOut()} className="mt-5 w-full rounded-full bg-brand-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800">Salir y entrar con otra cuenta</button>
          <Link href="/dashboard" className="mt-2 block text-xs text-slate-500 hover:text-slate-800">Volver a VARA</Link>
        </div>
      </div>
    )
  }

  const nav = (
    <nav aria-label="Administración" className="flex flex-1 flex-col gap-5 overflow-y-auto px-3 py-4">
      {NAV.map(g => (
        <div key={g.title}>
          <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">{g.title}</p>
          <ul className="space-y-0.5">
            {g.items.map(({ href, label, icon: Icon, exact }) => {
              const active = exact ? pathname === href : pathname.startsWith(href)
              return (
                <li key={href}>
                  <Link href={href} aria-current={active ? 'page' : undefined}
                    className={cn('flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors',
                      active ? 'bg-white/10 text-white' : 'text-slate-300 hover:bg-white/5 hover:text-white')}>
                    <Icon size={16} aria-hidden="true" className={active ? 'text-mint' : ''} /> {label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )

  return (
    <div className="min-h-screen bg-cream lg:flex">
      <aside className="on-night relative isolate hidden w-[232px] shrink-0 flex-col overflow-hidden bg-night lg:sticky lg:top-0 lg:flex lg:h-screen">
        <NightGlow soft />
        <Link href="/admin" className="flex items-center gap-2.5 px-5 pb-2 pt-5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/15"><VaraMark size={16} /></span>
          <span className="text-sm font-bold tracking-tight text-white">VARA <span className="font-medium text-mint">Admin</span></span>
        </Link>
        {nav}
        <div className="border-t border-white/10 p-3">
          <p className="truncate px-2.5 pb-2 text-xs text-slate-400" title={state.email}>{state.email}</p>
          <Link href="/dashboard" className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-slate-400 hover:bg-white/5 hover:text-slate-100"><ExternalLink size={15} aria-hidden="true" /> Ir a VARA</Link>
          <button type="button" onClick={() => void signOut()} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-slate-400 hover:bg-white/5 hover:text-slate-100"><LogOut size={15} aria-hidden="true" /> Salir</button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 border-b border-white/10 bg-night lg:hidden">
          <div className="flex items-center justify-between px-4 py-2.5">
            <span className="flex items-center gap-2 text-sm font-bold text-white"><VaraMark size={14} /> VARA <span className="font-medium text-mint">Admin</span></span>
            <button type="button" onClick={() => void signOut()} aria-label="Salir" className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10"><LogOut size={16} /></button>
          </div>
          <div className="flex gap-1 overflow-x-auto px-3 pb-2">
            {NAV.flatMap(g => g.items).map(({ href, label, exact }) => {
              const active = exact ? pathname === href : pathname.startsWith(href)
              return <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={cn('shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium', active ? 'bg-white/10 text-mint' : 'text-slate-300')}>{label}</Link>
            })}
          </div>
        </header>
        {children}
      </div>
    </div>
  )
}
