'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Trash2 } from 'lucide-react'
import { tryCreateClient } from '@/lib/supabase/client'

/** Eliminar mi cuenta y mis datos. Pide email y contraseña a mano y avisa que no se puede deshacer. */
export function DeleteAccountCard() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [sure, setSure] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setError(null)
    try {
      const res = await fetch('/api/cuenta/eliminar', {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password, confirmed: sure }),
      })
      const data = await res.json().catch(() => ({})) as { ok?: boolean; error?: string }
      if (!res.ok || !data.ok) { setError(data.error ?? 'No pudimos eliminar la cuenta. Probá de nuevo.'); return }
      try { localStorage.clear() } catch { /* nada que limpiar */ }
      await tryCreateClient()?.auth.signOut().catch(() => undefined)
      router.replace('/?cuenta=eliminada')
    } catch {
      setError('No pudimos conectarnos. Probá de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section id="eliminar" className="mt-6 rounded-2xl border border-red-200 bg-white p-5">
      <h2 className="flex items-center gap-2 text-sm font-bold text-slate-800"><Trash2 size={15} className="text-red-600" aria-hidden="true" /> Eliminar mi cuenta y mis datos</h2>
      <p className="mt-1 text-sm text-slate-600">
        Borramos tu cuenta, tus operaciones, propiedades, documentos y fotos. <strong>No se puede deshacer.</strong>
        {' '}Si compartiste una operación tuya con otras personas, ellas dejan de verla. Si te compartieron una operación a vos, vos dejás de verla, pero para los demás sigue igual.
        {' '}Las invitaciones a la beta quedan registradas sin tu nombre ni tu email.
      </p>
      {!open ? (
        <button onClick={() => setOpen(true)} className="mt-3 rounded-xl border border-red-300 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50">Quiero eliminar mi cuenta</button>
      ) : (
        <form onSubmit={submit} className="mt-4 space-y-3">
          <label className="block text-sm font-semibold text-slate-800">Escribí tu email para confirmar
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="off" className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          </label>
          <label className="block text-sm font-semibold text-slate-800">Tu contraseña actual
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          </label>
          <label className="flex items-start gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={sure} onChange={e => setSure(e.target.checked)} className="mt-1" />
            <span>Entiendo que se borra todo y que no se puede recuperar.</span>
          </label>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={busy || !sure || !email || !password} className="inline-flex items-center gap-2 rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50">
              {busy && <Loader2 size={14} className="animate-spin" aria-hidden="true" />} Eliminar para siempre
            </button>
            <button type="button" onClick={() => { setOpen(false); setError(null) }} className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancelar</button>
          </div>
        </form>
      )}
    </section>
  )
}
