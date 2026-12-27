'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ArrowLeft, Briefcase, Check, KeyRound, ShieldCheck, Globe } from 'lucide-react'
import { profileProblem, sanitizeProfile, type ProfileForm } from '@/lib/profileEdit'
import { loadMyProfile, saveMyProfile, sendPasswordChangeEmail, type MyProfile } from '@/lib/supabase/profile'

const field = 'mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-base sm:text-sm text-slate-800'

export default function PerfilPage() {
  const [me, setMe] = useState<MyProfile | null>(null)
  const [form, setForm] = useState<ProfileForm>({ fullName: '', phone: '' })
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [problem, setProblem] = useState<string | null>(null)
  const [pwd, setPwd] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let alive = true
    void loadMyProfile().then(r => { if (!alive) return; setMe(r); if (r.status === 'ok') setForm(r.form) })
    return () => { alive = false }
  }, [attempt])

  const set = <K extends keyof ProfileForm>(k: K, v: ProfileForm[K]) => { setForm(p => ({ ...p, [k]: v })); setState('idle'); setProblem(null) }

  async function save() {
    const clean = sanitizeProfile(form)
    const p = profileProblem(clean)
    if (p) { setProblem(p); return }
    setState('saving')
    setState((await saveMyProfile(clean)) ? 'saved' : 'error')
  }

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <div className="max-w-2xl mx-auto px-4 py-6 pb-16">
        <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-800 text-sm mb-4"><ArrowLeft size={14} /> Volver al inicio</Link>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Mi perfil</h1>
        <p className="text-sm text-slate-500 mt-1">Tus datos de contacto. Los usamos para tratarte por tu nombre y para avisarte de tu operación.</p>

        {me === null && <p className="mt-8 text-sm text-slate-500">Cargando…</p>}
        {me?.status === 'signed_out' && (
          <p className="mt-8 rounded-2xl border border-slate-100 bg-white p-5 text-sm text-slate-600">
            Para ver tu perfil necesitás entrar a tu cuenta. <Link href="/login?next=/perfil" className="font-semibold text-brand-700 underline">Entrar</Link>.
          </p>
        )}
        {me?.status === 'unavailable' && (
          <p className="mt-8 rounded-2xl border border-amber-100 bg-amber-50 p-5 text-sm text-amber-800">
            No pudimos cargar tu perfil. <button type="button" onClick={() => { setMe(null); setAttempt(a => a + 1) }} className="font-semibold underline">Reintentar</button>
          </p>
        )}

        {me?.status === 'ok' && (
          <div className="mt-6 space-y-5">
            <section className="rounded-2xl border border-slate-100 bg-white p-5 space-y-4">
              <label className="block text-sm font-bold text-slate-900">Nombre y apellido
                <input className={field} value={form.fullName} maxLength={80} autoComplete="name" onChange={e => set('fullName', e.target.value)} />
              </label>
              <label className="block text-sm font-bold text-slate-900">Teléfono (opcional)
                <span className="block text-xs font-normal text-slate-500">Con código de área. Solo para contactarte por tu operación.</span>
                <input className={field} value={form.phone} maxLength={24} inputMode="tel" autoComplete="tel" onChange={e => set('phone', e.target.value)} />
              </label>
              <div>
                <p className="text-sm font-bold text-slate-900">Mail</p>
                <p className="mt-1 text-sm text-slate-700">{me.email}</p>
                <p className="text-xs text-slate-500">Es con el que entrás. Para cambiarlo, escribinos desde la ayuda.</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => void save()} disabled={state === 'saving'}
                  className="rounded-full bg-brand-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60">
                  {state === 'saving' ? 'Guardando…' : 'Guardar cambios'}
                </button>
                {state === 'saved' && <span role="status" className="inline-flex items-center gap-1 text-sm font-medium text-emerald-700"><Check size={16} /> Guardado</span>}
                {state === 'error' && <span role="alert" className="text-sm font-medium text-rose-700">No pudimos guardar. Probá de nuevo.</span>}
                {problem && <span role="alert" className="text-sm font-medium text-rose-700">{problem}</span>}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-100 bg-white p-5">
              <h2 className="text-sm font-bold text-slate-900">Tu cuenta</h2>
              <ul className="mt-3 divide-y divide-slate-100 text-sm">
                <li className="py-2.5">
                  <button type="button" disabled={pwd === 'sending'} onClick={async () => { setPwd('sending'); setPwd((await sendPasswordChangeEmail(me.email)) ? 'sent' : 'error') }}
                    className="inline-flex items-center gap-2 font-semibold text-slate-800 hover:text-brand-700 disabled:opacity-60">
                    <KeyRound size={16} className="text-slate-400" aria-hidden="true" /> Cambiar mi contraseña
                  </button>
                  {pwd === 'sent' && <p role="status" className="mt-1 text-xs text-emerald-700">Te mandamos un mail con el link para elegir una clave nueva. Si no llega, mirá en Spam.</p>}
                  {pwd === 'error' && <p role="alert" className="mt-1 text-xs text-rose-700">No pudimos enviar el mail. Probá de nuevo.</p>}
                </li>
                <li className="py-2.5"><Link href="/configuracion" className="inline-flex items-center gap-2 font-semibold text-slate-800 hover:text-brand-700"><Globe size={16} className="text-slate-400" aria-hidden="true" /> País y alertas por mail</Link></li>
                <li className="py-2.5"><Link href="/mi-situacion" className="inline-flex items-center gap-2 font-semibold text-slate-800 hover:text-brand-700"><Check size={16} className="text-slate-400" aria-hidden="true" /> Mi situación (para que el asistente te conozca)</Link></li>
                {me.role === 'PARTNER' && (
                  <li className="py-2.5"><Link href="/partner" className="inline-flex items-center gap-2 font-semibold text-slate-800 hover:text-brand-700"><Briefcase size={16} className="text-slate-400" aria-hidden="true" /> Mi portal de Visit Partner</Link></li>
                )}
                {me.role === 'ADMIN' && (
                  <li className="py-2.5"><Link href="/admin" className="inline-flex items-center gap-2 font-semibold text-slate-800 hover:text-brand-700"><ShieldCheck size={16} className="text-slate-400" aria-hidden="true" /> Panel de administración</Link></li>
                )}
              </ul>
            </section>
          </div>
        )}
      </div>
    </div>
  )
}
