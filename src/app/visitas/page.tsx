'use client'
import { Suspense, useState, useEffect, useRef } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { useBrowserState, useBrowserValue } from '@/hooks/useHydrated'
import Link from 'next/link'
import {
  ArrowLeft, CheckCircle2, Circle, ChevronDown, ChevronUp,
  MessageSquare, RotateCcw, AlertTriangle, Camera, House, Sofa, Trees, FileText, type LucideIcon } from 'lucide-react'
import { Glyph } from '@/components/ui/Glyph'
import { mockVisitChecklist } from '@/data/mock'
import { cn } from '@/lib/utils'
import { useOperations } from '@/hooks/useOperations'
import {
  fetchVisitChecklist, saveVisitChecklist, fetchPropertyVisitChecklist, savePropertyVisitChecklist,
  pickNewer, type SavedVisitChecklist,
} from '@/lib/supabase/visitChecklist'
import { loadUserProperties, type UserProperty } from '@/lib/userProperties'
import { markJourneyStepDone } from '@/hooks/useGuidedJourney'
import { NoteEditor, RatingCard } from '@/components/visit/VisitNotes'
import {
  normalizeReview, setNoteText, countComments, clampRating, visitReviewKey, visitUpdatedKey, ratingLabel,
  scopeStorageId, pickVisitProperty, readLocalVisitReview, LAST_VISIT_PROPERTY_KEY,
  type VisitReview, type VisitScope,
} from '@/lib/visitReview'

type ChecklistItem = { id: string; section: string; label: string; checked: boolean; note?: string }
type UserNotes = Record<string, string>

const SECTION_ORDER = ['Exterior', 'Interior', 'Entorno', 'Documentación']

/** Ítems con nombre local: en México no hay ABL ni expensas. */
const MX_LABELS: Record<string, string> = {
  'vc-17': 'Predial y agua al corriente',
  'vc-18': 'Cuotas de mantenimiento al corriente',
}
const freshItems = (country?: string): ChecklistItem[] => mockVisitChecklist.map(i => ({
  ...i, checked: false, note: undefined,
  label: country === 'MX' ? (MX_LABELS[i.id] ?? i.label) : i.label,
}))
const fromChecked = (ids: string[], country?: string): ChecklistItem[] => freshItems(country).map(i => ({ ...i, checked: ids.includes(i.id) }))
const toSaved = (items: ChecklistItem[], notes: UserNotes, updatedAt: string, review: VisitReview = {}): SavedVisitChecklist =>
  ({ checked: items.filter(i => i.checked).map(i => i.id), notes, updatedAt, review })

const SECTION_META: Record<string, { tip: string; icon: LucideIcon; weight: number }> = {
  Exterior:      { tip: 'Mirar la fachada y el techo antes de entrar. El mantenimiento exterior refleja el cuidado general del inmueble.', icon: House, weight: 25 },
  Interior:      { tip: 'Atención a manchas en techos y paredes. El olor a humedad es difícil de disimular y costoso de reparar.', icon: Sofa, weight: 40 },
  Entorno:       { tip: 'Si se puede, conviene visitar en distintos horarios. El ruido y el tráfico cambian mucho según la hora del día.', icon: Trees, weight: 20 },
  Documentación: { tip: 'Sin estos papeles no se puede verificar titularidad ni deudas. No conviene avanzar sin ellos.', icon: FileText, weight: 15 },
}

function sectionScore(pct: number): { color: string; bg: string; label: string } {
  if (pct === 100) return { color: 'text-emerald-700', bg: 'bg-emerald-100', label: 'Completo' }
  if (pct >= 60)  return { color: 'text-amber-700',   bg: 'bg-amber-100',   label: 'En progreso' }
  return              { color: 'text-slate-500',     bg: 'bg-slate-100',   label: 'Pendiente' }
}

function varaRecommendation(progress: number, docsOk: boolean, interiorPct: number): { title: string; body: string; color: string } {
  if (!docsOk) return {
    title: 'Documentación incompleta — no avances',
    body: 'Sin escritura, planos y libre deuda verificados, cualquier acuerdo es prematuro. Pedile al vendedor estos documentos antes de la próxima reunión.',
    color: 'bg-red-50 border-red-200',
  }
  if (progress < 50) return {
    title: 'Checklist incompleto',
    body: 'Conviene completar al menos el 70% antes de tomar una decisión. Quedan puntos clave sin verificar que pueden cambiar tu evaluación.',
    color: 'bg-amber-50 border-amber-200',
  }
  if (interiorPct < 80) return {
    title: 'Interior sin terminar de revisar',
    body: 'El interior tiene el mayor peso en la evaluación. Ojo especialmente con la humedad, las instalaciones eléctricas y el estado de baños y cocina.',
    color: 'bg-amber-50 border-amber-200',
  }
  if (progress === 100) return {
    title: '¡Visita completa!',
    body: 'Está todo revisado. Si los puntos críticos están bien, se puede avanzar con confianza. Cualquier duda, consultarla con VARA antes de hacer una oferta.',
    color: 'bg-emerald-50 border-emerald-200',
  }
  return {
    title: 'Buen avance — seguí revisando',
    body: 'Vas bien encaminado. Conviene completar los ítems restantes antes de comprometerse. El score final de la propiedad depende de esta revisión.',
    color: 'bg-brand-50 border-brand-200',
  }
}

/** Lo guardado en el navegador para un checklist (por casa o por operación), o null si nunca se tocó. */
function readLocal(storageId: string, country?: string): SavedVisitChecklist | null {
  try {
    const updated = localStorage.getItem(visitUpdatedKey(storageId))
    if (!updated) return null
    const savedItems = localStorage.getItem(`vara_visit_checklist_${storageId}`)
    const savedNotes = localStorage.getItem(`vara_visit_notes_${storageId}`)
    const savedReview = localStorage.getItem(visitReviewKey(storageId))
    return toSaved(
      savedItems ? (JSON.parse(savedItems) as ChecklistItem[]) : freshItems(country),
      savedNotes ? (JSON.parse(savedNotes) as UserNotes) : {},
      updated,
      normalizeReview(savedReview ? JSON.parse(savedReview) : null),
    )
  } catch { return null }
}

const fetchScope = (scope: VisitScope) =>
  scope.kind === 'property' ? fetchPropertyVisitChecklist(scope.id) : fetchVisitChecklist(scope.id)
const saveScope = (scope: VisitScope, v: SavedVisitChecklist) =>
  scope.kind === 'property' ? savePropertyVisitChecklist(scope.id, v) : saveVisitChecklist(scope.id, v)

function shortName(p: UserProperty): string {
  return p.neighborhood || p.city || p.title.split(/\s+/).slice(0, 3).join(' ')
}

export default function VisitasPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--background)]" role="status" aria-label="Cargando checklist" />}>
      <VisitasRoute />
    </Suspense>
  )
}

/**
 * Un checklist por casa. Arriba se elige qué casa estás mirando; cada una guarda
 * sus tildes, comentarios y valoración. Sin casas cargadas, se usa el checklist
 * de la operación, como antes.
 */
function VisitasRoute() {
  const { operations, activeOperationId, usingDemo, loaded: opsLoaded } = useOperations()
  const requested = useSearchParams().get('propiedad')
  const router = useRouter()
  const [properties, setProperties] = useState<UserProperty[] | null>(null)

  useEffect(() => {
    let alive = true
    loadUserProperties().then(ps => { if (alive) setProperties(ps) }).catch(() => { if (alive) setProperties([]) })
    return () => { alive = false }
  }, [])

  const opId = activeOperationId ?? operations[0]?.id ?? 'default'
  const op = operations.find(o => o.id === opId)
  const lastVisited = useBrowserValue<string | null>(() => localStorage.getItem(LAST_VISIT_PROPERTY_KEY), null)

  if (properties === null || !opsLoaded) {
    return (
      <div className="min-h-screen bg-[var(--background)] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-slate-200 border-t-slate-400 animate-spin" role="status" aria-label="Cargando checklist" />
      </div>
    )
  }

  const propertyId = pickVisitProperty({
    requested, propertyIds: properties.map(p => p.id), operationPropertyId: op?.propertyId, lastVisited,
  })
  const scope: VisitScope = propertyId ? { kind: 'property', id: propertyId } : { kind: 'operation', id: opId }
  const current = properties.find(p => p.id === propertyId)

  const choose = (id: string) => {
    try { localStorage.setItem(LAST_VISIT_PROPERTY_KEY, id) } catch { /* sin storage */ }
    router.replace(`/visitas?propiedad=${encodeURIComponent(id)}`, { scroll: false })
  }

  const picker = properties.length > 0 ? (
    <div className="mt-4">
      <p className="text-xs font-semibold text-slate-600 mb-1.5">¿Qué casa estás visitando?</p>
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1" role="radiogroup" aria-label="Casa que estás visitando">
        {properties.map(p => {
          const active = p.id === propertyId
          const rating = readLocalVisitReview(scopeStorageId({ kind: 'property', id: p.id })).review.rating
          return (
            <button
              key={p.id}
              role="radio"
              aria-checked={active}
              onClick={() => choose(p.id)}
              className={cn(
                'flex-shrink-0 text-left rounded-xl border px-3 py-2 max-w-[220px] transition-colors',
                active ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400',
              )}
            >
              <span className="block text-xs font-bold truncate">{shortName(p)}</span>
              <span className={cn('block text-[10px] truncate', active ? 'text-slate-300' : 'text-slate-400')}>
                {rating !== undefined ? `Tu nota: ${rating}/100 · ${ratingLabel(rating)}` : p.title}
              </span>
            </button>
          )
        })}
        <Link href="/propiedades"
          className="flex-shrink-0 rounded-xl border border-dashed border-slate-300 px-3 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center">
          + Otra casa
        </Link>
      </div>
    </div>
  ) : (
    <p className="mt-3 text-xs text-slate-500">
      <Link href="/propiedades" className="underline hover:text-slate-800">Cargá las casas que vas a ver</Link> y vas a tener un checklist para cada una.
    </p>
  )

  return (
    <VisitChecklist
      key={scopeStorageId(scope)}
      scope={scope}
      country={op?.country}
      // La primera vez que abrís la casa de tu operación, se trae lo que ya habías cargado ahí.
      seedFromOperationId={scope.kind === 'property' && op?.propertyId === scope.id && !usingDemo ? opId : null}
      subtitle={current ? current.title : 'Qué mirar y qué preguntar cuando vas a ver una propiedad'}
      picker={picker}
      linkedToCompare={scope.kind === 'property'}
    />
  )
}

function VisitChecklist({
  scope, country, seedFromOperationId, subtitle, picker, linkedToCompare,
}: {
  scope: VisitScope
  country?: string
  seedFromOperationId: string | null
  subtitle: string
  picker: React.ReactNode
  linkedToCompare: boolean
}) {
  const scopeId = scopeStorageId(scope)
  const checklistKey = `vara_visit_checklist_${scopeId}`
  const notesKey = `vara_visit_notes_${scopeId}`
  const updatedKey = visitUpdatedKey(scopeId)
  const reviewKey = visitReviewKey(scopeId)

  // Al cambiar de operación: primero lo del navegador (instantáneo), después la cuenta si es más nueva.
  const [items, setItems] = useBrowserState<ChecklistItem[]>(() => {
    const saved = localStorage.getItem(checklistKey)
    return saved ? (JSON.parse(saved) as ChecklistItem[]) : freshItems(country)
  }, freshItems(country), country ?? '')
  const [notes, setNotes] = useBrowserState<UserNotes>(() => {
    const saved = localStorage.getItem(notesKey)
    return saved ? (JSON.parse(saved) as UserNotes) : {}
  }, {})
  const [review, setReview] = useBrowserState<VisitReview>(() => {
    const saved = localStorage.getItem(reviewKey)
    return normalizeReview(saved ? JSON.parse(saved) : null)
  }, {})
  const [openSections, setOpenSections] = useState<Set<string>>(new Set(SECTION_ORDER))
  // Sincronizado con la cuenta, para esta operación.
  const [syncedFor, setSyncedFor] = useState<string | null>(null)
  const synced = syncedFor === scopeId
  const touched = useRef(false)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // La cuenta pisa a lo local solo si es más nueva y la persona todavía no tocó nada.
  const scopeKind = scope.kind
  const scopeRef = scope.id
  useEffect(() => {
    let alive = true
    touched.current = false
    const target: VisitScope = scopeKind === 'property' ? { kind: 'property', id: scopeRef } : { kind: 'operation', id: scopeRef }
    const local = readLocal(scopeId, country)

    /** Pone en pantalla y en el navegador una versión que vino de otro lado. */
    const apply = (v: SavedVisitChecklist) => {
      const nextItems = fromChecked(v.checked, country)
      const nextReview = normalizeReview(v.review)
      setItems(nextItems)
      setNotes(v.notes)
      setReview(nextReview)
      try {
        localStorage.setItem(checklistKey, JSON.stringify(nextItems))
        localStorage.setItem(notesKey, JSON.stringify(v.notes))
        localStorage.setItem(reviewKey, JSON.stringify(nextReview))
        localStorage.setItem(updatedKey, v.updatedAt)
      } catch { /* sin storage */ }
    }

    void (async () => {
      const remote = await fetchScope(target).catch(() => null)
      if (!alive || touched.current) return
      if (remote && pickNewer(local, remote) === remote) apply(remote)

      // Casa nueva, sin nada guardado: si es la casa de tu operación, se trae lo
      // que ya habías cargado en el checklist de la operación (una sola vez).
      if (!remote && !local && seedFromOperationId) {
        const opLocal = readLocal(seedFromOperationId, country)
        const opRemote = await fetchVisitChecklist(seedFromOperationId).catch(() => null)
        if (!alive || touched.current) return
        const seed = pickNewer(opLocal, opRemote)
        if (seed && (seed.checked.length > 0 || Object.keys(seed.notes).length > 0 || seed.review?.rating !== undefined)) {
          apply(seed)
          void saveScope(target, seed)
        }
      }
      if (alive && remote) setSyncedFor(scopeId)
    })()
    return () => { alive = false }
  }, [scopeId, scopeKind, scopeRef, country, seedFromOperationId, checklistKey, notesKey, updatedKey, reviewKey, setItems, setNotes, setReview])

  /** Única vía de escritura: navegador al instante, cuenta con un pequeño retraso. */
  const commit = (nextItems: ChecklistItem[], nextNotes: UserNotes, nextReview: VisitReview = review) => {
    touched.current = true
    setItems(nextItems)
    setNotes(nextNotes)
    setReview(nextReview)
    const updatedAt = new Date().toISOString()
    try {
      localStorage.setItem(checklistKey, JSON.stringify(nextItems))
      localStorage.setItem(notesKey, JSON.stringify(nextNotes))
      localStorage.setItem(reviewKey, JSON.stringify(nextReview))
      localStorage.setItem(updatedKey, updatedAt)
    } catch { /* sin storage: queda en memoria */ }
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      void saveScope(scope, toSaved(nextItems, nextNotes, updatedAt, nextReview)).then(ok => { if (ok) setSyncedFor(scopeId) })
    }, 800)
  }

  useEffect(() => () => { if (saveTimer.current) clearTimeout(saveTimer.current) }, [])

  const toggle = (id: string) => {
    const nextItems = items.map(i => i.id === id ? { ...i, checked: !i.checked } : i)
    // Usar el checklist de verdad = haber tildado al menos tres puntos.
    if (nextItems.filter(i => i.checked).length >= 3) markJourneyStepDone('buy-visit')
    commit(nextItems, notes)
  }

  const toggleSection = (s: string) =>
    setOpenSections(prev => {
      const next = new Set(prev)
      if (next.has(s)) next.delete(s)
      else next.add(s)
      return next
    })

  const saveNote = (id: string, text: string) => commit(items, setNoteText(notes, id, text))

  const saveSectionNote = (section: string, text: string) => {
    const sections = setNoteText(review.sections ?? {}, section, text)
    commit(items, notes, normalizeReview({ ...review, sections }))
  }

  const saveGeneral = (text: string) => commit(items, notes, normalizeReview({ ...review, general: text }))

  const setRating = (r: number | undefined) =>
    commit(items, notes, normalizeReview({ ...review, rating: clampRating(r) }))

  /** Reiniciar borra también comentarios y valoración: avisamos antes si hay algo escrito. */
  const resetAll = () => {
    const written = countComments(notes, review) > 0 || review.rating !== undefined
    if (written && !window.confirm('Se borran los tildes, los comentarios y tu valoración de esta casa. ¿Seguimos?')) return
    commit(freshItems(country), {}, {})
  }

  const total = items.length
  const done = items.filter(i => i.checked).length
  const progress = Math.round((done / total) * 100)

  const sections = SECTION_ORDER.map(s => ({
    name: s,
    items: items.filter(i => i.section === s),
    meta: SECTION_META[s],
  }))

  const docsSection = sections.find(s => s.name === 'Documentación')
  const docsOk = docsSection?.items.every(i => i.checked) ?? false
  const interiorSection = sections.find(s => s.name === 'Interior')
  const interiorItems = interiorSection?.items ?? []
  const interiorPct = interiorItems.length > 0
    ? Math.round((interiorItems.filter(i => i.checked).length / interiorItems.length) * 100)
    : 0

  const recommendation = varaRecommendation(progress, docsOk, interiorPct)

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <header className="px-4 lg:px-6 pt-8 pb-3">
        <div className="max-w-4xl mx-auto">
                      <Link href="/dashboard" className="flex items-center gap-1.5 text-slate-500 hover:text-slate-800 text-sm mb-4 transition-colors">
              <ArrowLeft size={14} /> Volver al inicio
            </Link>
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Checklist de visita</h1>
              {/*
                Antes acá había una dirección escrita a mano que no salía de ningún
                dato. Ahora, si elegiste una casa, mostramos su título real.
              */}
              <p className="text-sm text-slate-500 mt-1">{subtitle}</p>
              <p className="text-[11px] text-slate-400 mt-1">
                {synced ? 'Guardado en tu cuenta: lo ves desde cualquier dispositivo.' : 'Guardado en este dispositivo.'}
              </p>
            </div>
            <button onClick={resetAll}
              className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600 transition-colors">
              <RotateCcw size={11} /> Reiniciar
            </button>
          </div>
          {picker}
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-5 space-y-4 pb-20">

        {/* Score global */}
        <div data-tour="buy-visit" className="bg-white rounded-2xl border border-slate-200/70 shadow-card p-5">
          <div className="flex items-end justify-between mb-3">
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wide">Score de visita</p>
              <p className="text-3xl font-extrabold text-slate-900 mt-0.5">{progress}<span className="text-lg text-slate-400">%</span></p>
            </div>
            <p className="text-xs text-slate-400">{done}/{total} ítems verificados</p>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={cn('h-full rounded-full transition-all duration-500',
                progress === 100 ? 'bg-emerald-500' : progress >= 60 ? 'bg-amber-500' : 'bg-slate-400')}
              style={{ width: `${progress}%` }}
            />
          </div>

          {/* Score por categoría */}
          <div className="grid grid-cols-4 gap-2 mt-4">
            {sections.map(({ name, items: si, meta }) => {
              const pct = si.length > 0 ? Math.round((si.filter(i => i.checked).length / si.length) * 100) : 0
              const sc = sectionScore(pct)
              return (
                <div key={name} className="text-center">
                  <div className={cn('rounded-xl p-1.5 mb-1 inline-flex', sc.bg)}><Glyph icon={meta.icon} size={18} className={sc.color} /></div>
                  <p className="text-[9px] font-bold text-slate-500 truncate">{name}</p>
                  <p className={cn('text-[10px] font-extrabold', sc.color)}>{pct}%</p>
                </div>
              )
            })}
          </div>
        </div>

        {/* Lo que te pareció a vos: nota propia de 0 a 100 + comentario general */}
        <RatingCard
          rating={review.rating}
          onChange={setRating}
          general={review.general}
          onSaveGeneral={saveGeneral}
          comments={countComments(notes, review)}
          linkedToCompare={linkedToCompare}
        />

        {/* Recomendación VARA */}
        <div className={cn('rounded-2xl border p-4 space-y-1', recommendation.color)}>
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-full bg-brand-500 flex items-center justify-center flex-shrink-0">
              <span className="text-[8px] font-extrabold text-slate-900">V</span>
            </div>
            <p className="text-xs font-bold text-slate-800">{recommendation.title}</p>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed pl-7">{recommendation.body}</p>
        </div>

        {/* Secciones */}
        {sections.map(({ name, items: sectionItems, meta }) => {
          const sectionDone = sectionItems.filter(i => i.checked).length
          const sectionComments = sectionItems.filter(i => notes[i.id]).length + (review.sections?.[name] ? 1 : 0)
          const pct = sectionItems.length > 0 ? Math.round((sectionDone / sectionItems.length) * 100) : 0
          const sc = sectionScore(pct)
          const isOpen = openSections.has(name)
          return (
            <div key={name} className="bg-white rounded-2xl border border-slate-200/70 shadow-card overflow-hidden">
              <button className="w-full flex items-center justify-between p-4" onClick={() => toggleSection(name)}>
                <div className="flex items-center gap-3">
                  <div className={cn('w-8 h-8 rounded-xl flex items-center justify-center text-base', sc.bg)}>
                    <Glyph icon={meta.icon} size={16} className={sc.color} />
                  </div>
                  <div className="text-left">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-slate-800 text-sm">{name}</p>
                      <span className={cn('text-[10px] font-bold px-1.5 py-0.5 rounded-full', sc.bg, sc.color)}>
                        {pct}%
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">
                      {sectionDone}/{sectionItems.length} ítems · peso {meta.weight}%
                      {sectionComments > 0 && ` · ${sectionComments} ${sectionComments === 1 ? 'comentario' : 'comentarios'}`}
                    </p>
                  </div>
                </div>
                {isOpen ? <ChevronUp size={14} className="text-slate-300" /> : <ChevronDown size={14} className="text-slate-300" />}
              </button>

              {isOpen && (
                <div className="border-t border-slate-50">
                  <p className="text-xs text-slate-400 px-4 pt-3 pb-1 italic">{meta.tip}</p>
                  <div className="divide-y divide-slate-50">
                    {sectionItems.map(item => (
                      <div key={item.id}>
                        <div className="flex items-start gap-3 px-4 py-3.5">
                          <button onClick={() => toggle(item.id)} className="flex-shrink-0 mt-0.5" role="checkbox" aria-checked={item.checked} aria-label={item.label}>
                            {item.checked
                              ? <CheckCircle2 size={18} className="text-emerald-500" />
                              : <Circle size={18} className="text-slate-300" />}
                          </button>
                          <div className="flex-1 min-w-0">
                            <button onClick={() => toggle(item.id)} className="text-left w-full">
                              <p className={cn('text-sm font-medium leading-snug',
                                item.checked ? 'text-slate-400 line-through' : 'text-slate-800')}>
                                {item.label}
                              </p>
                              {item.note && <p className="text-xs text-slate-400 mt-0.5">{item.note}</p>}
                            </button>

                            {/* Comentario del usuario sobre este punto */}
                            <NoteEditor
                              value={notes[item.id]}
                              onSave={text => saveNote(item.id, text)}
                              addLabel="Comentar"
                              placeholder="Qué viste en este punto: estado, dudas, qué preguntar..."
                              ariaLabel={`Comentario sobre ${item.label}`}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="px-4 py-3.5 border-t border-slate-100 bg-slate-50/50">
                    <p className="text-xs font-semibold text-slate-700">Comentario sobre {name.toLowerCase()}</p>
                    <NoteEditor
                      value={review.sections?.[name]}
                      onSave={text => saveSectionNote(name, text)}
                      addLabel={`Agregar comentario sobre ${name.toLowerCase()}`}
                      placeholder={`Tu impresión general de ${name.toLowerCase()}...`}
                      ariaLabel={`Comentario sobre ${name}`}
                    />
                  </div>
                </div>
              )}
            </div>
          )
        })}

        {/* Alerta docs si falta */}
        {!docsOk && (
          <div className="flex items-start gap-3 bg-red-50 border border-red-100 rounded-2xl p-4">
            <AlertTriangle size={16} className="text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-red-700">Documentación sin verificar</p>
              <p className="text-xs text-red-600 mt-0.5 leading-relaxed">
                Pedile al vendedor: escritura, planos aprobados y libre deuda de ABL/inmobiliario antes de avanzar.
              </p>
            </div>
          </div>
        )}

        {/* La oferta aparece donde nace la duda: justo antes de ir a ver la propiedad. */}
        <Link href="/vara-visit"
          className="block bg-white rounded-2xl border border-slate-200/70 shadow-card p-5 hover:shadow-elevated transition-shadow">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center flex-shrink-0">
              <Camera size={18} className="text-amber-600" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <p className="font-bold text-slate-900 text-sm">¿Preferís no ir solo?</p>
                <span className="text-[9px] font-bold bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded-full whitespace-nowrap">
                  Desde USD 25
                </span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Con VARA Visit te acompaña alguien con experiencia: evalúa estado, precio y señales de alerta en el momento,
                y te deja un informe escrito.
              </p>
              <p className="text-xs font-semibold text-amber-600 mt-1.5">Ver cómo funciona →</p>
            </div>
          </div>
        </Link>

        <Link href="/asistente"
          className="flex items-center justify-center gap-2 w-full bg-brand-900 hover:bg-brand-800 rounded-2xl p-4 text-xs font-bold text-white transition-colors">
          <MessageSquare size={14} /> Consultarle a VARA sobre esta propiedad
        </Link>

      </div>
    </div>
  )
}
