'use client'

import { useState } from 'react'
import type { Lead } from '@/lib/sellerLeads'
import { sellerActivity } from '@/lib/propertyJourneyTools'

export function SellerActivityReport({ leads }: { leads: Lead[] }) {
  const counts = sellerActivity(leads)
  const [status, setStatus] = useState('')
  const report = [
    'Resumen de actividad de tu venta',
    `Consultas registradas: ${counts.inquiries}`,
    `Interesados en etapa de visita u oferta: ${counts.visits}`,
    `Ofertas registradas: ${counts.offers}`,
    `Interesados activos: ${counts.active}`,
    'Fuente: lista de interesados de este dispositivo. Las etapas no equivalen a visitas realizadas verificadas.',
    counts.inquiries === 0 ? 'Próximo paso: registrá las consultas que recibas.' :
      counts.offers > 0 ? 'Próximo paso: revisá las condiciones de las ofertas por escrito.' :
      'Próximo paso: pedí devoluciones y revisá las dudas pendientes.',
  ].join('\n')
  async function copy() {
    try { await navigator.clipboard.writeText(report); setStatus('Resumen copiado.') }
    catch { setStatus('Seleccioná el texto para copiarlo manualmente.') }
  }
  return (
    <details className="mt-5 rounded-2xl border border-slate-200 bg-white p-5">
      <summary className="cursor-pointer font-semibold text-slate-900">Informe de actividad</summary>
      <p className="mt-2 text-xs text-slate-600">Resumen de los registros de este dispositivo. No incluye nombres ni notas personales.</p>
      <pre className="mt-3 whitespace-pre-wrap rounded-xl bg-slate-50 p-3 font-sans text-sm">{report}</pre>
      <button type="button" onClick={() => void copy()} className="mt-3 rounded-full bg-brand-700 px-4 py-2 text-sm font-semibold text-white">Copiar informe</button>
      <p role="status" className="mt-2 text-xs">{status}</p>
    </details>
  )
}
