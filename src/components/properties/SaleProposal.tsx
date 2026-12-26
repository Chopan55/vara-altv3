'use client'

import { useState } from 'react'
import type { PricingPlan } from '@/lib/sellPricing'
import { saleProposal } from '@/lib/propertyJourneyTools'

export function SaleProposal({ plan, province }: { plan: PricingPlan; province: string }) {
  const [edit, setEdit] = useState<string | null>(null)
  const [status, setStatus] = useState('')
  const value = edit ?? saleProposal(plan, province)
  async function copy() {
    try { await navigator.clipboard.writeText(value); setStatus('Propuesta copiada.') }
    catch { setStatus('Seleccioná el texto para copiarlo manualmente.') }
  }
  return (
    <details className="mt-4 rounded-2xl border border-slate-200 bg-white p-5">
      <summary className="cursor-pointer font-semibold text-slate-900">Preparar propuesta de venta</summary>
      <p className="mt-2 text-sm text-slate-600">Editá esta orientación antes de compartirla. Si cambiás la referencia de precio, restablecé el texto para actualizarlo.</p>
      <textarea aria-label="Propuesta de venta editable" rows={12} value={value} onChange={e => { setEdit(e.target.value); setStatus('') }} className="mt-3 w-full rounded-xl border border-slate-200 p-3 text-sm" />
      <div className="mt-2 flex gap-3">
        <button type="button" onClick={() => void copy()} className="rounded-full bg-brand-700 px-4 py-2 text-sm font-semibold text-white">Copiar propuesta</button>
        <button type="button" onClick={() => { setEdit(null); setStatus('Propuesta actualizada.') }} className="text-sm underline">Restablecer</button>
      </div>
      <p role="status" className="mt-2 text-xs">{status}</p>
    </details>
  )
}
