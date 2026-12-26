'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react'
import { redeemInvite } from '@/lib/supabase/beta'
import { hasSession } from '@/lib/supabase/visits'
import { accountUrl } from '@/lib/auth/entryJourney'
import { BETA_CODE_KEY, INVITE_CODE_RE, REDEEM_MESSAGES } from '@/lib/beta/rules'

/**
 * Paso posterior al registro: usa la invitación guardada en este navegador.
 * Si el mail de confirmación se abrió en otro dispositivo, la persona puede pegar el código o el link.
 */
export default function RedeemPage() {
  const router = useRouter()
  const [state, setState] = useState<'loading' | 'ask' | 'error' | 'ok'>('loading')
  const [message, setMessage] = useState('')
  const [manual, setManual] = useState('')
  const [busy, setBusy] = useState(false)

  async function run(raw: string) {
    const code = (raw.trim().match(/[0-9a-f]{32}/i)?.[0] ?? '').toLowerCase()
    if (!INVITE_CODE_RE.test(code)) { setMessage(REDEEM_MESSAGES.INVALID); setState('ask'); return }
    setBusy(true)
    const r = await redeemInvite(code)
    setBusy(false)
    const reason = r.error === 'NOT_READY' ? 'NOT_READY' : r.error ? 'FAILED' : r.data?.ok ? null : (r.data?.reason ?? 'FAILED')
    if (!reason) {
      try { localStorage.removeItem(BETA_CODE_KEY) } catch { /* nada que limpiar */ }
      setState('ok')
      setTimeout(() => router.replace('/dashboard'), 1600)
      return
    }
    if (reason === 'ALREADY_MEMBER') { try { localStorage.removeItem(BETA_CODE_KEY) } catch { /* ok */ } }
    setMessage(REDEEM_MESSAGES[reason] ?? REDEEM_MESSAGES.FAILED)
    setState(reason === 'INVALID' ? 'ask' : 'error')
  }

  useEffect(() => {
    let alive = true
    ;(async () => {
      if (!(await hasSession())) { router.replace(accountUrl('/beta/canjear', 'signup')); return }
      let saved = ''
      try { saved = localStorage.getItem(BETA_CODE_KEY) ?? '' } catch { /* sin almacenamiento */ }
      if (!alive) return
      if (saved) await run(saved); else setState('ask')
    })()
    return () => { alive = false }
    // run no cambia entre renders relevantes; el efecto corre una sola vez al abrir la pantalla.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router])

  return (
    <main className="flex min-h-[70vh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-slate-200/70 bg-white p-7 text-center shadow-card">
        {state === 'loading' && <p role="status" className="flex items-center justify-center gap-2 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" aria-hidden="true" /> Activando tu invitación…</p>}
        {state === 'ok' && (
          <div role="status">
            <CheckCircle2 size={30} className="mx-auto text-ok" aria-hidden="true" />
            <h1 className="mt-3 text-xl font-extrabold text-slate-900">¡Listo! Ya sos parte de la beta</h1>
            <p className="mt-2 text-sm text-slate-600">Te llevamos a tu panel.</p>
          </div>
        )}
        {state === 'error' && (
          <>
            <AlertTriangle size={28} className="mx-auto text-amber-500" aria-hidden="true" />
            <h1 className="mt-3 text-lg font-extrabold text-slate-900">No pudimos usar la invitación</h1>
            <p role="alert" className="mt-2 text-sm text-slate-600">{message}</p>
            <Link href="/dashboard" className="mt-5 inline-block text-sm font-semibold text-brand-700 hover:underline">Ir a VARA</Link>
          </>
        )}
        {state === 'ask' && (
          <form onSubmit={e => { e.preventDefault(); void run(manual) }}>
            <h1 className="text-lg font-extrabold text-slate-900">Pegá tu invitación</h1>
            <p className="mt-2 text-sm text-slate-600">Pegá el link o el código que te mandaron.</p>
            <label htmlFor="beta-code" className="sr-only">Link o código de la invitación</label>
            <input id="beta-code" value={manual} onChange={e => setManual(e.target.value)} autoComplete="off" spellCheck={false}
              className="mt-4 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-200" />
            {message && <p role="alert" className="mt-2 text-sm text-amber-700">{message}</p>}
            <button type="submit" disabled={busy || !manual.trim()}
              className="mt-4 w-full rounded-full bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-50">
              {busy ? 'Validando…' : 'Usar invitación'}
            </button>
          </form>
        )}
      </div>
    </main>
  )
}
