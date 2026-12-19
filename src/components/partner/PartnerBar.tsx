'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { LogOut } from 'lucide-react'
import { VaraVisitLogo } from '@/components/ui/VaraVisitLogo'
import { tryCreateClient } from '@/lib/supabase/client'

/**
 * Barra del portal de Visit Partners.
 *
 * Los partners no usan el menú de quien compra o vende: es otra puerta del
 * producto, con otra cara. Esta barra es lo único que comparten con el resto de
 * la app, y solo lo necesario para saber dónde están y poder salir.
 *
 * Estado de la sesión en tres valores: «cargando» (undefined), «sin sesión» (null)
 * y «con sesión» (objeto). Antes arrancaba en «sin sesión», y mientras se
 * resolvía la consulta se veía un botón «Entrar» dentro del panel de alguien que
 * ya había entrado.
 */
type Who = { label: string } | null | undefined

export function PartnerBar() {
  const router = useRouter()
  const pathname = usePathname()
  const [who, setWho] = useState<Who>(undefined)

  useEffect(() => {
    const supabase = tryCreateClient()
    let alive = true
    const lookup = supabase
      ? supabase.auth.getUser().then(({ data }) => data.user)
      : Promise.resolve(null)
    lookup
      .then(user => { if (alive) setWho(user ? { label: user.email ?? 'Mi cuenta' } : null) })
      .catch(() => { /* si no se pudo consultar la sesión, no mostramos ni «Entrar» ni «Salir» */ })
    return () => { alive = false }
  }, [])

  async function logout() {
    await tryCreateClient()?.auth.signOut()
    try { localStorage.removeItem('vara_v3_comparables') } catch { /* sin almacenamiento */ }
    router.push('/partner/entrar')
    router.refresh()
  }

  // La pantalla de entrada ocupa todo: ahí la barra sobra.
  if (pathname === '/partner/entrar') return null

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/90 text-ink backdrop-blur">
      <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3 lg:px-6">
        <VaraVisitLogo size={30} tone="dark" href="/partner" />
        <span className="hidden rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-800 ring-1 ring-brand-100 sm:inline">Partners</span>

        <div className="ml-auto flex min-h-8 items-center gap-3">
          {who === undefined ? null : who ? (
            <>
              <span className="hidden max-w-[200px] truncate text-xs text-ink-soft sm:inline">{who.label}</span>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-ink-soft transition-colors hover:bg-brand-50 hover:text-brand-800 focus-visible:outline-2 focus-visible:outline-brand-500"
              >
                <LogOut size={13} aria-hidden="true" /> Salir
              </button>
            </>
          ) : (
            <Link
              href="/partner/entrar"
              className="rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-brand-800"
            >
              Entrar
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
