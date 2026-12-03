'use client'
import { useState, useCallback, useEffect } from 'react'
import { useBrowserState, useHydrated } from '@/hooks/useHydrated'
import Link from 'next/link'
import { ArrowLeft, Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useOperations } from '@/hooks/useOperations'
import { ApiError, apiErrorMessage, safeJson, userFacingError } from '@/lib/api/client'
import { DRAFT_KEY, EMPTY_FORM, buildAdText, type Portal, type PublishForm, type Tab } from '@/components/publicar/model'
import { usePublishPhotos } from '@/components/publicar/usePublishPhotos'
import { DatosStep } from '@/components/publicar/DatosStep'
import { DatosWizard } from '@/components/publicar/DatosWizard'
import { PreviewStep } from '@/components/publicar/PreviewStep'
import { PublishStep } from '@/components/publicar/PublishStep'
import { markJourneyStepDone } from '@/hooks/useGuidedJourney'

export default function PublicarPage() {
  const { operations, activeTransactionData } = useOperations()
  const sellOp = operations.find(o => o.type === 'SELL') ?? null

  const [activeTab, setActiveTab] = useState<Tab>('datos')
  const [published, setPublished] = useState<string[]>([])
  const photosState = usePublishPhotos()
  const { photos } = photosState

  // Recupera el borrador guardado; si no hay, pre-fill con datos reales de la operación.
  const [form, setForm] = useBrowserState<PublishForm>(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY)
      if (saved) return { ...EMPTY_FORM, ...JSON.parse(saved) }
    } catch { /* borrador ilegible: se ignora */ }
    const prop = activeTransactionData?.property
    const partial: Partial<PublishForm> = {}
    if (prop?.price) partial.price = String(prop.price)
    if (prop?.surface) partial.surface = String(prop.surface)
    if (activeTransactionData?.city) partial.city = activeTransactionData.city
    if (activeTransactionData?.province) partial.neighborhood = activeTransactionData.province
    if (sellOp?.title) partial.title = sellOp.title
    // EMPTY_FORM tal cual (misma referencia) para no guardar un borrador vacío.
    return Object.keys(partial).length > 0 ? { ...EMPTY_FORM, ...partial } : EMPTY_FORM
  }, EMPTY_FORM, sellOp?.id ?? null)
  // La carga guiada (una pregunta por pantalla) es para quien llega con el aviso vacío; quien ya tiene borrador ve la página completa.
  const hydrated = useHydrated()
  const [guided, setGuided] = useState<boolean | null>(null)
  if (hydrated && guided === null) {
    let fresh = !activeTransactionData?.property?.price
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? 'null') as Partial<PublishForm> | null
      if (saved?.price || saved?.address) fresh = false
    } catch { /* borrador ilegible: se ignora */ }
    setGuided(fresh)
  }
  const [copyLoading, setCopyLoading] = useState(false)
  const [copyError, setCopyError] = useState<string | null>(null)
  const [highlights, setHighlights] = useState<string[]>([])
  const [copiedPortal, setCopiedPortal] = useState<string | null>(null)
  // Portal cuya pestaña bloqueó el navegador: se explica y se ofrece el enlace, en vez de dar por abierto lo que no se abrió.
  const [blockedPortal, setBlockedPortal] = useState<string | null>(null)

  useEffect(() => {
    if (form === EMPTY_FORM) return
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(form)) } catch {}
  }, [form])

  const set = (k: keyof PublishForm, v: string) => setForm(prev => ({ ...prev, [k]: v }))

  const generateCopy = async () => {
    setCopyLoading(true); setCopyError(null)
    try {
      const res = await fetch('/api/listing-copy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, notes: form.description }),
      })
      const data = await safeJson<{ title?: string; description?: string; highlights?: string[]; error?: string }>(res)
      if (!res.ok) throw new ApiError(apiErrorMessage(res.status, data.error), res.status)
      setForm(prev => ({
        ...prev,
        title: data.title || prev.title,
        description: data.description || prev.description,
      }))
      setHighlights(Array.isArray(data.highlights) ? data.highlights : [])
    } catch (e) {
      setCopyError(userFacingError(e, 'No pudimos generar el texto. No se perdió nada: probá de nuevo.'))
    } finally {
      setCopyLoading(false)
    }
  }

  const toggleFeature = (f: string) =>
    setForm(prev => ({
      ...prev,
      features: prev.features.includes(f)
        ? prev.features.filter(x => x !== f)
        : [...prev.features, f],
    }))

  /**
   * Abre el portal en pestaña nueva y copia el texto del aviso al portapapeles.
   * No promete ningún "coordinador" que no existe: la publicación la hace el usuario.
   */
  const handlePublish = useCallback(async (portal: Portal) => {
    // Se abre ANTES de cualquier espera: así el navegador lo cuenta como acción de la persona y no lo bloquea.
    // Sin "noopener" en la llamada devuelve la ventana (o null si la bloquearon); el opener se corta a mano.
    const opened = window.open(portal.url, '_blank')
    if (opened) { try { opened.opener = null } catch { /* mismo origen cruzado: ya está aislada */ } }
    setBlockedPortal(opened ? null : portal.id)
    if (opened) setPublished(prev => prev.includes(portal.id) ? prev : [...prev, portal.id])

    try {
      await navigator.clipboard.writeText(buildAdText(form))
      setCopiedPortal(portal.id)
      setTimeout(() => setCopiedPortal(p => p === portal.id ? null : p), 4000)
    } catch { /* el usuario puede copiar el texto manualmente */ }
  }, [form])

  const formComplete = Boolean(form.title && form.price && form.address && form.description)
  // Cargar los datos del aviso de verdad = tenerlos completos Y avanzar a «Revisión» (un borrador precargado no cuenta).
  useEffect(() => { if (formComplete && activeTab !== 'datos') markJourneyStepDone('sell-property') }, [formComplete, activeTab])
  const coverPhoto = photos.find(p => p.isCover) ?? photos[0] ?? null

  // Publicar es una secuencia, no tres secciones sueltas: primero cargás,
  // después revisás, recién entonces se publica. Los pasos numerados lo dicen.
  const steps: { id: Tab; label: string }[] = [
    { id: 'datos', label: 'Preparación' },
    { id: 'preview', label: 'Revisión' },
    { id: 'publicar', label: 'Publicación' },
  ]
  const currentStep = steps.findIndex(s => s.id === activeTab)

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <div className="max-w-3xl mx-auto px-4 lg:px-6 py-6">
        <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-800 text-sm mb-4 transition-colors">
          <ArrowLeft size={14} /> Volver al inicio
        </Link>

        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Preparar publicación</h1>
        <p className="text-sm text-slate-500 mt-1">
          Sos el dueño de tu aviso: cargá los datos, revisá cómo queda y publicalo en el portal que elijas, sin depender de una inmobiliaria.
        </p>

        {/* Pasos numerados */}
        <ol data-tour="sell-property" className="flex items-center gap-2 sm:gap-3 my-6">
          {steps.map((s, i) => {
            const done = i < currentStep
            const current = i === currentStep
            return (
              <li key={s.id} className="flex items-center gap-2 sm:gap-3 min-w-0">
                <button
                  onClick={() => setActiveTab(s.id)}
                  aria-current={current ? 'step' : undefined}
                  className="flex items-center gap-2 min-w-0 group"
                >
                  <span className={cn(
                    'flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors',
                    current ? 'bg-brand-700 text-white'
                      : done ? 'bg-brand-100 text-brand-700'
                      : 'bg-slate-200 text-slate-500'
                  )}>
                    {done ? <Check size={13} aria-hidden="true" /> : i + 1}
                  </span>
                  <span className={cn(
                    'text-sm truncate transition-colors',
                    current ? 'font-semibold text-slate-900' : 'text-slate-500 group-hover:text-slate-700'
                  )}>
                    {s.label}
                  </span>
                </button>
                {i < steps.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={cn('hidden sm:block h-px w-10 lg:w-20', done ? 'bg-brand-300' : 'bg-slate-200')}
                  />
                )}
              </li>
            )
          })}
        </ol>

      <div className="space-y-4">

        {activeTab === 'datos' && guided && (
          <DatosWizard form={form} set={set} toggleFeature={toggleFeature} onDone={() => setGuided(false)} />
        )}

        {activeTab === 'datos' && guided === false && (
          <DatosStep
            form={form} set={set} toggleFeature={toggleFeature} generateCopy={generateCopy}
            copyLoading={copyLoading} copyError={copyError} highlights={highlights}
            formComplete={formComplete} setActiveTab={setActiveTab} photosState={photosState}
          />
        )}

        {activeTab === 'preview' && (
          <PreviewStep form={form} photos={photos} coverPhoto={coverPhoto} setActiveTab={setActiveTab} />
        )}

        {activeTab === 'publicar' && (
          <PublishStep form={form} published={published} copiedPortal={copiedPortal} blockedPortal={blockedPortal} handlePublish={handlePublish} />
        )}

      </div>
    </div>
    </div>
  )
}
