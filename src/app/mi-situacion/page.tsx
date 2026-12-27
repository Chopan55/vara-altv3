'use client'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check } from 'lucide-react'
import { useVaraState } from '@/hooks/useVaraState'
import { EMPTY_CONTEXT, GUSTOS, LIMITS, MOTIVOS, URGENCIAS, type ClientContext } from '@/lib/clientContext'
import { loadClientContext, saveClientContext } from '@/lib/supabase/clientContext'

const area = 'mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-base sm:text-sm text-slate-800'
const chip = (on: boolean) =>
  `rounded-full border px-3 py-1.5 text-sm font-medium ${on ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-600'}`

type Phase = 'loading' | 'ready' | 'signed_out' | 'unavailable' | 'no_operation'

export default function MiSituacionPage() {
  const vara = useVaraState()
  const operationId = vara.operationId
  const [loadedPhase, setPhase] = useState<Phase>('loading')
  // Sin operación no hay nada que cargar: se deduce, no se guarda en el estado.
  const phase: Phase = !vara.loaded ? 'loading' : !operationId ? 'no_operation' : loadedPhase
  const [c, setC] = useState<ClientContext>(EMPTY_CONTEXT)
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')

  useEffect(() => {
    if (!operationId) return
    let alive = true
    void loadClientContext(operationId).then(r => {
      if (!alive) return
      if (r.status === 'ok') { setC(r.context ?? EMPTY_CONTEXT); setPhase('ready') } else setPhase(r.status)
    })
    return () => { alive = false }
  }, [operationId])

  const activeOp = useRef(operationId)
  useEffect(() => { activeOp.current = operationId }, [operationId])

  const set = <K extends keyof ClientContext>(k: K, v: ClientContext[K]) => { setC(p => ({ ...p, [k]: v })); setState('idle') }
  const toggleGusto = (id: string) => set('gustos', c.gustos.includes(id) ? c.gustos.filter(g => g !== id) : [...c.gustos, id])

  async function save() {
    const forOperation = operationId
    setState('saving')
    const ok = await saveClientContext(forOperation, c)
    // Si mientras guardaba cambió de operación, el resultado no corresponde a lo que está viendo.
    if (activeOp.current === forOperation) setState(ok ? 'saved' : 'error')
  }

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <div className="max-w-3xl mx-auto px-4 lg:px-6 py-6 pb-16">
        <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-800 text-sm mb-4"><ArrowLeft size={14} /> Volver al inicio</Link>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Mi situación</h1>
        <p className="text-sm text-slate-500 mt-1">
          Contanos un poco de vos y de lo que necesitás. Así el asistente de VARA te aconseja pensando en tu caso y no en uno genérico.
          Todo es opcional: completá solo lo que quieras. Lo ves vos y lo usa el asistente de VARA para responderte (a través del proveedor de inteligencia artificial que lo hace funcionar); no lo ven otras personas ni se publica.
        </p>

        {phase === 'loading' && <p className="mt-8 text-sm text-slate-500">Cargando…</p>}
        {phase === 'no_operation' && (
          <p className="mt-8 rounded-2xl border border-slate-100 bg-white p-5 text-sm text-slate-600">
            Primero necesitás una operación. <Link href="/dashboard" className="font-semibold text-brand-700 underline">Ir al inicio</Link>.
          </p>
        )}
        {phase === 'signed_out' && (
          <p className="mt-8 rounded-2xl border border-slate-100 bg-white p-5 text-sm text-slate-600">
            Para guardar tu situación necesitás tener tu cuenta. <Link href="/login" className="font-semibold text-brand-700 underline">Entrar</Link>.
          </p>
        )}
        {phase === 'unavailable' && (
          <p className="mt-8 rounded-2xl border border-amber-100 bg-amber-50 p-5 text-sm text-amber-800">
            Todavía no podemos guardar esta información. Probá de nuevo más tarde.
          </p>
        )}

        {phase === 'ready' && (
          <div className="mt-6 space-y-5">
            <section className="rounded-2xl border border-slate-100 bg-white p-5">
              <h2 className="text-sm font-bold text-slate-900">¿Por qué estás haciendo esta operación?</h2>
              <p className="text-xs text-slate-500 mt-0.5">Cada caso es distinto y el consejo cambia según el motivo.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {MOTIVOS.map(m => (
                  <button key={m.id} type="button" aria-pressed={c.motivo === m.id} onClick={() => set('motivo', c.motivo === m.id ? null : m.id)} className={chip(c.motivo === m.id)}>{m.label}</button>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-100 bg-white p-5 space-y-4">
              <label className="block text-sm font-bold text-slate-900">¿Qué es lo que más te preocupa o te está costando?
                <span className="block text-xs font-normal text-slate-500">Por ejemplo: los papeles, el precio, los tiempos, no saber en quién confiar.</span>
                <textarea className={area} rows={3} maxLength={LIMITS.dolor} value={c.dolor} onChange={e => set('dolor', e.target.value)} />
              </label>
              <label className="block text-sm font-bold text-slate-900">¿Cómo sería que esto salga bien?
                <span className="block text-xs font-normal text-slate-500">Lo que querés lograr, con tus palabras.</span>
                <textarea className={area} rows={3} maxLength={LIMITS.objetivo} value={c.objetivo} onChange={e => set('objetivo', e.target.value)} />
              </label>
              <label className="block text-sm font-bold text-slate-900">¿Quiénes van a vivir ahí o participan de la decisión?
                <span className="block text-xs font-normal text-slate-500">Pareja, hijos, mascotas, alguien que necesita cuidados especiales, hermanos si es una herencia…</span>
                <textarea className={area} rows={2} maxLength={LIMITS.familia} value={c.familia} onChange={e => set('familia', e.target.value)} />
              </label>
            </section>

            <section className="rounded-2xl border border-slate-100 bg-white p-5">
              <h2 className="text-sm font-bold text-slate-900">¿Qué tan urgente es?</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {URGENCIAS.map(u => (
                  <button key={u.id} type="button" aria-pressed={c.urgencia === u.id} onClick={() => set('urgencia', c.urgencia === u.id ? null : u.id)} className={chip(c.urgencia === u.id)}>{u.label}</button>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-100 bg-white p-5">
              <h2 className="text-sm font-bold text-slate-900">¿Qué te importa de la propiedad?</h2>
              <p className="text-xs text-slate-500 mt-0.5">Marcá lo que sume. Ayuda a mirar los detalles que de verdad te importan.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {GUSTOS.map(g => (
                  <button key={g.id} type="button" aria-pressed={c.gustos.includes(g.id)} onClick={() => toggleGusto(g.id)} className={chip(c.gustos.includes(g.id))}>{g.label}</button>
                ))}
              </div>
              <label className="mt-4 block text-sm font-bold text-slate-900">Algo más que quieras contarnos
                <textarea className={area} rows={2} maxLength={LIMITS.notas} value={c.notas} onChange={e => set('notas', e.target.value)} />
              </label>
            </section>

            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => void save()} disabled={state === 'saving'}
                className="rounded-full bg-brand-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60">
                {state === 'saving' ? 'Guardando…' : 'Guardar'}
              </button>
              {state === 'saved' && <span role="status" className="inline-flex items-center gap-1 text-sm font-medium text-emerald-700"><Check size={16} /> Guardado. Tu asistente ya lo tiene en cuenta.</span>}
              {state === 'error' && <span role="alert" className="text-sm font-medium text-rose-700">No pudimos guardar. Probá de nuevo.</span>}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
