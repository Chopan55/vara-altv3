'use client'
import { useCallback, useState } from 'react'
import { useLoad } from '@/hooks/useLoad'
import { getMetrics, type AdminError, type Metrics } from '@/lib/supabase/adminAccounts'
import { BILLING_LABEL, Card, ErrorBox, Loading, Page, PeriodPicker, PLAN_LABEL } from '@/components/admin/ui'
import { BarChart, DeltaBadge, PALETTE, ShareBars, delta, fmtMoney, fmtNum } from '@/components/admin/charts'
import { pct, sum } from '@/lib/admin/chartMath'

// Cada indicador conserva siempre su color (el color es de la serie, no de su lugar en la pantalla).
const SERIES = [
  { key: 'signups', label: 'Altas', color: PALETTE.blue },
  { key: 'active_users', label: 'Cuentas activas', color: PALETTE.aqua },
  { key: 'operations_created', label: 'Operaciones creadas', color: PALETTE.violet },
  { key: 'properties_created', label: 'Propiedades cargadas', color: PALETTE.orange },
  { key: 'offers_created', label: 'Ofertas', color: PALETTE.magenta },
  { key: 'visit_bookings', label: 'Visitas pedidas', color: PALETTE.green },
] as const

export default function IndicadoresPage() {
  const [days, setDays] = useState(30)
  const [m, setM] = useState<Metrics | null>(null)
  const [err, setErr] = useState<{ error: AdminError; message?: string } | null>(null)
  const [loading, setLoading] = useState(true)
  const load = useCallback(async () => {
    setLoading(true)
    const r = await getMetrics(days)
    setM(r.data ?? null); setErr(r.error ? { error: r.error, message: r.message } : null)
    setLoading(false)
  }, [days])
  useLoad(load)

  const head = { title: 'Indicadores y tendencias', subtitle: 'La flecha compara la segunda mitad del período con la primera.' }
  if (loading && !m) return <Page wide {...head}><Loading /></Page>
  if (err) return <ErrorBox {...err} />
  if (!m) return null
  const labels = m.series.map(p => p.day)
  const ret = pct(m.retention.returned_w1, m.retention.cohort)

  return (
    <Page wide {...head} actions={<PeriodPicker value={days} onChange={setDays} />}>
      <div className="grid gap-4 lg:grid-cols-2">
        {SERIES.map(s => {
          const values = m.series.map(p => p[s.key])
          return (
            <Card key={s.key} title={s.label} subtitle={`en ${days} días`}
              aside={<div className="flex items-center gap-2"><span className="text-2xl font-bold tabular-nums text-slate-900">{fmtNum(sum(values))}</span><DeltaBadge trend={delta(values)} /></div>}>
              <BarChart values={values} days={labels} name={s.label} color={s.color} height={150} />
            </Card>
          )
        })}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Retención de la primera semana" subtitle="Cuentas nuevas que volvieron en sus primeros 7 días">
          <div className="flex items-end gap-3">
            <span className="text-4xl font-bold tabular-nums tracking-tight text-slate-900">{ret === null ? '—' : `${ret}%`}</span>
            <span className="pb-1 text-sm text-slate-500">{fmtNum(m.retention.returned_w1)} de {fmtNum(m.retention.cohort)}</span>
          </div>
          <div className="mt-4 h-2.5 rounded-full bg-slate-100"><div className="h-2.5 rounded-full" style={{ width: `${ret ?? 0}%`, background: PALETTE.aqua }} /></div>
        </Card>
        <Card title="Dónde están las cuentas" subtitle="Por provincia">
          <ShareBars rows={m.top_provinces.map(p => ({ label: p.province || 'Sin provincia', value: p.accounts }))} empty="Todavía sin datos de provincia." />
        </Card>
      </div>

      <Card title="Planes" className="mt-4">
        {m.plans.length === 0 ? <p className="text-sm text-slate-500">Ninguna cuenta tiene plan asignado todavía.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-slate-500"><tr><th scope="col" className="py-1.5 font-medium">Plan</th><th scope="col" className="font-medium">Estado</th><th scope="col" className="text-right font-medium">Cuentas</th><th scope="col" className="text-right font-medium">Ingreso mensual</th></tr></thead>
              <tbody>
                {m.plans.map(p => (
                  <tr key={`${p.plan}${p.status}${p.currency}`} className="border-t border-slate-100">
                    <td className="py-2.5 font-medium text-slate-800">{PLAN_LABEL[p.plan]}</td>
                    <td className="text-slate-600">{BILLING_LABEL[p.status]}</td>
                    <td className="text-right tabular-nums">{fmtNum(p.accounts)}</td>
                    <td className="text-right tabular-nums">{p.status === 'active' ? fmtMoney(p.mrr, p.currency) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </Page>
  )
}
