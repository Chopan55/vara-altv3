'use client'
import Link from 'next/link'
import { useState } from 'react'
import { useBrowserState } from '@/hooks/useHydrated'
import { ArrowLeft, Trash2, UserPlus, Home } from 'lucide-react'
import { EmptyState } from '@/components/ui/EmptyState'
import { useSellOperation } from '@/hooks/useSellOperation'
import { newOperationHref } from '@/lib/newOperation'
import { LEAD_SOURCES, LEAD_STATUSES, addLead, leadCounts, loadLeads, removeLead, setLeadStatus, type Lead, type LeadStatus } from '@/lib/sellerLeads'
import { markJourneyStepDone } from '@/hooks/useGuidedJourney'
import { SellerActivityReport } from '@/components/properties/SellerActivityReport'
import { leadNextStep } from '@/lib/propertyJourneyTools'

const field = 'mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-base sm:text-sm text-slate-800'

export default function InteresadosPage() {
  const { op, loaded } = useSellOperation()
  // Los interesados viven en este navegador, por operación.
  const [leads, setLeads] = useBrowserState<Lead[]>(() => (op ? loadLeads(op.id) : []), [], op?.id ?? null)
  const [name, setName] = useState('')
  const [source, setSource] = useState<string>(LEAD_SOURCES[0])
  const [note, setNote] = useState('')


  const counts = leadCounts(leads)

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <div className="max-w-3xl mx-auto px-4 lg:px-6 py-6">
        <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-800 text-sm mb-4"><ArrowLeft size={14} /> Volver al inicio</Link>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Interesados</h1>
        <p className="text-sm text-slate-500 mt-1">Anotá quién consultó, de dónde vino y en qué etapa está. Solo lo necesario, sin planillas.</p>

        {loaded && !op && (
          <EmptyState
            className="mt-6"
            icon={Home}
            title="Primero necesitás una venta en VARA"
            description="Los interesados se anotan dentro de cada venta, para saber quién consultó y en qué etapa está."
            primary={{ label: 'Empezar una venta', href: newOperationHref() }}
          />
        )}

        {op && (
          <>
            <p className="mt-5 text-sm text-slate-700">
              <span className="font-semibold">{counts.inquiries}</span> {counts.inquiries === 1 ? 'consulta' : 'consultas'} · <span className="font-semibold">{counts.visits}</span> {counts.visits === 1 ? 'visita' : 'visitas'} · <span className="font-semibold">{counts.offers}</span> {counts.offers === 1 ? 'oferta' : 'ofertas'}
            </p>
            <p className="mt-1 text-xs text-slate-500">Estos números te sirven para cargar el <Link href="/precio-venta" className="underline">seguimiento de tu publicación</Link>.</p>

            <SellerActivityReport leads={leads} />

            <form data-tour="sell-leads" className="mt-5 grid gap-4 rounded-2xl border border-slate-100 bg-white p-5 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); setLeads(addLead(op.id, { name, source, note })); markJourneyStepDone('sell-leads'); setName(''); setNote('') }}>
              <label className="text-sm font-medium text-slate-700">Nombre<input className={field} value={name} maxLength={80} onChange={e => setName(e.target.value)} /></label>
              <label className="text-sm font-medium text-slate-700">Cómo llegó
                <select className={field} value={source} onChange={e => setSource(e.target.value)}>{LEAD_SOURCES.map(s => <option key={s}>{s}</option>)}</select>
              </label>
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">Nota (opcional)<input className={field} value={note} maxLength={300} onChange={e => setNote(e.target.value)} placeholder="Qué preguntó, qué le interesa…" /></label>
              <button type="submit" disabled={!name.trim()} className="rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40 sm:col-span-2 sm:w-fit">Agregar</button>
            </form>

            {leads.length === 0 ? (
              <EmptyState
                className="mt-6"
                icon={UserPlus}
                title="Todavía no anotaste a nadie"
                description="Cuando alguien consulte por tu propiedad, anotalo arriba con su nombre y de dónde vino. Acá lo vas a ver con su etapa."
              />
            ) : (
              <ul className="mt-6 space-y-3">
                {leads.map(l => (
                  <li key={l.id} className={`rounded-2xl border border-slate-100 bg-white p-4 ${l.status === 'DISCARDED' ? 'opacity-60' : ''}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-800">{l.name} <span className="font-normal text-slate-400">· {l.source}</span></p>
                        {l.note && <p className="mt-1 text-xs text-slate-500">{l.note}</p>}
                      </div>
                      <button type="button" aria-label={`Quitar a ${l.name}`} onClick={() => setLeads(removeLead(op.id, l.id))} className="text-slate-300 hover:text-rose-500"><Trash2 size={14} /></button>
                    </div>
                    {leadNextStep(l.status) && (
                      <details className="mt-3 rounded-xl bg-slate-50 p-3">
                        <summary className="cursor-pointer text-xs font-semibold text-slate-700">Siguiente paso sugerido</summary>
                        <p className="mt-2 text-sm font-semibold">{leadNextStep(l.status)?.action}</p>
                        <p className="mt-1 text-sm text-slate-600">{leadNextStep(l.status)?.draft}</p>
                        <p className="mt-2 text-xs text-slate-500">Adaptá el mensaje antes de enviarlo. VARA no lo envía automáticamente.</p>
                      </details>
                    )}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {LEAD_STATUSES.map(s => (
                        <button key={s.id} type="button" aria-pressed={l.status === s.id} onClick={() => setLeads(setLeadStatus(op.id, l.id, s.id as LeadStatus))}
                          className={`rounded-full border px-3 py-1 text-xs font-semibold ${l.status === s.id ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-600'}`}>{s.label}</button>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-6 text-xs text-slate-400">Por ahora esta lista se guarda solo en este dispositivo y no se sincroniza con tu cuenta. Usala con cuidado: son datos de personas.</p>
          </>
        )}
      </div>
    </div>
  )
}
