'use client'

import { useState } from 'react'
import { commercialKit } from '@/lib/propertyJourneyTools'
import type { PublishForm } from './model'

export function CommercialKit({ form }: { form: PublishForm }) {
  const kit = commercialKit(form)
  const [selected, setSelected] = useState<'instagram' | 'whatsapp' | 'reel'>('instagram')
  const [edits, setEdits] = useState<Partial<typeof kit>>({})
  const [status, setStatus] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(edits[selected] ?? kit[selected])
      setStatus('Texto copiado.')
    } catch { setStatus('No pudimos copiar. Seleccioná el texto para copiarlo manualmente.') }
  }
  return (
    <details className="rounded-2xl border border-slate-200 bg-white p-5">
      <summary className="cursor-pointer font-semibold text-slate-900">Kit comercial para compartir</summary>
      <p className="mt-2 text-sm text-slate-600">Prepará y editá textos antes de compartir. La dirección exacta se omite de la ubicación por defecto. Revisá también el título y la descripción.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {([['instagram', 'Instagram'], ['whatsapp', 'WhatsApp'], ['reel', 'Guion de video']] as const).map(([id, label]) =>
          <button type="button" key={id} aria-pressed={selected === id} onClick={() => { setSelected(id); setStatus('') }}
            className={`rounded-lg border px-3 py-2 text-sm ${selected === id ? 'border-brand-600 bg-brand-50' : 'border-slate-200'}`}>{label}</button>)}
      </div>
      <textarea aria-label="Texto comercial editable" rows={8} value={edits[selected] ?? kit[selected]}
        onChange={e => { setEdits(old => ({ ...old, [selected]: e.target.value })); setStatus('') }}
        className="mt-3 w-full rounded-xl border border-slate-200 p-3 text-sm" />
      <div className="mt-2 flex flex-wrap gap-3">
        <button type="button" onClick={() => void copy()} className="rounded-full bg-brand-700 px-4 py-2 text-sm font-semibold text-white">Copiar texto</button>
        <button type="button" onClick={() => { setEdits(old => ({ ...old, [selected]: undefined })); setStatus('Texto actualizado desde los datos del aviso.') }} className="text-sm underline">Restablecer</button>
      </div>
      <p role="status" className="mt-2 text-xs text-slate-600">{status}</p>
    </details>
  )
}
