'use client'

/**
 * Los archivos de verdad de una operación.
 *
 * El checklist dice qué papeles hacen falta; esto es dónde se entregan.
 * Hasta ahora VARA solo sabía pedirlos.
 *
 * Sin sesión no se puede subir nada, y lo decimos en vez de mostrar un botón
 * que falla al tocarlo: los archivos viven en un bucket privado atado al
 * usuario, y sin usuario no hay dónde guardarlos.
 */

import { useState, useEffect, useCallback, useRef } from 'react'
import {
  FileText, Upload, Loader2, AlertCircle, Trash2, ExternalLink, Plus, Check, Sparkles,
} from 'lucide-react'
import {
  DOCUMENT_CATEGORY_LABELS, DOCUMENT_STATUS_LABELS, sortDocuments, summarize,
  isCriticalCategory, hasFile, documentsForStage, ACCEPTED_EXTENSIONS, getDocumentCategoryLabels,
  type DocumentCategory, type OperationDocument,
} from '@/lib/documents/model'
import {
  hasDocumentSession, fetchDocuments, createDocumentRequest,
  uploadDocument, signedUrlFor, deleteDocument,
} from '@/lib/supabase/documents'
import type { CountryCode } from '@/types'
import type { CitedSummary } from '@/lib/documents/citations'
import { CitedFindings } from './CitedFindings'
import { SITUATION_LABELS, missingSituationDocs, type Situation } from '@/lib/documents/situations'
import { isEnabled } from '@/lib/flags'

const ACCEPT_ATTR = ACCEPTED_EXTENSIONS.map(e => `.${e}`).join(',')
const CATEGORIES = Object.keys(DOCUMENT_CATEGORY_LABELS) as DocumentCategory[]

function StatusPill({ doc }: { doc: OperationDocument }) {
  const tone =
    doc.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-600 border-emerald-100'
    : doc.status === 'REJECTED' || doc.status === 'EXPIRED' ? 'bg-rose-50 text-rose-600 border-rose-100'
    : doc.status === 'RECEIVED' ? 'bg-sky-50 text-sky-600 border-sky-100'
    : 'bg-amber-50 text-amber-700 border-amber-100'
  return (
    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border flex-shrink-0 ${tone}`}>
      {DOCUMENT_STATUS_LABELS[doc.status]}
    </span>
  )
}

function AddDocumentForm({ onCreate, busy, categoryLabels, label = 'Agregar un documento' }: {
  onCreate: (name: string, category: DocumentCategory, notes: string) => Promise<boolean>
  busy: boolean
  categoryLabels: Record<DocumentCategory, string>
  label?: string
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [note, setNote] = useState('')
  const [category, setCategory] = useState<DocumentCategory>('OTROS')

  if (!open) {
    return (
      <button onClick={() => setOpen(true)}
        className="w-full flex items-center justify-center gap-1.5 border-2 border-dashed border-slate-200 hover:border-slate-300 text-slate-500 text-xs font-semibold py-2.5 rounded-xl transition-colors">
        <Plus size={13} /> {label}
      </button>
    )
  }

  return (
    <div className="border border-slate-200 rounded-xl p-3 space-y-2">
      <input
        value={name} onChange={e => setName(e.target.value)} autoFocus
        placeholder="Nombre del documento (ej: Informe de dominio)"
        className="w-full border border-slate-200 focus:border-brand-400 rounded-lg px-3 py-2 text-xs text-slate-700 outline-none placeholder:text-slate-300"
      />
      <select
        value={category} onChange={e => setCategory(e.target.value as DocumentCategory)}
        className="w-full border border-slate-200 focus:border-brand-400 rounded-lg px-3 py-2 text-xs text-slate-700 outline-none bg-white">
        {CATEGORIES.map(c => (
          <option key={c} value={c}>{categoryLabels[c]}</option>
        ))}
      </select>
      <textarea
        value={note} onChange={e => setNote(e.target.value)} rows={2} maxLength={500}
        aria-label="Nota (opcional)" placeholder="Nota o dato que quieras guardar (opcional)"
        className="w-full resize-none border border-slate-200 focus:border-brand-400 rounded-lg px-3 py-2 text-xs text-slate-700 outline-none placeholder:text-slate-300"
      />
      <div className="flex items-center gap-3">
        <button
          onClick={async () => { if (await onCreate(name.trim(), category, note.trim())) { setName(''); setNote(''); setOpen(false) } }}
          disabled={name.trim().length < 3 || busy}
          className="text-xs font-bold text-brand-600 hover:text-brand-700 disabled:opacity-40">
          Agregar
        </button>
        <button onClick={() => setOpen(false)} className="text-xs text-slate-400 hover:text-slate-600">
          Cancelar
        </button>
      </div>
    </div>
  )
}

function DocumentRow({ doc, onUpload, onDelete, uploading, categoryLabels, stageLabel }: {
  doc: OperationDocument
  stageLabel?: string
  onUpload: (id: string, file: File) => void
  onDelete: (id: string) => void
  uploading: boolean
  categoryLabels: Record<DocumentCategory, string>
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [opening, setOpening] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [summary, setSummary] = useState<CitedSummary | null>(null)
  const [analyzeError, setAnalyzeError] = useState<string | null>(null)

  const isPdf = doc.storagePath?.toLowerCase().endsWith('.pdf') ?? false
  const docReaderOn = isEnabled('docIntelligence')

  const analyze = async () => {
    setAnalyzing(true)
    setAnalyzeError(null)
    try {
      const res = await fetch('/api/documents/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentId: doc.id }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({})) as { error?: string }
        if (err.error === 'not_a_pdf') setAnalyzeError('Solo se analizan PDFs.')
        else if (err.error === 'disabled') setAnalyzeError('Análisis de documentos no disponible aún.')
        else if (err.error === 'too_many_pages') setAnalyzeError('El PDF tiene más de 200 páginas: es demasiado largo para leerlo acá.')
        else if (err.error === 'too_large') setAnalyzeError('El PDF es demasiado pesado para leerlo (máximo 15 MB).')
        else if (err.error === 'ai_unavailable') setAnalyzeError('IA no disponible ahora.')
        else setAnalyzeError('No se pudo analizar el documento.')
      } else {
        const data = await res.json() as { summary: CitedSummary }
        setSummary(data.summary)
      }
    } catch {
      setAnalyzeError('Error de conexión.')
    } finally {
      setAnalyzing(false)
    }
  }

  const open = async () => {
    if (!doc.storagePath) return
    setOpening(true)
    const url = await signedUrlFor(doc.storagePath)
    setOpening(false)
    if (url) window.open(url, '_blank', 'noopener,noreferrer')
  }

  const uploaded = hasFile(doc)

  return (
    <div className={`bg-white rounded-xl border p-3 ${
      isCriticalCategory(doc.category) && !uploaded ? 'border-amber-200' : 'border-slate-200/70'
    }`}>
      <div className="flex items-start gap-3">
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
          uploaded ? 'bg-emerald-50' : 'bg-slate-50'
        }`}>
          {uploaded ? <Check size={13} className="text-emerald-600" /> : <FileText size={13} className="text-slate-400" />}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-semibold text-slate-800 leading-tight break-words">{doc.name}</p>
            <StatusPill doc={doc} />
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {categoryLabels[doc.category]}
            {doc.version > 1 && ` · versión ${doc.version}`}
            {stageLabel && ` · ${stageLabel}`}
          </p>
          {doc.notes && <p className="mt-1 whitespace-pre-line break-words rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs leading-relaxed text-slate-600">{doc.notes}</p>}

          <div className="flex flex-wrap items-center gap-3 mt-2">
            <input
              ref={inputRef} type="file" accept={ACCEPT_ATTR} className="hidden"
              onChange={e => {
                const f = e.target.files?.[0]
                if (f) onUpload(doc.id, f)
                e.target.value = ''
              }}
            />
            <button
              onClick={() => inputRef.current?.click()} disabled={uploading}
              className="flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:text-brand-700 disabled:opacity-40">
              {uploading
                ? <><Loader2 size={11} className="animate-spin" /> Subiendo…</>
                : <><Upload size={11} /> {uploaded ? 'Subir otra versión' : 'Subir archivo'}</>}
            </button>

            {uploaded && (
              <button onClick={open} disabled={opening}
                className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800">
                {opening ? <Loader2 size={11} className="animate-spin" /> : <ExternalLink size={11} />} Abrir
              </button>
            )}

            {uploaded && isPdf && !summary && docReaderOn && (
              <button onClick={analyze} disabled={analyzing}
                className="flex items-center gap-1.5 text-xs font-semibold text-amber-600 hover:text-amber-700 disabled:opacity-40">
                {analyzing ? <Loader2 size={11} className="animate-spin" /> : <Sparkles size={11} />}
                {analyzing ? 'Leyendo…' : 'Leer con IA y citar páginas'}
              </button>
            )}
            {uploaded && isPdf && !summary && docReaderOn && (
              <p className="basis-full text-[11px] text-slate-500">
                Al leerlo, VARA extrae el texto del PDF y envía solo ese texto a OpenAI (el archivo no se envía). Antes oculta los formatos más comunes de DNI, CUIT, mails y teléfonos (puede que alguno escrito de otra forma no se detecte), y los nombres y domicilios sí viajan porque hacen falta para entender el papel. VARA no guarda el resultado y, según sus políticas, OpenAI puede conservar los pedidos un tiempo limitado. Si preferís no enviarlo, seguí con la lista de papeles y consultalo con tu escribano.
              </p>
            )}

            <button onClick={() => onDelete(doc.id)}
              className="flex items-center gap-1.5 text-xs text-slate-300 hover:text-rose-500 ml-auto">
              <Trash2 size={11} /> Quitar
            </button>
          </div>

          {analyzeError && (
            <p className="text-xs text-rose-600 mt-2">{analyzeError}</p>
          )}

          {summary && <CitedFindings summary={summary} onClose={() => setSummary(null)} />}
        </div>
      </div>
    </div>
  )
}

export function OperationDocuments({ operationId, country, stageKey, stageLabels, title }: {
  operationId: string
  country?: CountryCode
  /** Si viene, muestra solo lo de esa etapa y todo lo que se agregue queda atado a ella. */
  stageKey?: string
  /** Para rotular de qué etapa es cada documento cuando se ve la operación entera. */
  stageLabels?: Record<string, string>
  title?: string
}) {
  const categoryLabels = getDocumentCategoryLabels(country)
  const [docs, setDocs] = useState<OperationDocument[]>([])
  const [session, setSession] = useState<boolean | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setDocs(sortDocuments(await fetchDocuments(operationId)))
  }, [operationId])

  useEffect(() => {
    let alive = true
    hasDocumentSession().then(async ok => {
      if (!alive) return
      setSession(ok)
      if (ok) await refresh()
      if (alive) setLoaded(true)
    })
    return () => { alive = false }
  }, [refresh])

  const create = async (name: string, category: DocumentCategory, notes: string) => {
    setBusy(true); setError(null)
    const d = await createDocumentRequest({ operationId, name, category, stageKey, notes: notes || undefined })
    if (!d) setError('No pudimos agregar el documento. Lo que escribiste sigue ahí: probá de nuevo.')
    await refresh()
    setBusy(false)
    return Boolean(d)
  }

  const addSituation = async (situation: Situation) => {
    setBusy(true); setError(null)
    let failed = false
    for (const d of missingSituationDocs(situation, docs.map(x => x.name), country)) {
      if (!await createDocumentRequest({ operationId, ...d })) failed = true
    }
    if (failed) setError('No pudimos agregar todos los documentos. Probá de nuevo.')
    await refresh()
    setBusy(false)
  }

  const upload = async (id: string, file: File) => {
    setBusyId(id); setError(null)
    const r = await uploadDocument(id, file)
    if (!r.ok) setError(r.error ?? 'No pudimos subir el archivo.')
    await refresh()
    setBusyId(null)
  }

  const remove = async (id: string) => {
    if (!window.confirm('¿Quitar este documento? Si tenía un archivo, se borra.')) return
    setBusyId(id)
    await deleteDocument(id)
    await refresh()
    setBusyId(null)
  }

  if (session === false) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/70 shadow-card p-5">
        <p className="text-sm font-semibold text-slate-800 mb-1">Tus archivos</p>
        <p className="text-xs text-slate-500 leading-relaxed">
          Para subir documentos necesitás iniciar sesión. Los archivos van a un espacio privado
          tuyo — una escritura tiene nombres, documentos de identidad y domicilios de personas reales, así que no los
          guardamos en el navegador.
        </p>
      </div>
    )
  }

  if (!loaded) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/70 shadow-card p-5 flex items-center gap-2">
        <Loader2 size={14} className="animate-spin text-slate-300" />
        <p className="text-xs text-slate-400">Cargando tus archivos…</p>
      </div>
    )
  }

  // En una etapa se ve solo lo de esa etapa; en la solapa Documentos, todo.
  const shown = documentsForStage(docs, stageKey)
  const s = summarize(shown)

  return (
    <div className="bg-white rounded-2xl border border-slate-200/70 shadow-card p-4 space-y-3">
      <div>
        <p className="text-sm font-semibold text-slate-800">{title ?? 'Tus archivos'}</p>
        <p className="text-[11px] text-slate-400 mt-0.5">
          {s.total === 0
            ? (stageKey ? 'Todavía no agregaste nada en esta etapa.' : 'Todavía no subiste ninguno.')
            : `${s.uploaded} de ${s.total} con archivo${s.blocking > 0 ? ` · ${s.blocking} sin resolver frena la operación` : ''}`}
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2 bg-rose-50 border border-rose-100 rounded-xl px-3 py-2">
          <AlertCircle size={12} className="text-rose-500 mt-0.5 flex-shrink-0" />
          <p className="text-xs text-rose-700">{error}</p>
        </div>
      )}

      {shown.map(d => (
        <DocumentRow
          key={d.id} doc={d} uploading={busyId === d.id}
          stageLabel={!stageKey && d.stageKey ? stageLabels?.[d.stageKey] : undefined}
          onUpload={upload} onDelete={remove} categoryLabels={categoryLabels}
        />
      ))}

      {!stageKey && (Object.keys(SITUATION_LABELS) as Situation[]).some(k => missingSituationDocs(k, docs.map(d => d.name), country).length > 0) && (
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-xs font-semibold text-slate-700">¿Hay algo de esto en tu caso?</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(Object.keys(SITUATION_LABELS) as Situation[]).filter(k => missingSituationDocs(k, docs.map(d => d.name), country).length > 0).map(k => (
              <button key={k} type="button" disabled={busy} onClick={() => addSituation(k)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40">
                {SITUATION_LABELS[k]}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-slate-500">Sumamos los papeles que suelen pedirse. Cuáles hacen falta lo define {country === 'MX' ? 'tu notario' : 'tu escribano'}.</p>
        </div>
      )}

      <AddDocumentForm onCreate={create} busy={busy} categoryLabels={categoryLabels} label={stageKey ? 'Agregar un papel o una nota a esta etapa' : undefined} />

      <p className="text-[10px] text-slate-400 leading-relaxed">
        PDF o foto del documento, hasta 15 MB. Se guardan en privado y se abren con un
        link que vence a los 5 minutos.
      </p>
    </div>
  )
}
