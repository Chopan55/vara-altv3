'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle, Printer } from 'lucide-react'
import { cn } from '@/lib/utils'
import { readUserComparables } from '@/lib/analysis/providers'
import { accountUrl } from '@/lib/auth/entryJourney'
import type { UserOverrides } from '@/lib/analysis/normalize'
import type { NbaType } from '@/lib/analysis/types'
import type { ProfileAnswers } from '@/lib/analysis/prefs'
import type { BuyState } from './useBuyAnalysis'
import { AskVara } from './AskVara'
import { AddComparables, ProfilePrompt, SurfaceWarningCard } from './Entry'
import { ComparableList, EvidenceSummary } from './Evidence'
import { CostSection, DetailSection, FitSection, GoodSection, EvidenceLightsSection, LocalRequirementsSection, MissingSection, NextStepsSection, ProfessionalQuerySection, RisksSection, Section } from './Sections'
import { SellerQuestionsCard, ShareCard, type ShareChannel } from './Highlights'
import { DecisionHero } from './DecisionHero'
import { VisitPreparation } from '@/components/visit/VisitPreparation'
import { parseCommissionPct } from '@/lib/analysis/commission'
import type { CostRoute } from './Sections'
import { buildNextSteps } from '@/lib/analysis/nextSteps'

export interface ResultActions {
  confirmField: (p: UserOverrides) => Promise<void>
  addComparable: (url: string, text?: string) => Promise<{ ok: boolean; message: string }>
  expandOnlineSearch: () => Promise<void>
  followStarted: (country: string) => void
  analyzePhotos: () => Promise<void>
  removeComparable: (id: string) => Promise<void>
  applyProfile: (a: ProfileAnswers) => Promise<void>
  save: () => Promise<boolean>
  discard: (reason?: string) => void
  share: (channel?: ShareChannel) => string | null
  reset: () => void
  track: (name: 'comparable_opened' | 'nba_clicked' | 'missing_data_action' | 'visit_started', props?: Record<string, string | number | boolean | null>) => void
}

export function ResultView({
  state, actions, onAnother,
}: { state: BuyState; actions: ResultActions; onAnother: () => void }) {
  const router = useRouter()
  const [notice, setNoticeText] = useState<string | null>(null)
  const [noticeIsError, setNoticeIsError] = useState(false)
  /** Un aviso de error se ve y se anuncia distinto de uno informativo. */
  const setNotice = (text: string, isError = false) => { setNoticeIsError(isError); setNoticeText(text) }
  const [profileDismissed, setProfileDismissed] = useState(false)
  const [costRoute, setCostRoute] = useState<CostRoute>('')
  const [pctRaw, setPctRaw] = useState('')
  const [activePanel, setActivePanel] = useState<'missing' | 'plan' | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const analysis = state.analysis
  useEffect(() => {
    if (activePanel) panelRef.current?.focus()
  }, [activePanel])
  if (!analysis) return null

  const { userFit, pricePositioning: price } = analysis
  const removable = new Set(readUserComparables().map(l => l.id))
  const photo = state.subject?.photos[0]
  const lowEvidence = price.confidence === 'INSUFFICIENT' || price.confidence === 'LOW'

  // El salto también lleva el foco: con teclado o lector de pantalla se sigue leyendo desde el destino. Sin animación si se pidió menos movimiento.
  const scrollTo = (id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    const calm = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' })
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1')
    el.focus({ preventScroll: true })
  }

  const openPanelOrScroll = (id: string) => {
    if (id === 'plan') return setActivePanel('plan')
    scrollTo(id)
  }

  /** Guarda y avisa si no se pudo: nada avanza dando por hecho un guardado que falló. */
  const saveOrWarn = async (): Promise<boolean> => {
    const saved = await actions.save()
    if (!saved) setNotice('No pudimos guardar la propiedad, así que no seguimos. Probá de nuevo en un momento.', true)
    return saved
  }

  const act = async (type: NbaType) => {
    actions.track('nba_clicked', { type })
    switch (type) {
      case 'GET_MISSING_INFORMATION': return setActivePanel('missing')
      case 'ADD_COMPARABLES': return scrollTo('sumar')
      case 'COMPARE': if (await saveOrWarn()) router.push('/comparar'); return
      case 'VISIT': actions.track('visit_started'); if (await saveOrWarn()) router.push('/vara-visit/solicitar'); return
      case 'SAVE': {
        const saved = await actions.save()
        return setNotice(saved
          ? 'Guardada. La encontrás en tus propiedades.'
          : 'No pudimos guardarla. Probá de nuevo en un momento.', !saved)
      }
      case 'DISCARD':
        actions.discard()
        // Solo se puede recuperar lo que se guardó antes: no prometemos una copia que no existe.
        return setNotice(state.saved
          ? 'Descartada de este análisis. Sigue guardada en tus propiedades.'
          : 'Descartada. No quedó guardada en tus propiedades.')
      default: return
    }
  }

  const panelSteps = buildNextSteps(analysis).slice(0, 2)

  // Seguir la compra es tener una operación: se entra con la cuenta y después se arma (si ya hay sesión, va directo).
  const follow = async () => {
    actions.followStarted(analysis.subjectProperty.country)
    if (!(await saveOrWarn())) return
    router.push(accountUrl(`/onboarding?intent=BUY&country=${analysis.subjectProperty.country === 'MX' ? 'MX' : 'AR'}`))
  }

  return (
    <article className="pb-24">
      <DecisionHero
        analysis={analysis}
        commissionPct={costRoute === 'agency' ? parseCommissionPct(pctRaw) : null}
        photo={photo}
        warnings={state.warnings}
        onAct={act}
        onShare={() => scrollTo('compartir')}
        onScroll={openPanelOrScroll}
        onQuestionCopied={() => actions.track('missing_data_action', { kind: 'copy_questions' })}
      />

      {/* La cuenta se ofrece apenas está el veredicto, no recién al final de los primeros bloques. */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-100 bg-brand-50 p-4 print:hidden">
        <p className="text-sm font-medium text-slate-900">{analysis.subjectProperty.country === 'MX' ? '¿Te interesa? Guárdala y arma tu plan de compra.' : '¿Te interesa? Guardala y armá tu plan de compra.'}</p>
        <button type="button" onClick={follow} className="min-h-11 rounded-full bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800">
          Guardar y seguir
        </button>
      </div>

      <VisitPreparation key={analysis.subjectProperty.id} subject={analysis.subjectProperty} />

      {state.subject?.photos.some(url => url.startsWith('https:')) ? (
        <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 print:hidden" aria-labelledby="photo-condition-title">
          <h2 id="photo-condition-title" className="text-base font-semibold text-slate-900">Estado visible en las fotos</h2>
          {!state.photoCondition || state.photoCondition.state === 'idle' ? (
            <>
              <p className="mt-1 text-sm text-slate-600">Puedo revisar si se ve actualizado, cuidado o con señales visibles de actualización. No reemplaza una inspección técnica.</p>
              <button type="button" onClick={() => void actions.analyzePhotos()} className="mt-3 min-h-11 rounded-full bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800">Analizar fotos</button>
            </>
          ) : state.photoCondition.state === 'loading' ? (
            <p role="status" className="mt-1 text-sm text-slate-600">{state.photoCondition.message}</p>
          ) : state.photoCondition.state === 'error' ? (
            <p role="alert" className="mt-1 text-sm text-amber-800">{state.photoCondition.message}</p>
          ) : state.photoCondition.result ? (
            <div className="mt-2 space-y-2 text-sm">
              <p className="font-medium text-slate-900">{state.photoCondition.result.summary}</p>
              <p className="text-xs text-slate-500">Confianza visual: {state.photoCondition.result.confidence === 'HIGH' ? 'alta' : state.photoCondition.result.confidence === 'MEDIUM' ? 'media' : 'baja'} · {state.photoCondition.result.analyzedPhotos} fotos analizadas.</p>
              {state.photoCondition.result.observations.length > 0 && <ul className="list-disc space-y-1 pl-5 text-slate-700">{state.photoCondition.result.observations.slice(0, 5).map((o, i) => <li key={`${o.room}-${i}`}><span className="font-medium">{o.room}:</span> {o.signal}</li>)}</ul>}
              {state.photoCondition.result.missingViews.length > 0 && <p className="text-xs text-amber-800">Para opinar mejor faltaría ver: {state.photoCondition.result.missingViews.join(', ')}.</p>}
              <p className="text-xs text-slate-500">Las fotos no permiten confirmar humedad estructural, instalaciones ni calidad constructiva.</p>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Sin avisos parecidos para comparar: se pide otro link o texto ahí mismo, sin tener que bajar hasta la evidencia. */}
      {lowEvidence && (
        <div id="sumar" className="mt-4 scroll-mt-6 print:hidden">
          {analysis.subjectProperty.country === 'AR' && state.onlineSearch?.state === 'ready' && state.onlineSearch.radiusM < 10000 && (
            <div className="mb-3 rounded-xl border border-brand-200 bg-brand-50 p-4">
              <p className="text-sm font-medium text-slate-900">Todavía hay poca evidencia dentro de 5 km.</p>
              <p className="mt-1 text-sm text-slate-600">Podés ampliar la búsqueda a 10 km y recalculo el rango. No se amplía sola.</p>
              <button type="button" onClick={() => void actions.expandOnlineSearch()} className="mt-3 min-h-11 rounded-lg bg-brand-700 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-800">
                Ampliar búsqueda a 10 km
              </button>
            </div>
          )}
          {state.onlineSearch && state.onlineSearch.state !== 'ready' && (
            <p role="status" className="mb-3 rounded-xl bg-slate-100 px-3 py-2.5 text-sm text-slate-700">{state.onlineSearch.message}</p>
          )}
          <p className="mb-2 text-sm font-medium text-slate-900">
            {analysis.subjectProperty.country === 'MX' ? 'No tengo con qué comparar todavía. Suma otro link o pega el texto de otro anuncio.' : state.onlineSearch?.state === 'error' ? 'No pude completar la búsqueda online. También podés sumar un aviso manualmente.' : 'No tengo con qué comparar todavía. Sumá otro link o pegá el texto de otro aviso.'}
          </p>
          <AddComparables highlight mx={analysis.subjectProperty.country === 'MX'} onAdd={actions.addComparable} />
        </div>
      )}

      {activePanel && (
        <div ref={panelRef} tabIndex={-1} role="region" aria-labelledby="inline-action-title" className="mt-4 rounded-2xl border border-brand-200 bg-brand-50 p-5 outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="inline-action-title" className="font-semibold text-slate-900">{activePanel === 'missing' ? 'Datos que faltan para decidir' : 'Primeros pasos para esta propiedad'}</h2>
              <p className="mt-1 text-sm text-slate-600">{activePanel === 'missing' ? 'Podés confirmarlos acá o pedirlos al vendedor. Lo que no aparece queda pendiente.' : 'Este es el orden sugerido con la información disponible hoy.'}</p>
            </div>
            <button type="button" onClick={() => setActivePanel(null)} aria-label="Cerrar panel" className="min-h-11 rounded-lg px-2 text-sm text-slate-600 hover:bg-white">Cerrar</button>
          </div>
          {activePanel === 'missing' ? (
            <ul className="mt-3 space-y-2">
              {analysis.missingInformation.items.slice(0, 2).map(item => <li key={item.field} className="rounded-xl bg-white p-3 text-sm"><span className="font-medium text-slate-900">{item.label}.</span> <span className="text-slate-600">{item.why}</span></li>)}
            </ul>
          ) : (
            <ol className="mt-3 space-y-2">{panelSteps.map((s, i) => <li key={s.id} className="flex gap-2 text-sm"><span className="font-semibold text-brand-700">{i + 1}.</span><span><span className="font-medium text-slate-900">{s.title}.</span> <span className="text-slate-600">{s.detail}</span></span></li>)}</ol>
          )}
          <button type="button" onClick={() => scrollTo(activePanel === 'missing' ? 'faltantes' : 'plan')} className="mt-3 min-h-11 text-sm font-semibold text-brand-700 underline">
            Ver el detalle completo
          </button>
        </div>
      )}

      {/* El dato raro, completo y corregible; el bloque de arriba lleva hasta acá. */}
      <div id="dato-raro" className="scroll-mt-6">
        <SurfaceWarningCard warnings={state.warnings} onConfirm={actions.confirmField} />
      </div>

      {(notice || state.discarded || state.refreshing) && (
        <p role={noticeIsError && !state.refreshing ? 'alert' : 'status'}
          className={cn('mt-3 flex items-start gap-2 rounded-lg px-3 py-2.5 text-sm min-h-11 break-words',
            noticeIsError && !state.refreshing ? 'border border-rose-200 bg-rose-50 font-medium text-rose-800' : 'bg-slate-100 text-slate-700')}>
          {noticeIsError && !state.refreshing && <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />}
          <span>{state.refreshing ? 'Actualizando el análisis…' : notice ?? 'Descartada.'}</span>
        </p>
      )}

      <NextStepsSection analysis={analysis} onJump={openPanelOrScroll} />

      {/* Lo que más importa para decidir, a la vista: preguntas al vendedor y compartir (el total va arriba). */}
      <SellerQuestionsCard analysis={analysis} onAction={kind => actions.track('missing_data_action', { kind })} />
      <div id="compartir" className="scroll-mt-6">
        <ShareCard analysis={analysis} share={actions.share} onFollow={follow} />
      </div>

      {/* VARA con su avatar, a la vista apenas termina el análisis (solo si la IA está habilitada) */}
      <AskVara analysis={analysis} onAsk={() => actions.track('missing_data_action', { kind: 'ask_vara' })} />

      <div id="evidencia" className="scroll-mt-6">
      <Section title="La evidencia" hint={analysis.subjectProperty.country === 'MX' ? 'Puedes abrir cada anuncio y discutir la conclusión.' : 'Podés abrir cada aviso y discutir la conclusión.'}>
        <EvidenceSummary analysis={analysis} />
        <ComparableList
          matches={analysis.comparableEvidence.matches}
          removableIds={removable}
          onOpen={id => actions.track('comparable_opened', { id })}
          onRemove={actions.removeComparable}
        />
        {!lowEvidence && (
          <div id="sumar" className="mt-5 scroll-mt-6 opacity-90">
            <AddComparables highlight={false} mx={analysis.subjectProperty.country === 'MX'} onAdd={actions.addComparable} />
          </div>
        )}
      </Section>
      </div>

      <EvidenceLightsSection analysis={analysis} />
      <GoodSection analysis={analysis} />
      {userFit.state === 'NO_PROFILE' && !profileDismissed && (
        <div className="mt-8">
          <ProfilePrompt
            currency={price.subjectAskingPrice?.currency ?? 'USD'}
            mx={analysis.subjectProperty.country === 'MX'}
            onSubmit={a => { setProfileDismissed(true); return actions.applyProfile(a) }}
            onSkip={() => setProfileDismissed(true)}
          />
        </div>
      )}
      <FitSection analysis={analysis} />
      <RisksSection risks={analysis.prioritizedRisks} />
      <MissingSection
        analysis={analysis}
        onConfirm={actions.confirmField}
        onAction={kind => actions.track('missing_data_action', { kind })}
      />
      <section className="mt-10 rounded-2xl border border-brand-100 bg-brand-50 p-5 print:hidden">
        <h2 className="text-lg font-semibold text-slate-900">{analysis.subjectProperty.country === 'MX' ? 'Sigue tranquilo hasta la firma' : 'Seguí tranquilo hasta la firma'}</h2>
        <p className="mt-1 text-sm text-slate-700">
          {analysis.subjectProperty.country === 'MX'
            ? 'VARA te arma el plan de compra: qué documentos pedir, cómo ofertar y un estimado de los gastos, para no pagar de más. Con tu notario o uno que te recomendemos.'
            : 'VARA te arma el plan de compra: qué papeles pedir, cómo ofertar y un estimado de los gastos, para no pagar de más. Con tu escribano o uno que te recomendemos.'}
        </p>
        <button type="button" onClick={follow}
          className="mt-3 inline-flex min-h-11 items-center rounded-full bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800">
          Preparar mi compra
        </button>
        <p className="mt-2 text-xs text-slate-500">{analysis.subjectProperty.country === 'MX' ? 'Si todavía no tienes cuenta, la creas en el siguiente paso.' : 'Si todavía no tenés cuenta, la creás en el próximo paso.'}</p>
      </section>
      <CostSection analysis={analysis} route={costRoute} setRoute={setCostRoute} pctRaw={pctRaw} setPctRaw={setPctRaw} />
      <LocalRequirementsSection analysis={analysis} />
      <ProfessionalQuerySection analysis={analysis} />
      <DetailSection analysis={analysis} />

      <div className="mt-8 flex flex-wrap items-center gap-3 print:hidden">
        <button type="button" onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 min-h-11">
          <Printer size={14} aria-hidden /> Guardar análisis como PDF
        </button>
        <p className="text-xs text-slate-500">Incluye la fecha del análisis, las fuentes y los supuestos. Tus documentos no se incluyen.</p>
      </div>
      <p className="mt-6 hidden text-xs text-slate-500 print:block">
        Análisis generado por VARA el {new Date(analysis.generatedAt).toLocaleString(analysis.subjectProperty.country === 'MX' ? 'es-MX' : 'es-AR', { dateStyle: 'long', timeStyle: 'short' })}.
        Los precios de los comparables son precios pedidos en avisos, no precios de venta.{' '}
        {analysis.subjectProperty.country === 'MX' ? 'Los costos son estimaciones: confírmalos con tu notario antes de firmar.' : 'Los costos son estimaciones: confirmalos con tu escribano antes de firmar.'}
        {analysis.subjectProperty.url ? ` Aviso: ${analysis.subjectProperty.url}` : ''}
      </p>

      <div className="mt-12 rounded-2xl bg-slate-50 p-5 text-center">
        <p className="font-medium text-slate-900">¿Viste otra propiedad?</p>
        <p className="mt-1 text-sm text-slate-500">{analysis.subjectProperty.country === 'MX' ? 'Pásame el link y la comparo con esta.' : 'Pasame el link y la comparo con esta.'}</p>
        <button type="button" onClick={onAnother}
          className="mt-3 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100 min-h-11">
          Analizar otra propiedad
        </button>
      </div>
    </article>
  )
}
