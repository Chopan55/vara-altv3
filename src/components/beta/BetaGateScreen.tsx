import Link from 'next/link'
import { KeyRound, Lock } from 'lucide-react'
import { VaraLogo } from '@/components/ui/VaraLogo'

/** Cuenta nueva sin invitación mientras la beta exige invitación: se explica y se ofrece el siguiente paso. */
export const BETA_GATE_ALLOWED = ['/beta', '/planes', '/como-usar', '/analizar', '/compartido', '/compartida', '/invitacion', '/vara-visit/postular', '/vara-visit/partners', '/auth', '/login'] as const

export function isBetaGateAllowed(pathname: string): boolean {
  return BETA_GATE_ALLOWED.some(p => pathname === p || pathname.startsWith(p + '/'))
}

export function BetaGateScreen() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-brand-50 to-white px-5 py-10">
      <VaraLogo size={28} />
      <div className="mt-8 w-full max-w-md rounded-3xl border border-slate-200/70 bg-white p-7 text-center shadow-card">
        <Lock size={26} className="mx-auto text-brand-600" aria-hidden="true" />
        <h1 className="mt-3 text-xl font-extrabold text-slate-900">VARA está en beta privada</h1>
        <p className="mt-2 text-sm text-slate-600">
          Por ahora se entra con invitación. Si alguien te mandó un enlace o un código, usalo acá. Si no, pedíselo a quien te recomendó VARA.
        </p>
        <Link href="/beta/canjear" className="mt-5 inline-flex items-center justify-center gap-2 rounded-full bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800">
          <KeyRound size={15} aria-hidden="true" /> Tengo una invitación
        </Link>
        <p className="mt-4 text-xs text-slate-500">Mientras tanto, <Link href="/analizar" className="font-semibold text-brand-700 hover:underline">analizar un aviso es gratis y sin cuenta</Link>.</p>
      </div>
    </main>
  )
}
