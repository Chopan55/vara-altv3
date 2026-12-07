'use client'
import Link from 'next/link'
import { useState, useEffect, useCallback } from 'react'
import { useBrowserValue } from '@/hooks/useHydrated'
import { MX_PROVINCES } from '@/data/regulations/mx'
import { participantRoleLabel, participantRoleLabels } from '@/lib/participants/roles'
import { ArrowLeft, CheckCircle2, ExternalLink, Info, MessageSquare, Phone, Mail, Users, Plus, X, Loader2, ScrollText, Scale, Ruler, House, ClipboardList, Landmark, UserRound, type LucideIcon } from 'lucide-react'
import { Glyph } from '@/components/ui/Glyph'
import { useOperations } from '@/hooks/useOperations'
import type { Transaction, CountryCode } from '@/types'
import { getProfessionalLabel } from '@/lib/utils'
import { useJurisdiction } from '@/hooks/useJurisdiction'
import { tryCreateClient } from '@/lib/supabase/client'
import type { ParticipantRoleDb } from '@/lib/supabase/types'
import { markJourneyStepDone } from '@/hooks/useGuidedJourney'
import { getSessionUser } from '@/lib/supabase/sessionUser'

interface Participant {
  id: string
  name: string
  role: ParticipantRoleDb
  email?: string
  phone?: string
  notes?: string
}


function useParticipants(operationId: string | null) {
  const [people, setPeople] = useState<Participant[]>([])
  const [userId, setUserId] = useState<string | null>(null)

  useEffect(() => {
    const supabase = tryCreateClient()
    if (!supabase) return
    let alive = true
    void getSessionUser(supabase).then(({ data }) => { if (alive) setUserId(data.user?.id ?? null) })
    return () => { alive = false }
  }, [])

  const reload = useCallback(() => {
    if (!operationId) return
    const supabase = tryCreateClient()
    if (!supabase) return
    void supabase
      .from('operation_participants')
      .select('id, name, role, email, phone, notes')
      .eq('operation_id', operationId)
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        if (data) setPeople(data.map(r => ({
          id: r.id, name: r.name, role: r.role,
          email: r.email ?? undefined, phone: r.phone ?? undefined, notes: r.notes ?? undefined,
        })))
      })
  }, [operationId])

  useEffect(() => { reload() }, [reload])

  const addParticipant = useCallback(async (
    name: string, role: ParticipantRoleDb, phone?: string, email?: string, notes?: string
  ): Promise<boolean> => {
    if (!operationId || !userId) return false
    const supabase = tryCreateClient()
    if (!supabase) return false
    const { error } = await supabase.from('operation_participants').insert({
      operation_id: operationId, user_id: userId,
      name, role, phone: phone || null, email: email || null, notes: notes || null,
    })
    if (!error) { markJourneyStepDone('buy-notary', 'sell-notary'); reload(); return true }
    return false
  }, [operationId, userId, reload])

  const removeParticipant = useCallback(async (id: string) => {
    const supabase = tryCreateClient()
    if (!supabase) return
    await supabase.from('operation_participants').delete().eq('id', id)
    setPeople(prev => prev.filter(p => p.id !== id))
  }, [])

  return { people, addParticipant, removeParticipant }
}

const specialtyIcon: Record<string, LucideIcon> = {
  ESCRIBANO: ScrollText, ABOGADO: Scale, AGRIMENSOR: Ruler, TASADOR: House, GESTOR: ClipboardList, REGISTRO: Landmark,
}

/**
 * Qué especialidad necesita LA OPERACION DEL USUARIO.
 *
 * Antes esto leia `mockTransaction`: la pantalla decia "tu operacion necesita
 * un escribano" derivandolo de una casa inventada en Pilar. Se veia
 * personalizada y no lo era (P0-1 de VARA_ALT_MASTER_AUDIT.md).
 *
 * Sin operacion devuelve vacio y la seccion no se muestra. Es preferible no
 * decir nada a decir algo que no es de esta persona.
 */
function getOperationNeeds(txn: Transaction | null): string[] {
  if (!txn) return []
  const allTasks = txn.stages.flatMap(s => s.tasks ?? [])
  const docs = txn.documents ?? []
  const needs: string[] = []
  if (docs.some(d => d.category === 'ESCRITURA' && d.status === 'PENDING')
      || allTasks.some(t => t.status === 'BLOCKED')) needs.push('ESCRIBANO')
  if (docs.some(d => d.category === 'PLANOS' && d.status === 'PENDING')) needs.push('AGRIMENSOR')
  if (docs.some(d => d.category === 'IMPUESTOS' && d.status === 'PENDING')) needs.push('GESTOR')
  return needs
}

type Registry = { specialty: string; org: string; url: string; note: string }

/**
 * México: los colegios de notarios y los registros públicos de cada estado,
 * tomados de los datos regulatorios (las mismas fuentes que usa Costos).
 */
const MX_REGISTRIES: Registry[] = MX_PROVINCES.flatMap(p =>
  p.entities
    .filter(e => e.url && (e.role === 'COLEGIO_ESCRIBANOS' || e.role === 'REGISTRO'))
    .map(e => ({
      specialty: e.role === 'COLEGIO_ESCRIBANOS' ? 'ESCRIBANO' : 'REGISTRO',
      org: e.name,
      url: e.url as string,
      note: e.role === 'COLEGIO_ESCRIBANOS' ? `Notarios de ${p.name}.` : `Registro Público de la Propiedad de ${p.name}.`,
    })),
)

/** Registros públicos oficiales — fuentes reales, no un directorio inventado. */
const OFFICIAL_REGISTRIES: Registry[] = [
  {
    specialty: 'ESCRIBANO',
    org: 'Colegio de Escribanos de la Provincia de Buenos Aires',
    url: 'https://www.colescba.org.ar',
    note: 'Verificá matrícula y buscá escribanos por partido.',
  },
  {
    specialty: 'ESCRIBANO',
    org: 'Colegio de Escribanos de la Ciudad de Buenos Aires',
    url: 'https://www.colegio-escribanos.org.ar',
    note: 'Registro oficial para operaciones en CABA.',
  },
  {
    specialty: 'AGRIMENSOR',
    org: 'Colegio de Agrimensores de la Provincia de Buenos Aires',
    url: 'https://www.colegiodeagrimensores.org.ar',
    note: 'Mensuras, planos y unificaciones catastrales.',
  },
  {
    specialty: 'ABOGADO',
    org: 'Colegio de Abogados de San Isidro',
    url: 'https://www.casi.com.ar',
    note: 'Jurisdicción que cubre buena parte de GBA Norte.',
  },
]

export default function ProfesionalesPage() {
  const { activeTransactionData, activeOperationId, activeOperation } = useOperations()
  const operationNeeds = getOperationNeeds(activeTransactionData)
  const { people: participants, addParticipant, removeParticipant } = useParticipants(activeOperationId)

  const [showAdd, setShowAdd] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ name: '', role: 'NOTARY' as ParticipantRoleDb, phone: '', email: '', notes: '' })

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) return
    setSaving(true)
    const ok = await addParticipant(form.name.trim(), form.role, form.phone || undefined, form.email || undefined, form.notes || undefined)
    setSaving(false)
    if (ok) { setShowAdd(false); setForm({ name: '', role: 'NOTARY', phone: '', email: '', notes: '' }) }
  }

  // El país de la operación activa; sin operación, el que eligió en el onboarding.
  const storedCountry = useBrowserValue<CountryCode>(() => (localStorage.getItem('vara_country') as CountryCode) || 'AR', 'AR')
  const country: CountryCode = activeOperation?.country ?? storedCountry
  const j = useJurisdiction(country)
  const registries = country === 'MX' ? MX_REGISTRIES : OFFICIAL_REGISTRIES

  const closingProfLabel = j.professionalLabels.CLOSING_PROFESSIONAL
  const legalLabel = j.professionalLabels.LEGAL_ADVISOR
  const surveyorLabel = j.professionalLabels.SURVEYOR

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <header className="px-4 lg:px-6 pt-8 pb-3">
        <div className="max-w-4xl mx-auto">
                      <Link href="/dashboard" className="flex items-center gap-1.5 text-slate-500 hover:text-slate-800 text-sm mb-4 transition-colors">
              <ArrowLeft size={14} /> Volver al inicio
            </Link>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Profesionales</h1>
          <p className="text-sm text-slate-500 mt-1">{country === 'MX' ? 'Elige tu notario o pídele uno a VARA, y verifícalo en el colegio oficial.' : 'Elegí tu escribano o pedile uno a VARA, y verificá su matrícula en el colegio oficial.'}</p>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-5 space-y-4 pb-10">

        {/* Estado honesto de la feature */}
        <div data-tour="buy-notary sell-notary" className="bg-white rounded-2xl border border-slate-200/70 shadow-card p-5">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-50 flex items-center justify-center flex-shrink-0">
              <Info size={16} className="text-slate-400" />
            </div>
            <div>
              <p className="font-bold text-slate-900 text-sm mb-1">{country === 'MX' ? 'Tu notario, o uno que te recomendemos' : 'Tu escribano, o uno que te recomendemos'}</p>
              <p className="text-xs text-slate-500 leading-relaxed">
                {country === 'MX'
                  ? 'Puedes ir con el notario que tú elijas o pedirle a VARA que te recomiende uno: te respondemos por mail. En cualquier caso, VARA te dice qué especialista necesita tu operación y dónde verificarlo.'
                  : 'Podés ir con el escribano que elijas vos o pedirle a VARA que te recomiende uno: te respondemos por mail. En cualquier caso, VARA te dice qué especialista necesita tu operación y dónde verificar su matrícula.'}
              </p>
              <Link href={country === 'MX' ? '/?tema=notario#contacto' : '/?tema=escribano#contacto'} className="mt-2 inline-flex min-h-11 items-center text-xs font-semibold text-brand-700 hover:underline">
                {country === 'MX' ? 'Pedirle un notario a VARA →' : 'Pedirle un escribano a VARA →'}
              </Link>
            </div>
          </div>
        </div>

        {/* Equipo real de la operación */}
        {activeOperationId && (
          <div className="bg-white rounded-2xl border border-slate-200/70 shadow-card overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-50">
              <div className="flex items-center gap-2">
                <Users size={14} className="text-brand-500" />
                <h2 className="font-semibold text-slate-800 text-sm">
                  Tu equipo {participants.length > 0 ? `(${participants.length})` : ''}
                </h2>
              </div>
              <button
                onClick={() => setShowAdd(o => !o)}
                className="flex items-center gap-1 text-[11px] text-brand-600 font-semibold hover:text-brand-800 transition-colors"
              >
                {showAdd ? <X size={12} /> : <Plus size={12} />}
                {showAdd ? 'Cancelar' : 'Agregar'}
              </button>
            </div>

            {showAdd && (
              <form onSubmit={handleAdd} className="px-5 py-4 border-b border-slate-100 space-y-3 bg-slate-50/60">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    placeholder="Nombre"
                    value={form.name}
                    onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    className="col-span-2 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
                  />
                  <select
                    value={form.role}
                    onChange={e => setForm(f => ({ ...f, role: e.target.value as ParticipantRoleDb }))}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
                  >
                    {Object.entries(participantRoleLabels(country)).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                  <input
                    placeholder="Teléfono"
                    value={form.phone}
                    onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
                  />
                  <input
                    placeholder="Email"
                    type="email"
                    value={form.email}
                    onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                    className="col-span-2 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={saving || !form.name.trim()}
                  className="w-full flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-sm font-bold py-2.5 rounded-xl transition-colors"
                >
                  {saving ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                  Guardar profesional
                </button>
              </form>
            )}

            {participants.length === 0 && !showAdd && (
              <div className="px-5 py-6 text-center">
                <p className="text-xs text-slate-400">Sin profesionales registrados todavía.</p>
                <button onClick={() => setShowAdd(true)} className="mt-2 text-xs text-brand-600 font-semibold hover:underline">
                  Agregar el primero →
                </button>
              </div>
            )}

            {participants.length > 0 && (
              <div className="divide-y divide-slate-50">
                {participants.map(p => (
                  <div key={p.id} className="flex items-center gap-3 px-5 py-3">
                    <div className="w-9 h-9 bg-gradient-to-br from-brand-100 to-brand-200 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-brand-700 font-bold text-sm">{p.name.charAt(0).toUpperCase()}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-800 leading-tight truncate">{p.name}</p>
                      <p className="text-[11px] text-slate-400">{participantRoleLabel(p.role, country)}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {p.phone && (
                        <a href={`https://wa.me/${p.phone.replace(/\D/g, '')}`}
                          target="_blank" rel="noopener noreferrer"
                          title="WhatsApp"
                          className="w-7 h-7 rounded-lg bg-emerald-50 hover:bg-emerald-100 flex items-center justify-center transition-colors">
                          <Phone size={12} className="text-emerald-600" />
                        </a>
                      )}
                      {p.email && (
                        <a href={`mailto:${p.email}`}
                          title="Email"
                          className="w-7 h-7 rounded-lg bg-slate-50 hover:bg-slate-100 flex items-center justify-center transition-colors">
                          <Mail size={12} className="text-slate-500" />
                        </a>
                      )}
                      <button
                        onClick={() => removeParticipant(p.id)}
                        title="Eliminar"
                        className="w-7 h-7 rounded-lg hover:bg-red-50 flex items-center justify-center transition-colors"
                      >
                        <X size={12} className="text-slate-300 hover:text-red-400" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Qué necesita la operación — lógica real */}
        {operationNeeds.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200/70 shadow-card p-5">
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle2 size={14} className="text-brand-500" />
              <h2 className="font-semibold text-slate-800 text-sm">Tu operación necesita</h2>
            </div>
            <div className="space-y-2">
              {operationNeeds.map(need => (
                <div key={need} className="flex items-center gap-3 bg-brand-50 rounded-xl px-3 py-2.5">
                  <Glyph icon={specialtyIcon[need] ?? UserRound} tone="brand" size={18} />
                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      {need === 'ESCRIBANO' ? closingProfLabel : need === 'ABOGADO' ? legalLabel : need === 'AGRIMENSOR' ? surveyorLabel : getProfessionalLabel(need)}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {need === 'ESCRIBANO' && 'Hay documentación de escritura pendiente o tareas bloqueadas.'}
                      {need === 'AGRIMENSOR' && 'Faltan planos o mensura de la propiedad.'}
                      {need === 'GESTOR' && 'Hay trámites impositivos pendientes.'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Registros oficiales */}
        <div className="bg-white rounded-2xl border border-slate-200/70 shadow-card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-50">
            <h2 className="font-semibold text-slate-800 text-sm">Registros oficiales</h2>
            <p className="text-xs text-slate-400 mt-0.5">{country === 'MX' ? 'Colegios de notarios y registros públicos de cada estado' : 'Colegios profesionales donde verificar matrícula'}</p>
          </div>
          <div className="divide-y divide-slate-50">
            {registries.map(r => (
              <a key={r.org} href={r.url} target="_blank" rel="noopener noreferrer"
                className="flex items-start gap-3 px-5 py-3.5 hover:bg-slate-50 transition-colors">
                <Glyph icon={specialtyIcon[r.specialty] ?? UserRound} tone="brand" size={18} className="mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-800 leading-tight">{r.org}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{r.note}</p>
                </div>
                <ExternalLink size={13} className="text-slate-300 flex-shrink-0 mt-1" />
              </a>
            ))}
          </div>
          <div className="px-5 py-3 bg-slate-50 border-t border-slate-100">
            <p className="text-[10px] text-slate-400">
              Enlaces a organismos públicos. VARA no tiene relación comercial con ellos ni recibe comisiones.
            </p>
          </div>
        </div>

        <Link href="/asistente"
          className="flex items-center justify-between bg-slate-900 rounded-2xl p-5 hover:bg-slate-800 transition-colors">
          <div>
            <p className="font-bold text-white text-sm mb-0.5">¿No sabés a quién necesitás?</p>
            <p className="text-xs text-slate-400">Contale tu situación al asistente y te orienta.</p>
          </div>
          <MessageSquare size={18} className="text-brand-400 flex-shrink-0" />
        </Link>

      </div>
    </div>
  )
}
