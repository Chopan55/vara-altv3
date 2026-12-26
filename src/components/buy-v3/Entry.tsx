'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { AlertTriangle, ArrowRight, BarChart3, Camera, Check, ClipboardPaste, ExternalLink, Link2, Loader2, MessageCircleQuestion, PencilLine, Plus, Wallet } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { MustHave, ProfileAnswers } from '@/lib/analysis/prefs'
import type { UserOverrides } from '@/lib/analysis/normalize'
import { canAnalyzePastedText, parseAmount, parseListingText } from '@/lib/scrape/parseText'
import { readListingImages } from '@/lib/scrape/listingOcr'
import { listingCaptureFacts } from '@/lib/scrape/listingCaptureFacts'
import { listingSourceUrl } from '@/lib/scrape/listingSource'
import { canCaptureTab, startTabCapture, type TabCapture } from '@/lib/scrape/tabCapture'
import { reviewSurfaces, uniqueWarnings, type SurfaceWarning } from '@/lib/scrape/surfaces'
import type { BuyState } from './useBuyAnalysis'
import { KIND_TEXT, money } from './format'
import { ENTRY_COPY } from '@/lib/copy'

/** El servidor solo procesa un texto pegado si tiene MÁS de 150 caracteres (scrape-property): la pantalla pide lo mismo. */
export const MIN_PASTED_CHARS = 151

// ───────────────────────── Entrada: una sola acción ─────────────────────────

const BENEFITS = [
  { Icon: Wallet, title: 'Cuánto te cuesta avanzar', text: 'El precio más los gastos de compra estimados.' },
  { Icon: BarChart3, title: 'Dónde cae el precio', text: 'Contra avisos comparables, con la evidencia a la vista.' },
  { Icon: MessageCircleQuestion, title: 'Qué preguntar antes de visitar', text: 'Lo primero que conviene saber del vendedor.' },
]

/** Estilo común de los botones secundarios: cómodos de tocar y con foco visible. */
const SECONDARY_BTN = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600'

const noSubscribe = () => () => undefined

type OnCapture = (listing: ManualListing, url?: string) => void

export function ImageCapture({ onCapture, onStart, mx = false, actionLabel, disabled = false, url }: {
  onCapture: OnCapture; onStart?: () => void; mx?: boolean; actionLabel?: string; disabled?: boolean
  /** Enlace del aviso, para abrirlo antes de capturarlo. */
  url?: string
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [progress, setProgress] = useState(0)
  const [text, setText] = useState('')
  const [revision, setRevision] = useState(0)
  const [shots, setShots] = useState<number | null>(null)
  const current = useRef<AbortController | null>(null)
  const tab = useRef<TabCapture | null>(null)
  const mounted = useRef(true)
  const review = useRef<HTMLDivElement | null>(null)
  // En una ventana chica los datos leídos quedaban fuera de la vista y parecía que no había pasado nada.
  useEffect(() => { if (revision) review.current?.scrollIntoView({ block: 'start' }) }, [revision])
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false; current.current?.abort(); tab.current?.cancel() }
  }, [])
  // Recién en el navegador se sabe si puede capturar pestañas (en el celular no se puede).
  const automatic = useSyncExternalStore(noSubscribe, canCaptureTab, () => false)
  const source = listingSourceUrl(url ?? '')

  async function captureTab() {
    setError('')
    onStart?.()
    setShots(0)
    try {
      const capture = await startTabCapture(setShots)
      tab.current = capture
      if (!mounted.current) { capture.cancel(); return }
      const files = await capture.files
      if (!mounted.current) return
      setShots(null)
      if (files.length) void read(files, true)
    } catch (err) {
      setShots(null)
      // Cerrar el selector sin elegir pestaña no es un error.
      if (!(err instanceof DOMException && err.name === 'NotAllowedError')) {
        setError('El navegador no dejó capturar la pestaña. Sube una captura del aviso.')
      }
    } finally {
      tab.current = null
    }
  }

  async function read(files: File[], fromTab = false) {
    current.current?.abort()
    const controller = new AbortController()
    current.current = controller
    onStart?.()
    setBusy(true)
    setProgress(0)
    setError('')
    try {
      const extracted = await readListingImages(files, controller.signal, setProgress, fromTab)
      if (!extracted) throw new Error('La captura no tiene texto legible. Prueba con un recorte del precio y la ficha.')
      setText(extracted)
      setRevision(n => n + 1)
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(err instanceof Error && /^(Elige |La captura )/.test(err.message)
          ? err.message : 'No pudimos leer la captura. Prueba con otra imagen o pega el texto del aviso.')
      }
    } finally {
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  return (
    <section className="min-w-0 space-y-2" aria-label="Leer captura del aviso">
      {automatic && !busy && (shots !== null || !text) && (
        <div className="space-y-3 rounded-2xl border border-brand-200 bg-brand-50 p-4">
          {shots === null ? (
            <>
              <p className="text-sm font-semibold text-slate-900">VARA saca las capturas y lee los datos</p>
              <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700">
                <li>{source
                  ? <a href={source} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-700 underline">Abre el aviso<ExternalLink size={12} aria-hidden="true" className="ml-1 inline" /></a>
                  : 'Abre el aviso en otra pestaña'} y vuelve aquí.</li>
                <li>Toca el botón y elige la pestaña del aviso.</li>
                <li>Baja despacio hasta el final de la ficha y vuelve a VARA.</li>
              </ol>
              <button type="button" disabled={busy || disabled} onClick={() => void captureTab()}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-5 text-sm font-semibold text-white transition hover:bg-brand-800 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">
                <Camera size={16} aria-hidden="true" /> Capturar el aviso
              </button>
              <p className="text-xs text-slate-600">Solo se captura la pestaña que elijas. Las imágenes no salen de tu navegador.</p>
            </>
          ) : (
            <>
              <p role="status" className="text-sm font-medium text-slate-900">
                {shots === 0 ? 'Elige la pestaña del aviso y recórrela.' : `${shots} ${shots === 1 ? 'captura lista' : 'capturas listas'}. Sigue bajando o termina.`}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" disabled={!shots} onClick={() => tab.current?.finish()} className={cn(SECONDARY_BTN, 'disabled:opacity-50')}>Leer las capturas</button>
                <button type="button" onClick={() => tab.current?.cancel()} className="min-h-11 text-sm font-medium text-brand-700 underline">Cancelar</button>
              </div>
            </>
          )}
        </div>
      )}
      {automatic && text && !busy && shots === null && (
        <button type="button" disabled={disabled} onClick={() => void captureTab()} className={cn(SECONDARY_BTN, 'mr-2')}>
          <Camera size={16} aria-hidden="true" /> Volver a capturar
        </button>
      )}
      <label className={`${SECONDARY_BTN} cursor-pointer focus-within:ring-2 focus-within:ring-brand-600`}>
        <Camera size={16} aria-hidden="true" /> {text ? 'Cambiar captura' : automatic ? 'Ya tengo una captura' : 'Subir captura'}
        <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" disabled={busy || disabled || shots !== null} onChange={e => {
          const files = Array.from(e.currentTarget.files ?? [])
          e.currentTarget.value = ''
          if (files.length) void read(files)
        }} />
      </label>
      <textarea
        rows={1}
        aria-label="Pegar una captura del aviso"
        placeholder="O pega aquí una captura"
        className="block min-h-11 w-full resize-none rounded-xl border border-slate-300 px-3 py-2 text-sm"
        disabled={busy || disabled}
        value=""
        onChange={() => undefined}
        onPaste={e => {
          const files = Array.from(e.clipboardData.files).filter(item => item.type.startsWith('image/'))
          if (files.length) {
            e.preventDefault()
            void read(files)
          }
        }}
      />
      {busy && (
        <div className="flex flex-wrap items-center gap-3">
          <p role="status" className="text-sm text-slate-700">{progress ? `Leyendo captura… ${Math.round(progress * 100)} %` : 'Preparando la lectura…'}</p>
          <button type="button" className="min-h-11 text-sm font-medium text-brand-700 underline" onClick={() => {
            current.current?.abort()
            setBusy(false)
          }}>Cancelar</button>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
      {text && (
        <div ref={review} className="scroll-mt-20 rounded-2xl border border-brand-200 bg-white p-4">
          <h2 className="text-base font-semibold text-slate-900">Revisa los datos de la captura</h2>
          <p className="mt-1 text-sm text-slate-600">Confirma el precio y la moneda. Puedes corregir cualquier campo.</p>
          <ManualForm key={revision} mx={mx} onSubmit={onCapture} capture={listingCaptureFacts(text, mx)} disabled={busy || disabled} actionLabel={actionLabel} />
          <details className="mt-3 text-xs text-slate-600">
            <summary className="cursor-pointer font-medium">Ver texto detectado</summary>
            <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-3">{text}</pre>
          </details>
        </div>
      )}
    </section>
  )
}

export function EntryForm({
  onSubmit, busy, initialUrl = '', onPasteText, onManual, onImageCapture, mx = false,
}: {
  onSubmit: (url: string) => void
  busy: boolean
  initialUrl?: string
  /** Pegar el texto del aviso sin link (el acceso sin cuenta y sin depender de que el portal deje leer). */
  onPasteText?: (text: string, url?: string) => void
  /** Cargar precio y datos a mano. */
  onManual?: (m: ManualListing, url?: string) => void
  onImageCapture?: OnCapture
  mx?: boolean
}) {
  const [url, setUrl] = useState(initialUrl)
  const [mode, setMode] = useState<null | 'texto' | 'manual'>(null)
  const [text, setText] = useState('')
  // La carga manual queda montada (oculta) una vez abierta: cerrar o cambiar de modo no borra lo escrito.
  const [manualSeen, setManualSeen] = useState(false)
  const toggle = (m: 'texto' | 'manual') => { if (m === 'manual') setManualSeen(true); setMode(cur => (cur === m ? null : m)) }

  return (
    <div className="pt-2 sm:pt-10">
      <div className="vara-rise relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-950 via-brand-900 to-brand-700 p-6 text-white shadow-product sm:p-10">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-brand-500/30 blur-3xl" />
        <p className="relative [@media(max-height:520px)]:hidden text-xs font-semibold uppercase tracking-widest text-brand-200">Análisis en segundos</p>
        <h1 className="font-display relative mt-3 text-3xl font-extrabold leading-tight text-balance sm:text-5xl [@media(max-height:520px)]:mt-0 [@media(max-height:520px)]:text-2xl">
          ¿Vale la pena esta propiedad?
        </h1>
        <p className="relative mt-3 [@media(max-height:520px)]:hidden max-w-xl text-base text-brand-100 sm:text-lg">
          Pegá el link del aviso y mirá cuánto te costaría avanzar, dónde cae el precio y qué preguntar antes de visitar.
        </p>
        <form
          data-tour="buy-analyze"
          className="relative mt-6 flex flex-col gap-3 sm:flex-row"
          onSubmit={e => { e.preventDefault(); if (url.trim() && !busy) onSubmit(url) }}
        >
          <label htmlFor="link-aviso" className="sr-only">Link de la propiedad</label>
          <div className="relative min-w-0 flex-1">
            <Link2 size={18} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="link-aviso"
              value={url}
              onChange={e => setUrl(e.target.value)}
              type="url"
              inputMode="url"
              autoFocus
              autoComplete="off"
              placeholder="Pegá acá el link del aviso"
              aria-label="Link de la propiedad"
              className="h-14 w-full rounded-2xl bg-white pl-11 pr-4 text-base text-slate-900 outline-none ring-2 ring-transparent placeholder:text-slate-500 focus:ring-brand-300"
            />
          </div>
          <button type="submit" disabled={!url.trim() || busy}
            className="font-display inline-flex h-14 items-center justify-center gap-2 rounded-full bg-white px-6 text-base font-bold text-brand-800 shadow-sm transition hover:bg-brand-50 active:scale-[0.99] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            Analizar <ArrowRight size={18} aria-hidden="true" />
          </button>
        </form>
        <p className="relative mt-3 text-xs text-brand-200">Sin cuenta ni formularios. Si el portal bloquea la lectura, podés pegar el encabezado o cargar los datos principales.</p>
      </div>

      {(onPasteText || onManual) && (
        <div className="mt-4">
          <p className="text-sm text-slate-600">¿El portal no deja leer el link, o no lo tenés?</p>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:flex">
            {onPasteText && (
              <button type="button" onClick={() => toggle('texto')} aria-expanded={mode === 'texto'} className={SECONDARY_BTN}>
                <ClipboardPaste size={16} aria-hidden="true" /> Pegar el texto
              </button>
            )}
            {onManual && (
              <button type="button" onClick={() => toggle('manual')} aria-expanded={mode === 'manual'} className={SECONDARY_BTN}>
                <PencilLine size={16} aria-hidden="true" /> Cargar a mano
              </button>
            )}
          </div>
          {onImageCapture && <div className="mt-2"><ImageCapture mx={mx} url={url} onCapture={listing => onImageCapture(listing, url)} /></div>}
          {mode === 'texto' && onPasteText && (
            <div className="mt-3 rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-sm text-slate-700">{ENTRY_COPY.pasteRecommendation}</p>
              <p className="mt-1 text-xs text-slate-500">{ENTRY_COPY.pasteSteps}</p>
              <textarea value={text} onChange={e => setText(e.target.value)} rows={6} aria-label="Texto de la publicación"
                placeholder="Pegá acá todo el texto de la publicación…"
                className="mt-3 w-full rounded-xl border border-slate-500 bg-white p-3 text-sm outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-200" />
              <PastePreview text={text} mx={mx} />
              <button type="button" disabled={!canAnalyzePastedText(text, { mx })} onClick={() => onPasteText(text, url)}
                className="mt-3 inline-flex min-h-11 items-center justify-center rounded-full bg-brand-700 px-5 text-sm font-semibold text-white transition hover:bg-brand-800 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">
                Analizar con este texto
              </button>
              {text.trim().length > 0 && !canAnalyzePastedText(text, { mx }) && (
                <p className="mt-2 text-xs text-amber-800">{ENTRY_COPY.incompleteText}</p>
              )}
            </div>
          )}
          {manualSeen && onManual && (
            <div className={cn('mt-3 rounded-2xl border border-slate-200 bg-white p-4', mode !== 'manual' && 'hidden')}>
              <p className="text-sm font-medium text-slate-800">Cargá los datos del aviso</p>
              <ManualForm mx={mx} onSubmit={listing => onManual(listing, url)} />
            </div>
          )}
        </div>
      )}
      <ul className="mt-5 grid gap-2.5 sm:grid-cols-3">
        {BENEFITS.map(({ Icon, title, text: t }, i) => (
          <li key={title} className="vara-rise flex gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-card" style={{ animationDelay: `${120 + i * 70}ms` }}>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><Icon size={20} aria-hidden="true" /></span>
            <span>
              <span className="block text-sm font-semibold text-slate-900">{title}</span>
              <span className="mt-0.5 block text-sm text-slate-600">{t}</span>
            </span>
          </li>
        ))}
      </ul>

    </div>
  )
}

// ───────────────────────── Superficie dudosa: confirmarla en un toque ─────────────────────────

/**
 * El aviso declara una superficie que no tiene sentido (por ejemplo 108 ha para una casa). VARA la apartó del
 * análisis y lo dice acá, con el dato que sí se pueda confirmar en un toque. Nada se aplica sin que la persona lo toque.
 */
export function SurfaceWarningCard({
  warnings, onConfirm,
}: { warnings?: SurfaceWarning[]; onConfirm?: (p: UserOverrides) => Promise<void> | void }) {
  const [m2, setM2] = useState('')
  const list = uniqueWarnings(warnings)
  if (list.length === 0) return null
  const w = list[0]
  const n = Number(m2.replace(/[^\d]/g, ''))
  return (
    <div role="alert" className="mt-6 min-w-0 max-w-full rounded-2xl border border-amber-300 bg-amber-50 p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-amber-900">
        <AlertTriangle size={16} aria-hidden /> Detecté un dato raro en el aviso
      </p>
      <p className="mt-1 text-sm text-amber-900">{w.message}</p>
      {onConfirm && (
        <div className="mt-3 flex min-w-0 flex-col items-stretch gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          {w.suggestedLotM2 && (
            <button type="button" onClick={() => onConfirm({ landArea: w.suggestedLotM2 })}
              className="rounded-lg bg-amber-900 px-3 py-2 text-sm font-medium text-white min-h-11">
              Es un lote de {w.suggestedLotM2.toLocaleString('es-AR')} m²
            </button>
          )}
          <input value={m2} onChange={e => setM2(e.target.value)} inputMode="numeric" aria-label="Superficie cubierta en metros cuadrados"
            placeholder="m² cubiertos" className="w-full min-w-0 rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm min-h-11 sm:w-32" />
          <button type="button" disabled={!Number.isFinite(n) || n < 10 || n > 20_000}
            onClick={() => onConfirm({ coveredArea: n })}
            className="rounded-lg border border-amber-900 px-3 py-2 text-sm font-medium text-amber-900 disabled:opacity-40 min-h-11">
            Confirmar
          </button>
        </div>
      )}
    </div>
  )
}

// ───────────────────────── Progreso real, no simulado ─────────────────────────

function Step({ done, active, children }: { done: boolean; active: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 text-base">
      {done ? <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"><Check size={15} aria-hidden="true" /></span>
        : active ? <Loader2 size={24} className="animate-spin text-brand-600" aria-hidden="true" />
        : <span className="h-6 w-6 rounded-full border-2 border-slate-300" aria-hidden="true" />}
      <span className={cn(done || active ? 'font-medium text-slate-900' : 'text-slate-500')}>{children}</span>
    </li>
  )
}

/** Cada paso aparece cuando existe de verdad. Si no hay dato, no hay barra de progreso. */
export function ProgressPanel({
  state, onConfirm, onPaste, onManual, onImageCapture, onPause, onRetry, mx = false,
}: {
  state: BuyState
  onConfirm?: (p: UserOverrides) => Promise<void> | void
  onPaste?: (text: string) => void
  onManual?: (m: ManualListing) => void
  onImageCapture?: OnCapture
  /** Se llama al abrir pegar/manual: la lectura del link deja de contar (no pisa lo que se escribe). */
  onPause?: () => void
  /** Volver a leer el link después de haber dejado de esperar. */
  onRetry?: () => void
  mx?: boolean
}) {
  const [pasted, setPasted] = useState('')
  const [slow, setSlow] = useState(false)
  const [mode, setMode] = useState<null | 'texto' | 'manual' | 'captura'>(null)
  const [paused, setPaused] = useState(false)
  const [manualSeen, setManualSeen] = useState(false)
  const open = (m: 'texto' | 'manual') => {
    if (m === 'manual') setManualSeen(true)
    if (!paused) { onPause?.(); setPaused(true) }
    setMode(cur => (cur === m ? null : m))
  }
  const s = state.subject
  const f = s?.fields
  // Si pasan unos segundos sin ficha, la salida (pegar el texto o cargar a mano) se muestra sola, sin esperar el error.
  useEffect(() => {
    if (s) return
    const t = setTimeout(() => setSlow(true), 5000)
    return () => clearTimeout(t)
  }, [s])

  const where = f ? [f.community?.value, f.neighborhood?.value, f.city?.value].filter(Boolean).join(' · ') : ''
  const price = f?.price?.value && f.currency?.value ? money(f.price.value, f.currency.value) : null
  const facts = f ? [
    f.kind?.value ? KIND_TEXT[f.kind.value] : null,
    f.bedrooms?.value ? `${f.bedrooms.value} ${s?.country === 'MX' ? 'rec.' : 'dorm.'}` : null,
    f.coveredArea?.value ? `${f.coveredArea.value} m² ${s?.country === 'MX' ? 'const.' : 'cub.'}` : null,
  ].filter(Boolean) : []

  return (
    <div className="pt-6 sm:pt-12" role="status" aria-live="polite">
      <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">Analizando</p>
      <h1 className="font-display mt-1 text-2xl font-extrabold text-slate-900">
        {s ? 'Encontré tu propiedad' : 'Leyendo el aviso…'}
      </h1>

      <div className="mt-5 rounded-3xl border border-slate-200 bg-white p-4 shadow-card">
        {s ? (
          <div className="vara-rise flex items-start gap-4">
            {s.photos[0] && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={s.photos[0]} alt="" className="h-20 w-20 shrink-0 rounded-2xl bg-slate-100 object-cover" />
            )}
            <div className="min-w-0">
              <p className="font-semibold text-slate-900">{f?.title?.value ?? 'Propiedad'}</p>
              {where && <p className="text-sm text-slate-500">{where}</p>}
              <p className="mt-1 text-sm font-medium text-slate-700">{[price, ...facts].filter(Boolean).join(' · ')}</p>
            </div>
          </div>
        ) : (
          // Reserva el lugar de la ficha: no inventa datos, solo muestra que se está leyendo.
          <div className="flex items-start gap-4" aria-hidden="true">
            <div className="vara-shimmer h-20 w-20 shrink-0 rounded-2xl" />
            <div className="flex-1 space-y-2 pt-1">
              <div className="vara-shimmer h-4 w-3/4 rounded" />
              <div className="vara-shimmer h-3 w-1/2 rounded" />
              <div className="vara-shimmer h-3 w-2/3 rounded" />
            </div>
          </div>
        )}
      </div>

      <SurfaceWarningCard warnings={state.warnings} onConfirm={onConfirm} />

      {state.insight && <p className="mt-5 text-lg text-slate-800">{state.insight}</p>}

      <ul className="mt-6 space-y-3">
        <Step done={!!s} active={!s}>{s ? 'Leí la publicación' : 'Leyendo la publicación'}</Step>
        <Step done={!!state.evidence} active={!!s && !state.evidence}>
          {state.evidence
            ? `Encontré ${state.evidence.strongMatches} aviso${state.evidence.strongMatches === 1 ? '' : 's'} comparable${state.evidence.strongMatches === 1 ? '' : 's'}`
            : 'Buscando avisos comparables'}
        </Step>
        <Step done={state.phase === 'done'} active={!!state.evidence && state.phase !== 'done'}>Armando la conclusión</Step>
      </ul>

      {/* Salida rápida: algunos portales demoran o no dejan leer. Se ofrece mientras se lee, sin esperar el error. */}
      {!s && slow && (onPaste || onManual) && (
        <div className="vara-rise mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4" data-testid="slow-read">
          <p className="font-semibold text-amber-900">Está tardando más de lo normal</p>
          <p className="mt-1 text-sm text-amber-900/80">Algunos portales demoran o no dejan leer el aviso. Podés seguir sin esperar:</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            {onPaste && (
              <button type="button" onClick={() => open('texto')} aria-expanded={mode === 'texto'} className={SECONDARY_BTN}>
                <ClipboardPaste size={16} aria-hidden="true" /> Pegar el texto del aviso
              </button>
            )}
            {onManual && (
              <button type="button" onClick={() => open('manual')} aria-expanded={mode === 'manual'} className={SECONDARY_BTN}>
                <PencilLine size={16} aria-hidden="true" /> Cargar los datos a mano
              </button>
            )}
          </div>
          {onImageCapture && <div className="mt-2"><ImageCapture mx={mx} onCapture={onImageCapture} onStart={() => {
            if (!paused) { onPause?.(); setPaused(true) }
            setMode('captura')
          }} /></div>}
          {paused && (
            <div className="mt-3">
              <p className="text-sm text-amber-900/90">Dejé de esperar el link para que cargues tus datos tranquilo.</p>
              {/* Volver a leer solo con el formulario cerrado: si no, la respuesta del reintento podría reemplazar lo que se está escribiendo.
                  Al cerrar el reintento deja de estar "en pausa": volver a abrir pegar/manual pausa de nuevo y anula la lectura en curso. */}
              {onRetry && mode === null && (
                <button type="button" onClick={() => { setPaused(false); onRetry() }} className="inline-flex min-h-11 items-center font-semibold text-brand-700 underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
                  Volver a leer el link
                </button>
              )}
            </div>
          )}
          {mode === 'texto' && onPaste && (
            <div className="mt-3">
              <p className="text-sm text-slate-700">{ENTRY_COPY.pasteRecommendation}</p>
              <p className="mt-1 text-xs text-slate-500">{ENTRY_COPY.pasteSteps}</p>
              <textarea value={pasted} onChange={e => setPasted(e.target.value)} rows={5} aria-label="Texto del aviso"
                className="mt-2 w-full rounded-xl border border-slate-500 bg-white p-3 text-sm outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-200" />
              <button type="button" disabled={!canAnalyzePastedText(pasted, { mx })} onClick={() => onPaste(pasted)}
                className="mt-2 inline-flex min-h-11 items-center justify-center rounded-full bg-brand-700 px-5 text-sm font-semibold text-white transition hover:bg-brand-800 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">
                Analizar este texto
              </button>
              {pasted.trim().length > 0 && !canAnalyzePastedText(pasted, { mx }) && <p className="mt-1 text-xs text-amber-800">{ENTRY_COPY.incompleteText}</p>}
            </div>
          )}
          {manualSeen && onManual && (
            <div className={cn('mt-3 rounded-xl bg-white p-3', mode !== 'manual' && 'hidden')}>
              <ManualForm mx={mx} onSubmit={onManual} />
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ───────────────────────── Aviso bloqueado: pegar el texto ─────────────────────────

export interface ManualListing {
  price: number
  currency: 'USD' | 'ARS' | 'MXN'
  title?: string
  totalM2?: number
  rooms?: number
  bathrooms?: number
  coveredM2?: number
  bedrooms?: number
  where?: string
}

/** Último recurso: cinco datos a mano. Con eso ya hay costo total y preguntas. */
function ManualForm({ mx, onSubmit, capture, disabled = false, actionLabel = 'Analizar con estos datos' }: {
  mx: boolean; onSubmit: (m: ManualListing) => void; capture?: ReturnType<typeof parseListingText>; disabled?: boolean; actionLabel?: string
}) {
  const currencies = capture ? (['USD', 'ARS', 'MXN'] as const) : mx ? (['MXN', 'USD'] as const) : (['USD', 'ARS'] as const)
  const recognizedCurrency = currencies.find(value => value === capture?.currency)
  const [price, setPrice] = useState(String(capture?.price ?? ''))
  const [currency, setCurrency] = useState<ManualListing['currency'] | ''>(capture ? recognizedCurrency ?? '' : currencies[0])
  const [title, setTitle] = useState(capture?.title ?? '')
  const [total, setTotal] = useState(String(capture?.totalM2 ?? ''))
  const [rooms, setRooms] = useState(String(capture?.rooms ?? ''))
  const [baths, setBaths] = useState(String(capture?.bathrooms ?? ''))
  const [m2, setM2] = useState(String(capture?.coveredM2 ?? ''))
  const [beds, setBeds] = useState(String(capture?.bedrooms ?? ''))
  const [where, setWhere] = useState('')
  const toNum = (s: string) => /^[\d.,]+$/.test(s.trim()) ? parseAmount(s) : undefined
  const p = toNum(price)
  return (
    <form className="mt-3 grid gap-3 sm:grid-cols-2"
      onSubmit={e => {
        e.preventDefault()
        if (p && currency && !disabled) onSubmit({
          price: p, currency, coveredM2: toNum(m2), bedrooms: toNum(beds), where: where.trim() || undefined,
          title: title.trim() || undefined, totalM2: toNum(total), rooms: toNum(rooms), bathrooms: toNum(baths),
        })
      }}>
      {capture && <label className="text-sm text-slate-600 sm:col-span-2">Título
        <input value={title} maxLength={140} onChange={e => setTitle(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-500 px-3 py-2 text-sm min-h-11" />
      </label>}
      <label className="text-sm text-slate-600">Precio publicado
        <div className="mt-1 flex gap-2">
          <select value={currency} onChange={e => setCurrency(e.target.value as ManualListing['currency'])} aria-label="Moneda"
            required className="rounded-lg border border-slate-500 bg-white px-2 py-2 text-sm min-h-11">
            {capture && <option value="">Moneda</option>}
            {currencies.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <input aria-label="Precio publicado" value={price} onChange={e => setPrice(e.target.value)} inputMode="decimal" required placeholder={mx ? '4500000' : '185000'}
            className="min-w-0 flex-1 rounded-lg border border-slate-500 px-3 py-2 text-sm min-h-11" />
        </div>
      </label>
      {capture && (
        <div className="grid grid-cols-3 gap-2 sm:col-span-2">
          {([
            ['m² totales', total, setTotal], ['Ambientes', rooms, setRooms], ['Baños', baths, setBaths],
          ] as const).map(([label, value, set]) => (
            <label key={label} className="min-w-0 text-sm text-slate-600">{label}
              <input value={value} onChange={e => set(e.target.value)} inputMode="decimal"
                className="mt-1 min-h-11 w-full rounded-lg border border-slate-500 px-3 py-2 text-sm" />
            </label>
          ))}
        </div>
      )}
      <label className="text-sm text-slate-600">{mx ? 'Colonia o ciudad' : 'Barrio o ciudad'}
        <input value={where} onChange={e => setWhere(e.target.value)} placeholder={mx ? 'Polanco, CDMX' : 'Palermo, CABA'}
          className="mt-1 w-full rounded-lg border border-slate-500 px-3 py-2 text-sm min-h-11" />
      </label>
      <label className="text-sm text-slate-600">{mx ? 'm² construidos' : 'm² cubiertos'}
        <input value={m2} onChange={e => setM2(e.target.value)} inputMode="numeric"
          className="mt-1 w-full rounded-lg border border-slate-500 px-3 py-2 text-sm min-h-11" />
      </label>
      <label className="text-sm text-slate-600">{mx ? 'Recámaras' : 'Dormitorios'}
        <input value={beds} onChange={e => setBeds(e.target.value)} inputMode="numeric"
          className="mt-1 w-full rounded-lg border border-slate-500 px-3 py-2 text-sm min-h-11" />
      </label>
      <button type="submit" disabled={!p || !currency || disabled}
        className="rounded-full bg-brand-700 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50 sm:col-span-2 sm:justify-self-start">
        {actionLabel}
      </button>
    </form>
  )
}

/** Lo que VARA ya entendió del texto pegado, al instante y sin enviar nada: es la prueba de que "lo leemos igual". */
function PastePreview({ text, mx }: { text: string; mx: boolean }) {
  const { data, warnings } = reviewSurfaces(parseListingText(text, { mx }))
  const facts = [
    data.price ? `${data.currency === 'USD' ? 'US$' : data.currency === 'MXN' ? 'MX$' : '$'} ${data.price.toLocaleString('es-AR')}` : null,
    data.rooms ? `${data.rooms} ambientes` : null,
    data.bedrooms ? `${data.bedrooms} ${mx ? 'recámaras' : 'dormitorios'}` : null,
    data.bathrooms ? `${data.bathrooms} baños` : null,
    data.coveredM2 ? `${data.coveredM2.toLocaleString('es-AR')} m² ${mx ? 'construidos' : 'cubiertos'}` : null,
    data.totalM2 ? `${data.totalM2.toLocaleString('es-AR')} m² totales` : null,
  ].filter(Boolean)
  if (!text.trim()) return null
  return (
    <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3" role="status" aria-live="polite">
      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-800"><Check size={14} aria-hidden /> {ENTRY_COPY.previewTitle}</p>
      {data.title && <p className="mt-1 text-sm font-medium text-slate-900">{data.title}</p>}
      {facts.length > 0 ? <p className="mt-0.5 text-sm text-slate-700">{facts.join(' · ')}</p> : <p className="mt-1 text-sm text-amber-800">{ENTRY_COPY.incompleteText}</p>}
      {facts.length > 0 && !canAnalyzePastedText(text, { mx }) && <p className="mt-2 text-xs text-amber-800">{ENTRY_COPY.incompleteText}</p>}
      <p className="mt-2 text-xs text-slate-600">{ENTRY_COPY.recognizedMissing}</p>
      {uniqueWarnings(warnings).map(w => (
        <p key={w.field} className="mt-2 flex items-start gap-1.5 text-sm text-amber-900">
          <AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden /> <span>{w.message}</span>
        </p>
      ))}
    </div>
  )
}

export function BlockedPaste({
  message, onSubmit, mx = false, onManual, onImageCapture, url,
}: { message?: string; onSubmit: (text: string) => void; mx?: boolean; onManual?: (m: ManualListing) => void; onImageCapture?: OnCapture; url?: string }) {
  const [text, setText] = useState('')
  const [manual, setManual] = useState(false)
  const canOpen = !!url && /^https?:\/\//i.test(url)
  return (
    <div className="vara-rise pt-6 sm:pt-12">
      <div className="space-y-3 rounded-3xl border border-brand-200 bg-brand-50 p-5">
        <h1 className="font-display text-xl font-extrabold text-slate-900">
          {onImageCapture ? 'Analiza el aviso con una captura' : ENTRY_COPY.portalBlockedTitle}
        </h1>
        <p className="text-sm text-slate-700">
          {onImageCapture ? 'No pudimos leer la ficha desde el enlace. Con una captura donde se vean el precio y la superficie alcanza.' : message ?? ENTRY_COPY.portalBlockedBody}
        </p>
        {canOpen && <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">
          Abrir aviso original <ExternalLink size={13} aria-hidden />
        </a>}
      </div>
      {onImageCapture && <div className="mt-4"><ImageCapture mx={mx} url={url} onCapture={onImageCapture} /></div>}
      <textarea
        value={text}
        onChange={e => setText(e.target.value)}
        rows={6}
        aria-label="Texto de la publicación"
        placeholder="O pega el texto de la publicación…"
        className="mt-4 w-full rounded-xl border border-slate-500 bg-white p-3 text-sm outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-200"
      />
      <PastePreview text={text} mx={mx} />
      <button type="button" disabled={!canAnalyzePastedText(text, { mx })} onClick={() => onSubmit(text)}
        className="mt-3 inline-flex min-h-11 items-center justify-center rounded-full bg-brand-700 px-5 text-sm font-semibold text-white transition hover:bg-brand-800 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">
        Analizar con este texto
      </button>
      {text.trim().length > 0 && !canAnalyzePastedText(text, { mx }) && (
        <p className="mt-2 text-xs text-amber-800">{ENTRY_COPY.incompleteText}</p>
      )}
      {onManual && (
        <div className="mt-8 border-t border-slate-200 pt-5">
          {manual ? (
            <>
              <p className="text-sm font-medium text-slate-800">Cargá los datos del aviso</p>
              <ManualForm mx={mx} onSubmit={onManual} />
            </>
          ) : (
            <button type="button" onClick={() => setManual(true)} className="min-h-11 text-sm font-medium text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
              ¿No podés copiar el texto? Cargá el precio y los datos a mano
            </button>
          )}
        </div>
      )}
    </div>
  )
}

/** Espera asíncrona de Bright Data; siempre deja visible el plan B. */
export function BrightDataPanel({
  progress, message, mx, onSubmit, onManual, onImageCapture, onPause,
}: {
  progress?: { status: string; records?: number; errors?: number }
  message?: string
  mx: boolean
  onSubmit: (text: string) => void
  onManual: (m: ManualListing) => void
  onImageCapture?: OnCapture
  onPause?: () => void
}) {
  const [text, setText] = useState('')
  const [manual, setManual] = useState(false)
  const ready = canAnalyzePastedText(text, { mx })
  return (
    <div className="vara-rise pt-6 sm:pt-12">
      <div className="rounded-3xl border border-brand-200 bg-brand-50 p-5" role="status" aria-live="polite">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">Lectura en curso</p>
        <h1 className="font-display mt-1 text-xl font-extrabold text-slate-900">Estamos leyendo el aviso de Zonaprop</h1>
        <p className="mt-2 text-sm text-slate-700">Puede tardar alrededor de dos minutos. {progress?.status === 'ready' ? `Encontramos ${progress.records ?? 0} resultado${progress.records === 1 ? '' : 's'}.` : 'Podés seguir con el plan B en cualquier momento.'}</p>
        {message && <p className="mt-2 text-xs text-slate-600">{message}</p>}
      </div>
      <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4">
        <p className="text-sm font-semibold text-slate-800">¿Preferís no esperar?</p>
        <p className="mt-1 text-sm text-slate-600">Pegá el encabezado donde aparecen el precio y los metros; lo analizamos igual.</p>
        {onImageCapture && <div className="mt-3"><ImageCapture mx={mx} onCapture={onImageCapture} onStart={onPause} /></div>}
        <textarea value={text} onChange={e => setText(e.target.value)} rows={5} aria-label="Encabezado del aviso" className="mt-3 w-full rounded-xl border border-slate-500 p-3 text-sm" placeholder={mx ? 'Pega aquí el encabezado del anuncio…' : 'Pegá acá el encabezado del aviso…'} />
        <button type="button" disabled={!ready} onClick={() => onSubmit(text)} className="mt-2 min-h-11 rounded-full bg-brand-700 px-5 text-sm font-semibold text-white disabled:opacity-50">Analizar el texto pegado</button>
        <button type="button" onClick={() => setManual(!manual)} className="ml-3 min-h-11 text-sm font-semibold text-brand-700 underline">Cargar datos a mano</button>
        {manual && <ManualForm mx={mx} onSubmit={onManual} />}
      </div>
    </div>
  )
}

// ───────────────────────── Perfilado progresivo ─────────────────────────

const MUST_HAVES: { key: MustHave; label: string }[] = [
  { key: 'pool', label: 'Pileta' }, { key: 'garden', label: 'Jardín' },
  { key: 'parking', label: 'Cochera' }, { key: 'study', label: 'Escritorio' },
]

const MX_MUST_LABEL: Partial<Record<MustHave, string>> = { pool: 'Alberca', parking: 'Estacionamiento', study: 'Estudio' }

export function ProfilePrompt({
  onSubmit, onSkip, currency = 'USD', mx = false,
}: {
  onSubmit: (a: ProfileAnswers) => void | Promise<void>
  onSkip: () => void
  /** Moneda del aviso: el presupuesto se pide en la misma, así se puede comparar. */
  currency?: 'USD' | 'ARS' | 'MXN'
  mx?: boolean
}) {
  const [budget, setBudget] = useState('')
  const [location, setLocation] = useState('')
  const [bedrooms, setBedrooms] = useState('')
  const [must, setMust] = useState<MustHave[]>([])

  const toggle = (k: MustHave) => setMust(m => (m.includes(k) ? m.filter(x => x !== k) : [...m, k]))
  const num = (s: string) => { const n = Number(s.replace(/[^\d.]/g, '')); return isFinite(n) && n > 0 ? n : undefined }
  const empty = !budget && !location && !bedrooms && must.length === 0

  return (
    <div className="rounded-2xl border border-brand-200 bg-brand-50/50 p-5">
      <p className="font-semibold text-slate-900">Ya pude analizar la propiedad.</p>
      <p className="mt-1 text-sm text-slate-600">
        {mx ? 'Si me cuentas cuatro cosas sobre lo que buscas, también puedo decirte qué tan bien encaja contigo.' : 'Si me contás cuatro cosas sobre lo que buscás, también puedo decirte qué tan bien encaja con vos.'}
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <label className="text-sm text-slate-600">Presupuesto máximo ({currency})
          <input value={budget} onChange={e => setBudget(e.target.value)} inputMode="numeric"
            className="mt-1 w-full rounded-lg border border-slate-500 bg-white px-3 py-2 min-h-11" />
        </label>
        <label className="text-sm text-slate-600">{mx ? 'Zona o colonia' : 'Zona'}
          <input value={location} onChange={e => setLocation(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-500 bg-white px-3 py-2 min-h-11" />
        </label>
        <label className="text-sm text-slate-600">{mx ? 'Recámaras (mínimo)' : 'Dormitorios (mínimo)'}
          <input value={bedrooms} onChange={e => setBedrooms(e.target.value)} inputMode="numeric"
            className="mt-1 w-full rounded-lg border border-slate-500 bg-white px-3 py-2 min-h-11" />
        </label>
      </div>
      <fieldset className="mt-4">
        <legend className="text-sm text-slate-600">Imprescindibles</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {MUST_HAVES.map(m => (
            <button key={m.key} type="button" onClick={() => toggle(m.key)} aria-pressed={must.includes(m.key)}
              className={cn('min-h-11 rounded-full border px-4 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600',
                must.includes(m.key) ? 'border-brand-700 bg-brand-700 text-white' : 'border-slate-300 bg-white text-slate-700')}>
              {(mx && MX_MUST_LABEL[m.key]) || m.label}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="mt-5 flex items-center gap-4">
        <button type="button" disabled={empty}
          onClick={() => onSubmit({ budget: num(budget), budgetCurrency: currency, location, bedrooms: num(bedrooms), mustHaves: must })}
          className="rounded-full bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-40 min-h-11">
          Ver cómo encaja
        </button>
        <button type="button" onClick={onSkip} className="min-h-11 px-2 text-sm text-slate-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">Ahora no</button>
      </div>
      <p className="mt-3 text-xs text-slate-600">Se guarda solo en este navegador y no se incluye cuando {mx ? 'compartes' : 'compartís'} un análisis.</p>
    </div>
  )
}

// ───────────────────────── Sumar avisos parecidos ─────────────────────────

export function AddComparables({
  onAdd, highlight, mx = false,
}: {
  onAdd: (url: string, text?: string) => Promise<{ ok: boolean; message: string }>
  highlight: boolean
  mx?: boolean
}) {
  const [url, setUrl] = useState('')
  const [text, setText] = useState('')
  const [asText, setAsText] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)

  const submit = async () => {
    setBusy(true)
    setMsg(null)
    // Un aviso pegado como texto no tiene link: se le da uno único para que no se pisen entre sí.
    const r = await onAdd(asText ? `https://aviso.pegado/${Date.now()}` : url, asText ? text : undefined)
    setBusy(false)
    setMsg(r.message)
    if (r.ok) { setUrl(''); setText('') }
  }

  return (
    <div className={cn('rounded-xl border p-4', highlight ? 'border-amber-300 bg-amber-50/60' : 'border-slate-200 bg-white')}>
      <p className="flex items-center gap-1.5 text-sm font-medium text-slate-900"><Plus size={14} /> Sumar un aviso parecido</p>
      <p className="mt-0.5 text-sm text-slate-500">
        {highlight
          ? (mx ? 'Con dos o tres anuncios parecidos que hayas visto mejoraré mucho la referencia.' : 'Con dos o tres avisos parecidos que hayas visto mejoro mucho la referencia.')
          : (mx ? 'Si viste otro anuncio comparable, agrégalo y recalculo.' : 'Si viste otro aviso comparable, sumalo y recalculo.')}
      </p>
      {asText ? (
        <textarea value={text} onChange={e => setText(e.target.value)} rows={4} aria-label="Texto del aviso"
          className="mt-3 w-full rounded-lg border border-slate-500 bg-white p-2 text-sm" />
      ) : (
        <input value={url} onChange={e => setUrl(e.target.value)} type="url" placeholder="https://…" aria-label="Link del aviso"
          className="mt-3 w-full rounded-lg border border-slate-500 bg-white px-3 py-2 text-sm min-h-11" />
      )}
      <div className="mt-3 flex items-center gap-4">
        <button type="button" disabled={busy || (asText ? !canAnalyzePastedText(text) : !url.trim())} onClick={submit}
          className="rounded-lg bg-brand-700 px-3 py-2 text-sm font-medium text-white hover:bg-brand-800 disabled:opacity-40 min-h-11">
          {busy ? 'Leyendo…' : 'Sumar'}
        </button>
        <button type="button" onClick={() => setAsText(a => !a)} className="min-h-11 px-1 text-xs text-slate-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
          {asText ? 'Usar un link' : 'Pegar el texto del aviso'}
        </button>
      </div>
      {msg && <p role="status" className="mt-2 text-sm text-slate-600">{msg}</p>}
    </div>
  )
}
