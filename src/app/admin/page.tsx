'use client'
import { useCallback, useState } from 'react'
import Link from 'next/link'
import { AlertTriangle, ArrowRight } from 'lucide-react'
import { useLoad } from '@/hooks/useLoad'
import { getMetrics, type AdminError, type Metrics } from '@/lib/supabase/adminAccounts'
import { Card, ErrorBox, Loading, Page, PeriodPicker } from '@/components/admin/ui'
import { Kpi, TrendChart, delta, fmtMoney, fmtNum } from '@/components/admin/charts'

/** Resumen: lo que pasó, lo que anda bien y lo que pide atención hoy. */
export default function AdminHome() {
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

  const signups = m.series.map(p => p.signups)
  const active = m.series.map(p => p.active_users)
  const labels = m.series.map(p => p.day.slice(5))
  const a = m.attention
  const attention = [
    { n: a.pending_identity, text: 'verificaciones de identidad para revisar', href: '/admin/identidad' },
    { n: a.open_incidents, text: 'incidentes de seguridad abiertos', href: '/admin/visitas' },
    { n: a.past_due, text: 'cuentas con pago atrasado', href: '/admin/facturacion' },
    { n: a.unconfirmed_7d, text: 'cuentas sin confirmar el mail hace más de 7 días', href: '/admin/cuentas' },
    { n: a.never_signed_in_7d, text: 'cuentas que nunca entraron (más de 7 días)', href: '/admin/cuentas' },
  ].filter(x => x.n > 0)

  return (
    <Page wide title="Resumen" subtitle="Cuentas, actividad y plata de VARA, de un vistazo." actions={<PeriodPicker value={days} onChange={setDays} options={[7, 30, 90]} />}>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Cuentas" value={fmtNum(m.totals.accounts)} sub={`${fmtNum(m.totals.new_in_period)} nuevas en ${days} días`} trend={delta(signups)} />
        <Kpi label="Activas (30 días)" value={fmtNum(m.totals.active_30d)} sub={m.totals.accounts ? `${Math.round((m.totals.active_30d / m.totals.accounts) * 100)}% del total` : undefined} trend={delta(active)} />
        <Kpi label="Ingreso mensual simulado" value={fmtMoney(m.mrr.ARS, 'ARS')} sub={m.mrr.MXN ? `+ ${fmtMoney(m.mrr.MXN, 'MXN')}` : 'Todavía no se cobra'} />
        <Kpi label="Suspendidas / de baja" value={`${fmtNum(m.totals.suspended)} / ${fmtNum(m.totals.deleted)}`} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card title="Requiere atención" className="lg:col-span-1">
          {attention.length === 0 ? <p className="text-sm text-slate-500">Nada pendiente. Todo en orden.</p> : (
            <ul className="space-y-2">
              {attention.map(x => (
                <li key={x.text}>
                  <Link href={x.href} className="group flex items-start gap-2 rounded-xl p-2 text-sm hover:bg-slate-50">
                    <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber-600" aria-hidden="true" />
                    <span className="flex-1 text-slate-700"><b className="tabular-nums">{fmtNum(x.n)}</b> {x.text}</span>
                    <ArrowRight size={14} className="mt-0.5 text-slate-300 group-hover:text-slate-500" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Altas por día" className="lg:col-span-2"><TrendChart values={signups} labels={labels} label="Altas por día" /></Card>
      </div>
      <Card title="Cuentas activas por día" className="mt-4"><TrendChart values={active} labels={labels} color="#059669" label="Cuentas activas por día" /></Card>
      <p className="mt-4 text-xs text-slate-500">El ingreso es una simulación: VARA todavía no cobra. Se calcula con los planes marcados «Activo» en cada cuenta.</p>
    </Page>
  )
}
