'use client'
import { useCallback, useState } from 'react'
import { useLoad } from '@/hooks/useLoad'
import { fetchFunnelSummary, type FunnelError } from '@/lib/supabase/funnel'
import { funnelRows, stuckSummary, viral, weekReturn } from '@/lib/funnel/report'
import type { FunnelSummary } from '@/lib/supabase/types'
import { Card, ErrorBox, Loading, Page, PeriodPicker } from '@/components/admin/ui'
import { FunnelChart, fmtNum } from '@/components/admin/charts'

/**
 * Embudo de producto, solo producción. La protección real está en la base:
 * `funnel_summary` rechaza a cualquiera que no sea ADMIN.
 */

const PERIODS = [7, 30, 90] as const

const ERROR_TEXT: Record<FunnelError, string> = {
  NO_SESSION: 'Iniciá sesión con una cuenta del equipo.',
  FORBIDDEN: 'Solo para el equipo de VARA.',
  NOT_READY: 'Falta correr la migración del embudo (20261108000000_funnel_events) en Supabase.',
  FAILED: 'No se pudieron leer los datos. Probá de nuevo.',
}

const fmtPct = (n: number | null) => (n === null ? '—' : `${n.toLocaleString('es-AR')}%`)

export default function AdminEmbudoPage() {
  const [days, setDays] = useState<(typeof PERIODS)[number]>(30)
  const [data, setData] = useState<FunnelSummary | null>(null)
  const [error, setError] = useState<FunnelError | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    const r = await fetchFunnelSummary(days)
    setData(r.data ?? null)
    setError(r.error ?? null)
    setLoading(false)
  }, [days])
  useLoad(load)

  const head = { title: 'Embudo', subtitle: 'Solo producción. Personas = navegadores distintos (alguien con celular y compu cuenta dos veces).' }
  if (loading && !data) return <Page wide {...head}><Loading /></Page>
  if (error) return <ErrorBox error="FAILED" message={ERROR_TEXT[error]} />
  if (!data) return null

  const rows = funnelRows(data)
  const ret = weekReturn(data)
  const v = viral(data)
  const st = stuckSummary(data)

  return (
    <Page wide {...head} actions={<PeriodPicker value={days} onChange={n => setDays(n as (typeof PERIODS)[number])} options={[...PERIODS]} />}>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Del primer contacto a invitar" subtitle="Cada paso, como porcentaje del anterior" className="lg:col-span-2">
          <FunnelChart rows={rows} />
        </Card>
        <div className="grid content-start gap-4">
          <Card title="Empezaron y no terminaron">
            {st ? (
              <>
                <p className="text-3xl font-bold tabular-nums tracking-tight text-slate-900">{fmtNum(st.stuck)}</p>
                <p className="mt-1 text-xs text-slate-500">
                  A {fmtNum(st.failed)} no les pudimos leer o analizar el aviso · {fmtNum(st.left)} se fueron sin una falla registrada. Las fallas se guardan recién desde enero de 2027: antes no quedaba rastro.
                </p>
                {st.portals.length > 0 && (
                  <>
                    <p className="mt-3 text-xs font-semibold text-slate-700">Dónde falló, hayan terminado o no</p>
                    <ul className="mt-1 space-y-1 text-xs text-slate-600">
                      {st.portals.map(p => (
                        <li key={p.portal} className="flex justify-between gap-3">
                          <span className="min-w-0 truncate">{p.portal}</span>
                          <span className="shrink-0 tabular-nums">{fmtNum(p.people)}</span>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </>
            ) : (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">Todavía no se mide: falta correr la migración 20270102000000 en la base.</p>
            )}
          </Card>
          <Card title="Interés en los planes">
            <div className="flex gap-8">
              <div>
                <p className="text-3xl font-bold tabular-nums tracking-tight text-slate-900">{fmtNum(data.plan_viewers ?? 0)}</p>
                <p className="mt-0.5 text-xs text-slate-500">miraron los planes</p>
              </div>
              <div>
                <p className="text-3xl font-bold tabular-nums tracking-tight text-slate-900">{fmtNum(data.plan_choosers ?? 0)}</p>
                <p className="mt-0.5 text-xs text-slate-500">tocaron «quiero este plan»</p>
              </div>
            </div>
            {data.plan_viewers === undefined && (
              <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">Todavía no se miden: falta correr la migración 20261129000001 en la base.</p>
            )}
          </Card>
          <Card title="Volvieron en su primera semana">
            <p className="text-3xl font-bold tabular-nums tracking-tight text-slate-900">{fmtPct(ret.rate)}</p>
            <p className="mt-1 text-xs text-slate-500">{ret.returned} de {ret.cohort} que llegaron hace 7 días o más volvieron otro día dentro de su primera semana.</p>
          </Card>
          <Card title="Análisis compartidos">
            <p className="text-3xl font-bold tabular-nums tracking-tight text-slate-900">{v.shares}</p>
            <p className="mt-1 text-xs text-slate-500">
              Se abrieron {v.views} veces · {v.arrivals} personas llegaron por un link compartido
              {v.arrivalsPerShare !== null ? ` (${v.arrivalsPerShare.toLocaleString('es-AR')} por cada compartido)` : ''}.
            </p>
          </Card>
        </div>
      </div>
      <p className="mt-6 text-xs leading-relaxed text-slate-500">
        Qué se guarda: un identificador al azar por navegador, el paso, de dónde llegó (por ejemplo, un link compartido) y, si falla la lectura, el nombre del portal.
        Nada que identifique a una persona.
      </p>
    </Page>
  )
}
