'use client'

/**
 * Estado del flujo V3.
 *
 * Toda la inteligencia vive en `lib/analysis`; este hook solo conecta: lee el
 * aviso, corre el análisis, publica cada etapa apenas existe (para mostrar
 * valor sin esperar al final) y registra las señales de producto.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import type { ScrapeResult } from '@/app/api/scrape-property/route'
import { reviewSurfaces, type SurfaceWarning } from '@/lib/scrape/surfaces'
import { analyzeProperty } from '@/lib/analysis/run'
import { latestRun } from '@/lib/analysis/latestRun'
import { onePerKey } from '@/lib/onePerKey'
import { track, type EventName } from '@/lib/analysis/events'
import { trackFunnel } from '@/lib/funnel/track'
import { flattenSubject, listingFromScrape, type UserOverrides } from '@/lib/analysis/normalize'
import type { ListingFacts } from '@/lib/analysis/types'
import { withSubjectLocation } from '@/lib/scrape/locationFromTitle'
import { detectListingPortal } from '@/lib/scrape/listingSource'
import { exampleLocation } from '@/data/exampleListing'
import {
  addUserComparable, candidatesProvider, readUserComparables, removeUserComparable, removeUserComparableRemote, syncUserComparables,
  userListingsProvider, userPropertyFromScrape,
} from '@/lib/analysis/providers'
import { marketProvider } from '@/lib/analysis/market/provider'
import { buildPreferences, readPreferences, writePreferences, type ProfileAnswers } from '@/lib/analysis/prefs'
import { buildSharedAnalysis, encodeShared } from '@/lib/analysis/share'
import type {
  ComparableEvidence, ExtractionQuality, PropertyAnalysis, SubjectProperty,
} from '@/lib/analysis/types'
import type { PhotoConditionResult } from '@/lib/analysis/photoCondition'
import { splitWhere } from '@/lib/scrape/locationFromTitle'
import type { ManualListing } from './ManualForm'
import { resolveProvinceCode } from '@/lib/regulations'
import { ENTRY_COPY } from '@/lib/copy'
import { markJourneyStepDone } from '@/hooks/useGuidedJourney'

export type Phase = 'idle' | 'reading' | 'brightdata' | 'blocked' | 'analyzing' | 'done' | 'error'

export interface BuyState {
  phase: Phase
  url: string
  /** Mensaje para mostrar; nunca un error interno. */
  message?: string
  brightDataProgress?: { status: string; records?: number; errors?: number }
  onlineSearch?: { state: 'idle' | 'starting' | 'running' | 'ready' | 'error'; radiusM: number; found?: number; message?: string }
  photoCondition?: { state: 'idle' | 'loading' | 'ready' | 'error'; result?: PhotoConditionResult; message?: string }
  subject?: SubjectProperty
  extraction?: ExtractionQuality
  insight?: string
  evidence?: ComparableEvidence
  analysis?: PropertyAnalysis
  /** Superficies del aviso que parecen un error de carga: se apartaron del análisis hasta que la persona las confirme. */
  warnings?: SurfaceWarning[]
  /** true mientras se recalcula con datos nuevos, sin borrar lo que ya se ve. */
  refreshing: boolean
  saved: boolean
  discarded: boolean
}

const INITIAL: BuyState = { phase: 'idle', url: '', refreshing: false, saved: false, discarded: false }

function sessionId(): string {
  try {
    let id = sessionStorage.getItem('vara_v3_session')
    if (!id) {
      id = `s_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`
      sessionStorage.setItem('vara_v3_session', id)
    }
    return id
  } catch { return 'anon' }
}

export function useBuyAnalysis() {
  const [state, setState] = useState<BuyState>(INITIAL)
  const scrapeRef = useRef<ScrapeResult | null>(null)
  const overridesRef = useRef<UserOverrides>({})
  const submittedRef = useRef<Set<string>>(new Set())
  /** Comparables del ejemplo de la portada: entran al análisis pero no se guardan en «Avisos que sumaste». */
  const exampleComparablesRef = useRef<ListingFacts[]>([])
  /** Avisos que la persona sumó mirando el ejemplo: son los únicos suyos que entran en la comparación del ejemplo. */
  const exampleAddedRef = useRef<Set<string>>(new Set())
  const onlineComparablesRef = useRef<ListingFacts[]>([])
  const onlineSearchStartedRef = useRef(false)
  const startedAt = useRef(0)
  /** Número de la última lectura pedida: si la persona pega el texto mientras se lee el link, gana la más nueva. */
  const seqRef = useRef(0)
  /** Dos recálculos del mismo aviso pueden cruzarse: solo publica el último que arrancó. */
  const nextRunRef = useRef(latestRun())
  /** Guardado del análisis: se define más abajo; el análisis terminado lo llama para que un invitado no lo pierda al ir a «Entrar». */
  const autoSaveRef = useRef<(() => Promise<boolean>) | null>(null)
  /** Completar comparables de la zona en segundo plano: se define más abajo, después de `rerun`. */
  const topUpRef = useRef<((scrape: ScrapeResult, seq: number) => Promise<void>) | null>(null)
  /** El análisis en pantalla es el ejemplo de la portada (no es una propiedad de la persona). */
  const isExampleRef = useRef(false)
  /** Lectura ya guardada: guardar dos veces el mismo análisis no crea un segundo candidato. */
  const savedScrapeRef = useRef<ScrapeResult | null>(null)

  const ev = useCallback((name: EventName, props?: Parameters<typeof track>[2]) => {
    track(name, sessionId(), props)
  }, [])

  const run = useCallback(async (scrape: ScrapeResult, refresh: boolean, seq: number) => {
    scrapeRef.current = scrape
    if (scrape.brightDataWarnings?.length) setState(s => ({ ...s, message: scrape.brightDataWarnings!.join(' ') }))
    // Latencia medida desde que la persona pegó el link (incluye leer el aviso).
    const t0 = refresh ? Date.now() : startedAt.current || Date.now()

    const isLatest = nextRunRef.current()
    try {
      // Sin esperar acá: con sesión esta carga va a la base, y la propiedad tiene que verse antes.
      const candidates = import('@/lib/candidates/store').then(m => m.loadCandidates()).catch(() => [])
      const province = (() => {
        try { return resolveProvinceCode(localStorage.getItem('vara_province') ?? '') } catch { return undefined }
      })()

      // Un caso de ejemplo se compara solo con los avisos que la página lista: si sumara el mercado, el texto diría 6 y el análisis 22.
      const providers = isExampleRef.current && exampleComparablesRef.current.length
        ? [
            { name: 'Avisos del ejemplo', fetch: async () => exampleComparablesRef.current },
            userListingsProvider(readUserComparables().filter(l => exampleAddedRef.current.has(l.id))),
          ]
        : [
            candidatesProvider(candidates),
            userListingsProvider(readUserComparables()),
            ...(onlineComparablesRef.current.length ? [{ name: 'Comparables online (Zonaprop)', fetch: async () => onlineComparablesRef.current }] : []),
            marketProvider(),
          ]

      await analyzeProperty({
        scrape,
        providers,
        preferences: readPreferences(),
        provinceCode: province,
        overrides: overridesRef.current,
        elapsedBeforeMs: refresh ? 0 : Date.now() - t0,
        onStage: e => {
          if (seq !== seqRef.current || !isLatest()) return // una lectura más nueva (texto pegado) ya tomó la pantalla
          if (refresh && e.stage !== 'done') return
          if (e.stage === 'property') {
            setState(s => ({ ...s, phase: 'analyzing', subject: e.subject, extraction: e.extraction }))
            ev('property_extracted', { ms: Date.now() - t0, completeness: e.extraction.completeness })
          } else if (e.stage === 'insight') {
            setState(s => ({ ...s, insight: e.text }))
            ev('first_insight_shown', { ms: Date.now() - t0 })
          } else if (e.stage === 'comparables') {
            setState(s => ({ ...s, evidence: e.evidence }))
            ev('comparables_found', { strong: e.evidence.strongMatches, scope: e.evidence.geographicScope })
          } else {
            setState(s => ({
              ...s, phase: 'done', analysis: e.analysis, subject: e.analysis.subjectProperty,
              evidence: e.analysis.comparableEvidence, refreshing: false,
            }))
            // Un invitado no pierde el análisis al ir a «Entrar»: se guarda solo en este navegador. Con sesión o con el ejemplo, no se guarda sin que lo pida.
            if (!refresh && !isExampleRef.current) void autoSaveRef.current?.()
            if (!refresh) {
              // Un caso de ejemplo (/casos/…) no es una propiedad de la persona: no suma en «Analizaron».
              if (!isExampleRef.current) trackFunnel('analyze_done', {
                country: e.analysis.subjectProperty.country,
                confidence: e.analysis.pricePositioning.confidence,
                has_total: e.analysis.estimatedTransactionCost.totalRange !== null,
              })
              if (!refresh && !isExampleRef.current) markJourneyStepDone('buy-analyze') // un análisis de VERDAD, no el ejemplo ni una actualización
              ev('analysis_completed', {
                ms: Date.now() - t0,
                confidence: e.analysis.pricePositioning.confidence,
                nba: e.analysis.nextBestAction.type,
              })
            }
          }
        },
      })
    } catch {
      if (seq !== seqRef.current || !isLatest()) return
      if (!refresh && !isExampleRef.current) trackFunnel('analyze_failed', { reason: 'error', portal: scrape.portal })
      setState(s => ({
        ...s, phase: s.analysis ? 'done' : 'error', refreshing: false,
        message: 'No pudimos completar el análisis. Probá de nuevo en un momento.',
      }))
    }
  }, [ev])

  /** Lee el aviso (por link o por texto pegado) y arranca el análisis. */
  const submit = useCallback(async (
    url: string, pastedText?: string,
    opts?: { example?: boolean; comparables?: ReadonlyArray<{ url: string; text: string }> },
  ) => {
    const clean = url.trim()
    if (!clean) return
    exampleComparablesRef.current = []
    exampleAddedRef.current = new Set()
    isExampleRef.current = !!opts?.example
    onlineComparablesRef.current = []
    onlineSearchStartedRef.current = false
    // El ejemplo de la portada no es una propiedad de la persona: no cuenta en las métricas.
    if (!opts?.example) {
      ev('listing_submitted', { listingKey: clean })
      trackFunnel('analyze_start')
      if (submittedRef.current.size > 0 && !submittedRef.current.has(clean)) {
        ev('second_property_added', { listingKey: clean })
      }
      submittedRef.current.add(clean)
    }
    overridesRef.current = {}
    startedAt.current = Date.now()
    const seq = ++seqRef.current
    setState({ ...INITIAL, phase: 'reading', url: clean })

    try {
      const res = await fetch('/api/scrape-property', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: clean, text: pastedText }),
      })
      const scrape = (await res.json()) as ScrapeResult
      if (seq !== seqRef.current) return // llegó una lectura más nueva (texto pegado): esta ya no vale
      const readable = scrape.status === 'success' || scrape.status === 'partial' || scrape.status === 'expired'
      if (!readable) {
        let brightDataState: string | undefined
        let brightDataError: string | undefined
        if (scrape.portal === 'Zonaprop' && !scrape.status.startsWith('error')) {
          // La bandera se evalúa en el servidor: apagada significa que este POST
          // devuelve disabled y no realiza ninguna llamada externa.
          try {
            const started = await fetch('/api/brightdata/zonaprop', {
              method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: clean }),
            }).then(r => r.json() as Promise<{ state?: string; error?: string; jobId?: string; data?: { data: ScrapeResult['data']; photos: string[]; warnings: string[] } }>)
            brightDataState = started.state
            brightDataError = started.error
            if (seq !== seqRef.current) return
            if (started.state === 'cached' && started.data) {
              await run({ status: 'success', url: clean, portal: 'Zonaprop', method: 'brightdata', data: started.data.data, photos: started.data.photos, missingFields: [], brightDataWarnings: started.data.warnings }, false, seq)
              return
            }
            if (started.state === 'starting' && started.jobId) {
              setState(s => ({ ...s, phase: 'brightdata', message: 'Zonaprop está tardando; seguimos leyendo el aviso.', brightDataProgress: { status: 'starting' } }))
              for (let attempt = 0; attempt < 24; attempt++) {
                await new Promise(resolve => setTimeout(resolve, 5000))
                const status = await fetch(`/api/brightdata/zonaprop?jobId=${encodeURIComponent(started.jobId!)}`).then(r => r.json() as Promise<{ state?: string; progress?: { status: string; records?: number; errors?: number }; data?: { data: ScrapeResult['data']; photos: string[]; warnings: string[] } }>)
                if (seq !== seqRef.current) return
                setState(s => ({ ...s, brightDataProgress: status.progress ?? { status: status.state ?? 'running' } }))
                if (status.state === 'ready' && status.data) {
                  await run({ status: 'success', url: clean, portal: 'Zonaprop', method: 'brightdata', data: status.data.data, photos: status.data.photos, missingFields: [], brightDataWarnings: status.data.warnings }, false, seq)
                  return
                }
                if (status.state === 'failed' || status.state === 'expired') break
              }
            }
          } catch { /* plan B: pegar encabezado o cargar datos */ }
        }
        if (seq !== seqRef.current) return
        // Solo el nombre del portal: el link del aviso no se guarda.
        if (!opts?.example) trackFunnel('analyze_failed', { reason: 'unreadable', portal: scrape.portal })
        setState(s => ({
          ...s, phase: 'blocked',
          message: scrape.portal === 'Zonaprop' ? (brightDataState === 'disabled' ? ENTRY_COPY.portalBlockedBody : brightDataError ?? scrape.errorMessage ?? ENTRY_COPY.portalBlockedBody) : scrape.errorMessage ?? 'No pudimos leer ese aviso. Probá pegando el texto de la publicación.',
        }))
        return
      }
      if (scrape.warnings?.length) setState(s => ({ ...s, warnings: scrape.warnings }))
      if (opts?.example && pastedText) {
        const loc = exampleLocation(pastedText)
        scrape.data = { ...scrape.data, neighborhood: scrape.data?.neighborhood || loc.neighborhood, city: scrape.data?.city || loc.city }
      }
      if (opts?.example && opts.comparables?.length) {
        const read = await Promise.all(opts.comparables.map(async c => {
          try {
            const r = await fetch('/api/scrape-property', {
              method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ url: c.url, text: c.text }),
            })
            const cs = (await r.json()) as ScrapeResult
            const loc = exampleLocation(c.text)
            cs.data = { ...cs.data, neighborhood: cs.data?.neighborhood || loc.neighborhood, city: cs.data?.city || loc.city }
            const l = listingFromScrape(cs)
            return l.price ? l : null
          } catch { return null }
        }))
        if (seq !== seqRef.current) return
        exampleComparablesRef.current = read.filter((l): l is ListingFacts => l !== null)
      }
      await run(scrape, false, seq)
      if (!opts?.example) void topUpRef.current?.(scrape, seq)
    } catch {
      if (seq !== seqRef.current) return
      if (!opts?.example) trackFunnel('analyze_failed', { reason: 'error', portal: detectListingPortal(clean) })
      setState(s => ({ ...s, phase: 'error', message: 'No pudimos acceder al aviso. Probá de nuevo.' }))
    }
  }, [ev, run])

  /** La persona eligió pegar el texto o cargar a mano mientras se leía el link: se deja de esperar esa lectura,
   *  así su respuesta no reemplaza lo que está escribiendo. */
  const holdRead = useCallback(() => { seqRef.current++ }, [])

  /** Datos cargados a mano cuando el portal no deja leer el aviso. */
  const submitManual = useCallback(async (url: string, m: ManualListing, method: 'paste' | 'ocr' = 'paste') => {
    exampleComparablesRef.current = []
    isExampleRef.current = false
    onlineComparablesRef.current = []
    onlineSearchStartedRef.current = false
    ev('listing_submitted', { listingKey: url, manual: true })
    trackFunnel('analyze_start', { manual: true })
    const seq = ++seqRef.current
    overridesRef.current = {}
    startedAt.current = Date.now()
    const where = m.where?.slice(0, 120)
    const { data, warnings } = reviewSurfaces({
      title: m.title ?? (where ? `Propiedad en ${where}` : 'Propiedad'),
      price: m.price, currency: m.currency, coveredM2: m.coveredM2, bedrooms: m.bedrooms,
      totalM2: m.totalM2, rooms: m.rooms, bathrooms: m.bathrooms, ...splitWhere(where),
    })
    setState({ ...INITIAL, phase: 'analyzing', url, warnings })
    const scrape: ScrapeResult = {
      status: 'partial', url, portal: detectListingPortal(url), method, data, photos: m.photo ? [m.photo] : [], missingFields: [], warnings,
    }
    await run(scrape, false, seq)
  }, [ev, run])

  const rerun = useCallback(async () => {
    if (!scrapeRef.current) return
    setState(s => ({ ...s, refreshing: true }))
    await run(scrapeRef.current, true, seqRef.current)
  }, [run])

  const searchOnline = useCallback(async (subject: SubjectProperty, radiusM: number, seq: number) => {
    const facts = flattenSubject(subject, new Date())
    if (facts.country !== 'AR' || (!facts.neighborhood && !facts.city)) return
    setState(s => ({ ...s, onlineSearch: { state: 'starting', radiusM, message: `Buscando comparables online en ${Math.round(radiusM / 1000)} km…` } }))
    try {
      const started = await fetch('/api/v3/market/online', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ radiusM, subject: facts }),
      }).then(r => r.json() as Promise<{ state?: string; jobId?: string; message?: string }>)
      if (seq !== seqRef.current) return
      if (started.state !== 'starting' || !started.jobId) throw new Error(started.message || 'No se pudo iniciar la búsqueda online.')
      setState(s => ({ ...s, onlineSearch: { state: 'running', radiusM, message: `Buscando comparables online en ${Math.round(radiusM / 1000)} km…` } }))
      for (let attempt = 0; attempt < 30; attempt++) {
        await new Promise(resolve => setTimeout(resolve, 5000))
        const status = await fetch(`/api/v3/market/online?jobId=${encodeURIComponent(started.jobId)}`).then(r => r.json() as Promise<{ state?: string; listings?: ListingFacts[]; radiusM?: number; message?: string }>)
        if (seq !== seqRef.current) return
        if (status.state === 'ready') {
          onlineComparablesRef.current = status.listings ?? []
          setState(s => ({ ...s, onlineSearch: { state: 'ready', radiusM: status.radiusM ?? radiusM, found: onlineComparablesRef.current.length, message: onlineComparablesRef.current.length ? `Encontré ${onlineComparablesRef.current.length} avisos online dentro del radio.` : 'No encontré suficientes avisos con ubicación verificable dentro de este radio.' } }))
          if (scrapeRef.current) await run(scrapeRef.current, true, seq)
          return
        }
        if (status.state === 'failed' || status.state === 'expired' || status.state === 'disabled' || status.state === 'unavailable') throw new Error(status.message || 'No se pudo completar la búsqueda online.')
      }
      throw new Error('La búsqueda online tardó demasiado. Podés intentarlo de nuevo más tarde.')
    } catch (error) {
      if (seq !== seqRef.current) return
      setState(s => ({ ...s, onlineSearch: { state: 'error', radiusM, message: error instanceof Error ? error.message : 'No se pudo completar la búsqueda online.' } }))
    }
  }, [run])

  // La búsqueda online cuesta plata por pedido: no se dispara sola al terminar un análisis.
  // Las zonas sin comparables se completan con `topUpComparables`, que tiene lista cerrada y tope diario.

  const expandOnlineSearch = useCallback(async () => {
    const subject = state.analysis?.subjectProperty
    if (!subject) return
    onlineSearchStartedRef.current = true
    await searchOnline(subject, 10_000, seqRef.current)
  }, [searchOnline, state.analysis?.subjectProperty])

  const analyzePhotos = useCallback(async () => {
    const photos = state.subject?.photos.filter(photo => /^https:/.test(photo)).slice(0, 6) ?? []
    if (!photos.length) return
    setState(s => ({ ...s, photoCondition: { state: 'loading', message: 'Analizando el estado visible en las fotos…' } }))
    try {
      const res = await fetch('/api/analysis/photo-condition', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ photos }),
      })
      const body = await res.json() as PhotoConditionResult & { error?: string }
      if (!res.ok) throw new Error(body.error || 'No pudimos analizar las fotos.')
      setState(s => ({ ...s, photoCondition: { state: 'ready', result: body } }))
    } catch (error) {
      setState(s => ({ ...s, photoCondition: { state: 'error', message: error instanceof Error ? error.message : 'No pudimos analizar las fotos.' } }))
    }
  }, [state.subject?.photos])

  /**
   * Si la zona del aviso no tiene comparables, el servidor los trae en segundo plano (apagado por defecto en el servidor).
   * El análisis ya se mostró con lo que había; cuando llegan, se recalcula sin borrar lo que se ve.
   * Nunca recibe avisos: solo un estado, así que no sirve para bajar el catálogo.
   */
  const topUpComparables = useCallback(async (scrape: ScrapeResult, seq: number) => {
    // Cualquier portal conocido: el servidor completa la ZONA (barrio/ciudad del catálogo), no el aviso.
    if (!/^https:\/\//i.test(scrape.url) || !detectListingPortal(scrape.url)) return
    const t0 = Date.now()
    try {
      const d = scrape.data ?? {}
      const first = await fetch('/api/v3/market/live', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: scrape.url, neighborhood: d.neighborhood, city: d.city }),
      }).then(r => r.json() as Promise<{ state?: string }>)
      let state = first.state
      for (let i = 0; (state === 'started' || state === 'wait') && i < 30; i++) {
        await new Promise(resolve => setTimeout(resolve, 8000))
        if (seq !== seqRef.current) return // la persona pasó a otro aviso
        state = (await fetch(`/api/v3/market/live?url=${encodeURIComponent(scrape.url)}`).then(r => r.json() as Promise<{ state?: string }>)).state
      }
      if (seq !== seqRef.current) return
      if (state === 'ready') {
        ev('comparables_found', { live: true, ms: Date.now() - t0 })
        await rerun()
      }
    } catch { /* sin comparables nuevos el análisis queda como estaba */ }
  }, [ev, rerun])

  /** Suma un aviso parecido (link o texto) como evidencia. */
  const addComparable = useCallback(async (url: string, text?: string): Promise<{ ok: boolean; message: string }> => {
    try {
      const res = await fetch('/api/scrape-property', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim(), text }),
      })
      const scrape = (await res.json()) as ScrapeResult
      // Un aviso pegado como texto no trae barrio ni ciudad: se toman de la propiedad analizada solo si el texto los nombra.
      if (text) scrape.data = withSubjectLocation(scrape.data, scrapeRef.current?.data)
      const listing = listingFromScrape(scrape)
      if (!listing.price) {
        return { ok: false, message: scrape.errorMessage ?? 'Ese aviso no trae precio, así que no sirve para comparar.' }
      }
      if (!addUserComparable(listing)) return { ok: false, message: 'Tu navegador no dejó guardar ese aviso. Probá fuera del modo incógnito.' }
      exampleAddedRef.current.add(listing.id)
      await syncUserComparables() // con sesión, pasa a la cuenta antes de recalcular; sin sesión o sin tabla no hace nada
      ev('missing_data_action', { kind: 'add_comparable' })
      await rerun()
      // Sin barrio ni ciudad el aviso no se puede ubicar entre los comparables: se dice, en vez de prometer un recálculo que no lo cuenta.
      if (!listing.neighborhood && !listing.city) {
        return { ok: true, message: 'Lo sumé, pero el texto no dice el barrio ni la ciudad, así que todavía no cuenta para el rango. Pegá también la ubicación o usá el link del aviso.' }
      }
      return { ok: true, message: 'Sumado. Recalculé la comparación.' }
    } catch {
      return { ok: false, message: 'No pudimos leer ese aviso. Probá pegando el texto.' }
    }
  }, [ev, rerun])

  const removeComparable = useCallback(async (id: string) => {
    removeUserComparable(id)
    void removeUserComparableRemote(id)
    await rerun()
  }, [rerun])

  /** "LA SÉ": la persona confirma un dato. */
  const confirmField = useCallback(async (patch: UserOverrides) => {
    overridesRef.current = { ...overridesRef.current, ...patch }
    // Si la persona confirma una superficie, el aviso de "revisá la superficie" ya está resuelto.
    if (patch.coveredArea !== undefined || patch.totalArea !== undefined || patch.landArea !== undefined) {
      setState(s => ({ ...s, warnings: undefined }))
    }
    ev('missing_data_action', { kind: 'confirm', field: Object.keys(patch).join(',') })
    await rerun()
  }, [ev, rerun])

  const applyProfile = useCallback(async (answers: ProfileAnswers) => {
    writePreferences(buildPreferences(answers))
    ev('missing_data_action', { kind: 'profile' })
    await rerun()
  }, [ev, rerun])

  /** Devuelve true solo si la propiedad quedó guardada de verdad: la pantalla no debe confirmar un guardado que falló. */
  const savingRef = useRef(onePerKey<ScrapeResult, boolean>())
  const saveOnce = useCallback(async (scrape: ScrapeResult): Promise<boolean> => {
    if (savedScrapeRef.current === scrape) return true // ya guardado (p. ej. automáticamente)
    const seq = seqRef.current
    try {
      const { addCandidate } = await import('@/lib/candidates/store')
      const saved = await addCandidate(userPropertyFromScrape(scrape))
      if (!saved) return false // con sesión puede volver null; sin sesión, el navegador puede rechazar la escritura
      savedScrapeRef.current = scrape
      // Si mientras tanto se analizó otra propiedad, el «guardada» no le corresponde.
      if (seqRef.current === seq && scrapeRef.current === scrape) setState(s => ({ ...s, saved: true }))
      ev('property_saved')
      if (!isExampleRef.current) trackFunnel('property_saved')
      return true
    } catch {
      // Guardar nunca rompe el resultado, pero tampoco se confirma como hecho.
      return false
    }
  }, [ev])

  /** El guardado automático y un toque en «Seguir» pueden llegar juntos: se guarda una sola vez. */
  const save = useCallback(async (): Promise<boolean> => {
    const scrape = scrapeRef.current
    return scrape ? savingRef.current(scrape, () => saveOnce(scrape)) : false
  }, [saveOnce])

  /** Solo invitados: sin sesión se guarda en el navegador; con sesión no se escribe en la cuenta sin que la persona lo pida. */
  const autoSaveGuest = useCallback(async (): Promise<boolean> => {
    try {
      const scrape = scrapeRef.current
      if (!scrape || scrape.url.startsWith('https://aviso.pegado/')) return false
      const { hasSession } = await import('@/lib/supabase/candidates')
      if (await hasSession()) return false
      return await save()
    } catch { return false }
  }, [save])

  useEffect(() => { autoSaveRef.current = autoSaveGuest }, [autoSaveGuest])
  useEffect(() => { topUpRef.current = topUpComparables }, [topUpComparables])

  const followStarted = useCallback((country: string) => {
    if (!isExampleRef.current) trackFunnel('follow_started', { country })
  }, [])

  const discard = useCallback((reason?: string) => {
    setState(s => ({ ...s, discarded: true }))
    ev('property_discarded', { reason: reason ?? null })
  }, [ev])

  const share = useCallback((channel: 'wa' | 'link' | 'native' = 'link'): string | null => {
    if (!state.analysis) return null
    const encoded = encodeShared(buildSharedAnalysis(state.analysis))
    if (!encoded) return null
    ev('analysis_shared')
    trackFunnel('share', { channel, country: state.analysis.subjectProperty.country })
    // `ref=share` va antes del fragmento: el servidor lo ve y mide quién llega por un link compartido.
    return `${window.location.origin}/compartido?ref=share#d=${encoded}`
  }, [state.analysis, ev])

  const reset = useCallback(() => {
    scrapeRef.current = null
    onlineComparablesRef.current = []
    onlineSearchStartedRef.current = false
    setState(INITIAL)
  }, [])

  return {
    state, submit, submitManual, addComparable, removeComparable, confirmField, applyProfile, expandOnlineSearch, analyzePhotos,
    save, discard, share, followStarted, reset, holdRead, track: ev,
  }
}
