'use client'
import { useCallback, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { useLoad } from '@/hooks/useLoad'
import { tryCreateClient } from '@/lib/supabase/client'

/** Mensajes de «Hablá con una persona». La base solo se los muestra a un administrador activo. */
interface ContactRequest { id: string; name: string; email: string; message: string; created_at: string }

export default function AdminMensajesPage() {
  const [rows, setRows] = useState<ContactRequest[]>([])
  const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading')

  const load = useCallback(async () => {
    const supabase = tryCreateClient()
    const r = supabase ? await supabase.rpc('admin_contact_requests') : null
    if (!r || r.error) { setState('error'); return }
    setRows(r.data ?? [])
    setState('ok')
  }, [])

  useLoad(load)

  if (state === 'loading') {
    return <div role="status" className="flex min-h-[60vh] items-center justify-center"><Loader2 size={22} className="animate-spin text-slate-300" aria-label="Cargando" /></div>
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-8 sm:py-8">
      <h1 className="text-[26px] font-bold tracking-tight text-slate-900">Mensajes de contacto</h1>
      {state === 'error' ? (
        <p role="alert" className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">No pudimos cargar los mensajes.</p>
      ) : rows.length === 0 ? (
        <p className="mt-5 rounded-2xl border border-slate-200/70 bg-white p-5 text-center text-sm text-slate-500">Todavía no hay mensajes.</p>
      ) : (
        <ul className="mt-5 space-y-3">
          {rows.map(r => (
            <li key={r.id} className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-card">
              <p className="text-sm font-semibold text-slate-900">{r.name}</p>
              <a href={`mailto:${encodeURIComponent(r.email)}`} className="text-xs font-semibold text-brand-600">{r.email}</a>
              <p className="text-[11px] text-slate-400">{new Date(r.created_at).toLocaleString('es-AR')}</p>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-700">{r.message}</p>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
