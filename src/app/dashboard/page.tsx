'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useVaraState } from '@/hooks/useVaraState'
import { useOperations } from '@/hooks/useOperations'
import { journeyToStored } from '@/lib/journey'
import { SaveOperationBanner } from '@/components/account/SaveOperationBanner'
import { ProcessCountsBar } from '@/components/dashboard/ProcessCounts'
import { NextStepAgent } from '@/components/operation/NextStepAgent'
import { SituationCard } from '@/components/dashboard/SituationCard'
import { VaraFunctions } from '@/components/dashboard/VaraFunctions'
import {
  AttentionCard, CostsCard, DashboardLoading, DocsRow, EmptyDashboard, NovedadesWidget, OperationHeader, OperationsPanel,
  PropertyCard, SellerChecklist, SellerReferences, UncertaintyNotice, UpNextList, estimatedDueDate,
} from '@/components/dashboard/DashboardParts'
import { loadUserPropertyById, type UserProperty } from '@/lib/userProperties'
import { buildFirstValue, pickDashboardProperty, shouldShowEmptyState, type OperationKind, type PlanStep } from '@/lib/dashboard/firstValue'
import { fetchSellerTasks, fetchBuyerTasks, toggleOperationTask, setOperationTaskDueDate, taskDefsFor, type SellerTaskState } from '@/lib/supabase/sellerTasks'
import type { Transaction, UserOperationSummary } from '@/types'

/**
 * Dashboard — primer valor.
 *
 * En menos de 5 segundos: qué operación, en qué estado, qué hacer ahora, por qué y la acción concreta.
 * Una sola acción principal; después el detalle. Toda la lógica vive en `lib/dashboard/firstValue`
 * y no mira la sesión: invitado y cuenta ven lo mismo. Ver docs/DASHBOARD_FIRST_VALUE.md.
 */

/** Propiedad que corresponde a la operación: la vinculada, o la que el usuario viene mirando. */
function useDashboardProperty(op: UserOperationSummary, kind: OperationKind) {
  const [state, setState] = useState<{ ready: boolean; property: UserProperty | null }>({ ready: false, property: null })
  useEffect(() => {
    let alive = true
    ;(async () => {
      const linked = op.propertyId ? await loadUserPropertyById(op.propertyId) : null
      const all: UserProperty[] = []
      if (alive) setState({ ready: true, property: pickDashboardProperty(kind, linked, all) })
    })().catch(() => { if (alive) setState({ ready: true, property: null }) })
    return () => { alive = false }
  }, [op.propertyId, kind])
  return state
}

/** Plan de operación: SELL usa tareas de vendedor; BUY usa tareas de comprador. */
const LOCAL_TASKS_KEY = (opId: string, type: 'SELL' | 'BUY') => `vara_${type.toLowerCase()}_tasks_${opId}`

function defaultLocalTasks(type: 'SELL' | 'BUY', country?: string): SellerTaskState[] {
  const defs = taskDefsFor(type, country)
  return defs.map(d => ({ id: d.key, key: d.key, title: d.title, description: d.description, done: false }))
}

function useOperationPlan(operationId: string, type: 'SELL' | 'BUY', country?: string) {
  const [tasks, setTasks] = useState<SellerTaskState[]>([])
  const [loaded, setLoaded] = useState(false)
  const [isLocal, setIsLocal] = useState(false)

  useEffect(() => {
    let alive = true
    const fetchFn = type === 'BUY' ? fetchBuyerTasks : fetchSellerTasks
    fetchFn(operationId, country)
      .then(result => {
        if (!alive) return
        if (result) {
          setTasks(result)
        } else {
          // No Supabase session — use localStorage with default task definitions
          try {
            const saved = localStorage.getItem(LOCAL_TASKS_KEY(operationId, type))
            setTasks(saved ? JSON.parse(saved) as SellerTaskState[] : defaultLocalTasks(type, country))
          } catch {
            setTasks(defaultLocalTasks(type, country))
          }
          setIsLocal(true)
        }
      })
      .catch(() => {})
      .finally(() => { if (alive) setLoaded(true) })
    return () => { alive = false }
  }, [operationId, type, country])

  // Persist local tasks to localStorage when there's no Supabase session
  useEffect(() => {
    if (!isLocal || !loaded) return
    try { localStorage.setItem(LOCAL_TASKS_KEY(operationId, type), JSON.stringify(tasks)) } catch {}
  }, [tasks, isLocal, loaded, operationId, type])

  const toggle = async (key: string) => {
    const task = tasks.find(t => t.key === key)
    if (!task) return
    const next = !task.done
    setTasks(prev => prev.map(t => (t.key === key ? { ...t, done: next } : t)))
    if (!isLocal) await toggleOperationTask(operationId, key, next, type)
  }
  const setDate = async (key: string, date: string) => {
    setTasks(prev => prev.map(t => (t.key === key ? { ...t, dueDate: date || undefined } : t)))
    if (!isLocal) await setOperationTaskDueDate(operationId, key, date || null, type)
  }
  const estimate = async () => {
    const updated = tasks.map(t => ({ ...t, dueDate: t.done ? t.dueDate : estimatedDueDate(t.key, type) }))
    setTasks(updated)
    if (!isLocal) await Promise.all(updated.filter(t => !t.done && t.dueDate).map(t => setOperationTaskDueDate(operationId, t.key, t.dueDate!, type)))
  }
  const steps: PlanStep[] | undefined = tasks.length > 0 ? tasks.map(t => ({ key: t.key, title: t.title, description: t.description, done: t.done })) : undefined
  return { loaded, tasks, steps, toggle, setDate, estimate }
}

function OperationView({ op, operations, onSelect, onDelete, getTransactionData }: {
  op: UserOperationSummary
  operations: UserOperationSummary[]
  onSelect: (id: string) => void
  onDelete: (id: string) => Promise<void>
  getTransactionData: (id: string) => Transaction | null
}) {
  const kind: OperationKind = op.type === 'SELL' ? 'SELL' : 'BUY'
  const { ready, property } = useDashboardProperty(op, kind)
  const plan = useOperationPlan(op.id, kind, op.country)

  // Hasta saber qué propiedad corresponde no se decide nada: evita mostrar "cargá la propiedad" y corregirlo un segundo después.
  if (!ready || !plan.loaded) return <DashboardLoading />

  const fv = buildFirstValue({ kind, operationId: op.id, transaction: getTransactionData(op.id), property, steps: plan.steps })
  const refs = operations.map(o => ({ id: o.id, title: o.title, type: o.type, progress: o.progress, country: o.country }))
  const place = [op.city, op.province].filter(Boolean).join(', ')

  if (!property) return (
    <>
      <OperationHeader fv={fv} title={`${kind === 'BUY' ? 'Compra' : 'Venta'} sin propiedad vinculada`} place="" country={op.country} operations={refs} activeId={op.id} onSelect={onSelect} />
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-bold text-slate-900">Primero, vincula una propiedad</h2>
        <p className="mt-2 text-sm text-slate-600">Cuando tengas una propiedad asociada, podrás organizar las tareas y fechas de tu operación. Por ahora no hay un cronograma activo.</p>
        <Link href={kind === 'BUY' ? '/propiedades' : '/publicar'} className="mt-4 inline-flex rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white">Agregar propiedad</Link>
      </section>
      <OperationsPanel operations={refs} activeId={op.id} onSelect={onSelect} onDelete={onDelete} />
    </>
  )

  return (
    <>
      <OperationHeader fv={fv} title={property ? op.title : `${kind === 'BUY' ? 'Compra' : 'Venta'} sin propiedad vinculada`} place={property ? place : ''} country={op.country} operations={refs} activeId={op.id} onSelect={onSelect} />

      <ProcessCountsBar />

      {/* La única acción principal. */}
      <NextStepAgent key={`${op.id}-${fv.primary.id}`} action={fv.primary} operationId={op.id} kind={kind} province={op.province} />

      <SituationCard operationId={op.id} />

      <UncertaintyNotice items={fv.uncertainties} />
      <UpNextList actions={fv.upNext} />
      <AttentionCard items={fv.attention} />

      {kind === 'BUY' ? (
        <>
          <SellerChecklist tasks={plan.tasks} onToggle={plan.toggle} onDate={plan.setDate} onEstimate={plan.estimate} type="BUY" />
          {property && <PropertyCard property={property} label="La propiedad que estás evaluando" />}
          <CostsCard costs={fv.costs} />
          <DocsRow operationId={op.id} />
        </>
      ) : (
        <>
          <SellerChecklist tasks={plan.tasks} onToggle={plan.toggle} onDate={plan.setDate} onEstimate={plan.estimate} type="SELL" />
          {property && <PropertyCard property={property} label="Tu propiedad" />}
          <DocsRow operationId={op.id} />
          <SellerReferences province={op.province} />
        </>
      )}

      <NovedadesWidget operationId={op.id} />
      <OperationsPanel operations={refs} activeId={op.id} onSelect={onSelect} onDelete={onDelete} />
    </>
  )
}

function DashboardContent() {
  const vara = useVaraState()
  const { operations, activeOperation, getTransactionData, deleteOperation, loaded, error } = useOperations()

  // El estado vacío depende solo de que no haya operaciones: con cuenta o sin cuenta, en este dispositivo o en otro.
  if (loaded && error && operations.length === 0) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-5">
        <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
          <p className="font-semibold">No pudimos cargar tus operaciones.</p>
          <p className="mt-1">Revisa tu conexión e inténtalo de nuevo. Lo guardado en tu cuenta no se borra.</p>
          <button type="button" onClick={() => window.location.reload()} className="mt-3 rounded-full bg-brand-600 px-4 py-2 font-semibold text-white">Reintentar</button>
        </div>
      </main>
    )
  }
  if (shouldShowEmptyState({ loaded, operationCount: operations.length })) return (
    <>
      <EmptyDashboard />
      <div className="mx-auto max-w-3xl px-4 pb-12"><VaraFunctions /></div>
    </>
  )
  const op = activeOperation ?? operations[0]
  // Elegir una operación también fija su recorrido: si no, tocar una venta estando en
  // modo compra (o al revés) no hacía nada, porque la activa siempre es del recorrido actual.
  const selectOperation = (id: string) => {
    const target = operations.find(o => o.id === id)
    if (target) vara.setJourneyType(journeyToStored(target.type))
    vara.setOperationId(id)
  }
  if (!op) return <DashboardLoading />

  return (
    <main className="mx-auto max-w-3xl space-y-4 px-4 py-5 pb-12">
      <OperationView
        key={op.id}
        op={op}
        operations={operations}
        onSelect={selectOperation}
        onDelete={deleteOperation}
        getTransactionData={getTransactionData}
      />
      <VaraFunctions />
    </main>
  )
}

/** El dashboard funciona como invitado; la franja invita a guardar la operación sin interrumpir. */
export default function Dashboard() {
  return (
    <>
      <SaveOperationBanner />
      <DashboardContent />
    </>
  )
}
