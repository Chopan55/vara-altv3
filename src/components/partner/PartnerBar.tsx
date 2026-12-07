'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { LogOut } from 'lucide-react'
import { VaraVisitLogo } from '@/components/ui/VaraVisitLogo'
import { tryCreateClient } from '@/lib/supabase/client'
import { getSessionUser } from '@/lib/supabase/sessionUser'

/**
 * Barra del portal de Visit Partners.
 *
 * Los partners no usan el menú de quien compra o vende: es otra puerta del
 * producto, con otra cara. Esta barra es lo único que comparten con el resto de
 * la app, y solo lo necesario para saber dónde están y poder salir.
 */
export function PartnerBar() {
  const router = useRouter()
  const pathname = usePathname()
  const [email, setEmail] = useState<string | null>(null)

  useEffect(() => {
    const supabase = tryCreateClient()
    if (!supabase) return
    getSessionUser(supabase).then(({ data }) => setEmail(data.user?.email ?? null))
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
    <header className="sticky top-0 z-30 border-b border-white/10 bg-brand-950/95 text-white backdrop-blur">
      <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3 lg:px-6">
        <VaraVisitLogo size={30} tone="light" href="/partner" />
        <span className="hidden rounded-full bg-emerald-400/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-200 ring-1 ring-emerald-300/20 sm:inline">Partners</span>

        <div className="ml-auto flex items-center gap-3">
          {email ? (
            <>
              <span className="hidden max-w-[200px] truncate text-xs text-slate-300 sm:inline">{email}</span>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-brand-500"
              >
                <LogOut size={13} aria-hidden="true" /> Salir
              </button>
            </>
          ) : (
            <Link
              href="/partner/entrar"
              className="rounded-lg bg-amber-300 px-3 py-1.5 text-xs font-bold text-brand-950 transition-colors hover:bg-amber-200"
            >
              Entrar
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
