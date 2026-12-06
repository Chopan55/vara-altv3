'use client'
import { Suspense, useState } from 'react'
import Image from 'next/image'
import { LoopVideo } from '@/components/ui/LoopVideo'
import { useRouter, useSearchParams } from 'next/navigation'
import { AlertCircle, ArrowRight, CheckCircle2, Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react'
import { VaraMark } from '@/components/ui/VaraLogo'
import { isSupabaseConfigured, tryCreateClient } from '@/lib/supabase/client'
import { adminNext } from '@/lib/auth/adminAccess'
import { useLoad } from '@/hooks/useLoad'

/**
 * Ingreso propio del panel de administración. No crea cuentas: solo entra quien ya es del equipo.
 * Si la cuenta es válida pero no es admin, cierra la sesión y lo dice, así nadie queda adentro de
 * la app de clientes creyendo que entró al panel.
 */

function translate(raw: string): string {
  const m = raw.toLowerCase()
  if (m.includes('invalid login credentials')) return 'Mail o contraseña incorrectos.'
  if (m.includes('email not confirmed')) return 'Esa cuenta todavía no confirmó su mail.'
  if (m.includes('rate limit') || m.includes('too many')) return 'Demasiados intentos. Esperá un minuto.'
  return raw
}

async function isActiveAdmin(): Promise<boolean> {
  const supabase = tryCreateClient()
  if (!supabase) return false
  const rpc = supabase as unknown as { rpc: (fn: string) => Promise<{ data: unknown; error: unknown }> }
  const r = await rpc.rpc('admin_is_active')
  if (!r.error) return r.data === true
  const { data: s } = await supabase.auth.getSession()
  const uid = s.session?.user.id
  if (!uid) return false
  const { data } = await supabase.from('profiles').select('role').eq('id', uid).maybeSingle()
  return data?.role === 'ADMIN'
}

function Form() {
  const router = useRouter()
  const params = useSearchParams()
  const next = adminNext(params.get('next'))
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [mode, setMode] = useState<'login' | 'reset'>('login')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  // Si ya hay una sesión de admin abierta, no pide nada.
  useLoad(async () => {
    const supabase = tryCreateClient()
    const { data } = supabase ? await supabase.auth.getSession() : { data: { session: null } }
    if (data.session && (await isActiveAdmin())) router.replace(next)
  })

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const supabase = tryCreateClient()
    if (!supabase) { setError('La base todavía no está configurada.'); return }
    setBusy(true); setError(null)
    try {
      if (mode === 'reset') {
        const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/auth/callback?next=/auth/nueva-clave` })
        if (err) throw err
        setSent(true)
        return
      }
      const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
      if (err) throw err
      if (!(await isActiveAdmin())) {
        await supabase.auth.signOut()
        setError('Esta cuenta no tiene acceso al panel de administración.')
        return
      }
      router.replace(next)
      router.refresh()
    } catch (err) {
      setError(translate(err instanceof Error ? err.message : 'Algo salió mal.'))
    } finally {
      setBusy(false)
    }
  }

  const field = 'w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-3 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-brand-400 focus:bg-white/10 focus:ring-4 focus:ring-brand-500/20'

  if (sent) {
    return (
      <div className="text-center">
        <CheckCircle2 size={34} className="mx-auto text-emerald-400" aria-hidden="true" />
        <h1 className="mt-4 text-xl font-bold text-white">Revisá tu mail</h1>
        <p className="mt-2 text-sm text-slate-400">Si la cuenta existe, te mandamos un link para elegir una contraseña nueva.</p>
        <button type="button" onClick={() => { setSent(false); setMode('login') }} className="mt-6 text-sm font-medium text-brand-300 hover:text-brand-200">Volver a entrar</button>
      </div>
    )
  }

  return (
    <form onSubmit={submit} noValidate>
      <h1 className="text-xl font-bold text-white">{mode === 'login' ? 'Entrar al panel' : 'Recuperar contraseña'}</h1>
      <p className="mt-1.5 text-sm text-slate-400">{mode === 'login' ? 'Acceso solo para el equipo de VARA.' : 'Poné tu mail y te mandamos un link para elegir una nueva.'}</p>

      <div className="mt-6 space-y-3">
        <label className="block text-xs font-medium text-slate-300">Mail
          <input type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} className={`${field} mt-1.5`} placeholder="nombre@vara.com" />
        </label>
        {mode === 'login' && (
          <label className="block text-xs font-medium text-slate-300">Contraseña
            <span className="relative mt-1.5 block">
              <input type={show ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} className={`${field} pr-11`} />
              <button type="button" onClick={() => setShow(s => !s)} aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 hover:text-white">
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </span>
          </label>
        )}
      </div>

      {error && <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-red-400/20 bg-red-500/10 px-3 py-2.5 text-sm text-red-200"><AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />{error}</p>}

      <button type="submit" disabled={busy || !email.trim() || (mode === 'login' && !password)}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-500 disabled:opacity-50">
        {busy ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : null}
        {mode === 'login' ? 'Entrar' : 'Mandar link'} {!busy && <ArrowRight size={16} aria-hidden="true" />}
      </button>
      <button type="button" onClick={() => { setMode(m => (m === 'login' ? 'reset' : 'login')); setError(null) }} className="mt-4 block w-full text-center text-xs text-slate-400 hover:text-slate-200">
        {mode === 'login' ? 'Olvidé mi contraseña' : 'Volver a entrar'}
      </button>
    </form>
  )
}

export function AdminLogin() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-4 py-10">
      <Image src="/marketing/ia/login-admin.webp" alt="" fill sizes="100vw" preload className="pointer-events-none object-cover opacity-60" />
      <LoopVideo src="/marketing/video/fondo-admin.mp4" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-60" />
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[720px] -translate-x-1/2 rounded-full bg-brand-600/20 blur-3xl" />
      <div className="relative w-full max-w-[400px]">
        <div className="mb-7 flex items-center justify-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600"><VaraMark size={20} /></span>
          <span className="text-lg font-bold tracking-tight text-white">VARA <span className="font-medium text-slate-500">Admin</span></span>
        </div>
        <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-7 shadow-2xl backdrop-blur">
          {isSupabaseConfigured ? <Suspense fallback={null}><Form /></Suspense> : <p className="text-sm text-slate-300">La base todavía no está configurada.</p>}
        </div>
        <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-slate-500"><ShieldCheck size={13} aria-hidden="true" /> Zona restringida · solo para el equipo de VARA</p>
      </div>
    </div>
  )
}
