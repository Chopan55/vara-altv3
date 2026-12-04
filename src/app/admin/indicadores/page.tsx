'use client'
import { useCallback, useState } from 'react'
import { useLoad } from '@/hooks/useLoad'
import { getMetrics, type AdminError, type Metrics } from '@/lib/supabase/adminAccounts'
import { BILLING_LABEL, Card, ErrorBox, Loading, Page, PeriodPicker, PLAN_LABEL } from '@/components/admin/ui'
import { Kpi, TrendChart, delta, fmtMoney, fmtNum } from '@/components/admin/charts'

const SERIES = [
  { key: 'signups', label: 'Altas', color: '#2563eb' },
  { key: 'active_users', label: 'Cuentas activas', color: '#059669' },
  { key: 'operations_created', label: 'Operaciones creadas', color: '#7c3aed' },
  { key: 'properties_created', label: 'Propiedades cargadas', color: '#d97706' },
  { key: 'offers_created', label: 'Ofertas', color: '#db2777' },
  { key: 'visit_bookings', label: 'Visitas pedidas', color: '#0891b2' },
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

  if (loading && !m) return <Loading />
  if (err) return <ErrorBox {...err} />
  if (!m) return null
  const labels = m.series.map(p => p.day.slice(5))
  const ret = m.retention.cohort ? Math.round((m.retention.returned_w1 / m.retention.cohort) * 100) : null

  return (
    <Page wide title="Indicadores y tendencias" subtitle="La flecha compara la segunda mitad del período con la primera." actions={<PeriodPicker value={days} onChange={setDays} />}>
      <div className="grid gap-4 md:grid-cols-2">
        {SERIES.map(s => {
          const values = m.series.map(p => p[s.key])
          return (
            <Card key={s.key}>
              <div className="mb-2"><Kpi label={s.label} value={fmtNum(values.reduce((a, b) => a + b, 0))} sub={`en ${days} días`} trend={delta(values)} /></div>
              <TrendChart values={values} labels={labels} color={s.color} label={s.label} />
            </Card>
          )
        })}
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Card title="Retención de la primera semana">
          <p className="text-3xl font-extrabold tabular-nums text-slate-900">{ret === null ? '—' : `${ret}%`}</p>
          <p className="mt-1 text-xs text-slate-500">{fmtNum(m.retention.returned_w1)} de {fmtNum(m.retention.cohort)} cuentas nuevas volvieron en sus primeros 7 días.</p>
        </Card>
        <Card title="Dónde están las cuentas">
          {m.top_provinces.length === 0 ? <p className="text-sm text-slate-500">Todavía sin datos de provincia.</p> : (
            <ul className="space-y-1.5 text-sm">
              {m.top_provinces.map(p => (
                <li key={p.province ?? 'sin'} className="flex justify-between"><span className="text-slate-700">{p.province || 'Sin provincia'}</span><b className="tabular-nums">{fmtNum(p.accounts)}</b></li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card title="Planes" className="mt-4">
        {m.plans.length === 0 ? <p className="text-sm text-slate-500">Ninguna cuenta tiene plan asignado todavía.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-slate-500"><tr><th scope="col" className="py-1.5">Plan</th><th scope="col">Estado</th><th scope="col" className="text-right">Cuentas</th><th scope="col" className="text-right">Ingreso mensual</th></tr></thead>
              <tbody>
                {m.plans.map(p => (
                  <tr key={`${p.plan}${p.status}${p.currency}`} className="border-t border-slate-100">
                    <td className="py-2 font-medium text-slate-800">{PLAN_LABEL[p.plan]}</td>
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
