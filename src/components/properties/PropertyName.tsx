'use client'
import { useState } from 'react'
import { Pencil } from 'lucide-react'
import { NAME_MAX, renameProperty } from '@/lib/candidates/rename'
import type { UserProperty } from '@/lib/userProperties'

/** Nombre de la propiedad con un lápiz para cambiarlo por el que la persona quiera. */
export function PropertyName({ property, as: Heading = 'h3', className, onRenamed }: {
  property: Pick<UserProperty, 'id' | 'sourceUrl' | 'title'>
  as?: 'h1' | 'h3'
  className: string
  onRenamed: () => void | Promise<void>
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (draft === null || saving) return
    setSaving(true)
    setFailed(false)
    const ok = await renameProperty(property, draft)
    if (ok) {
      await onRenamed()
      setDraft(null)
    } else setFailed(true)
    setSaving(false)
  }

  if (draft === null) return (
    <div className="flex items-start gap-1.5">
      <Heading className={className}>{property.title}</Heading>
      <button type="button" onClick={() => { setFailed(false); setDraft(property.title) }}
        aria-label={`Cambiar el nombre de ${property.title}`} title="Cambiar el nombre"
        className="flex-shrink-0 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
        <Pencil size={14} aria-hidden="true" />
      </button>
    </div>
  )

  return (
    <form onSubmit={save} className="space-y-2">
      <input autoFocus value={draft} maxLength={NAME_MAX} onChange={e => setDraft(e.target.value)}
        onKeyDown={e => { if (e.key === 'Escape') setDraft(null) }}
        aria-label="Nombre de la propiedad"
        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-brand-400 focus:outline-none" />
      <div className="flex gap-2">
        <button type="submit" disabled={saving || !draft.trim()}
          className="rounded-full bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40">
          {saving ? 'Guardando…' : 'Guardar'}
        </button>
        <button type="button" disabled={saving} onClick={() => setDraft(null)}
          className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700">
          Cancelar
        </button>
      </div>
      {failed && <p role="alert" className="text-xs text-rose-700">No pudimos guardar el nombre. Prueba de nuevo.</p>}
    </form>
  )
}
