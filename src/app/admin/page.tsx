'use client'
import { useCallback, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, CheckCircle2 } from 'lucide-react'
import { useLoad } from '@/hooks/useLoad'
import { getMetrics, type AdminError, type Metrics } from '@/lib/supabase/adminAccounts'
import { Card, ErrorBox, Loading, Page, PeriodPicker } from '@/components/admin/ui'
import { Kpi, MultiLineChart, PALETTE, BarChart, delta, fmtMoney, fmtNum } from '@/components/admin/charts'
import { movingAverage, pct, sum } from '@/lib/admin/chartMath'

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

  if (loading && !m) return <Page wide title="Resumen" subtitle="Resumen de cuentas, actividad e ingresos de VARA."><Loading /></Page>
  if (err) return <ErrorBox {...err} />
  if (!m) return null

  const labels = m.series.map(p => p.day)
  const signups = m.series.map(p => p.signups)
  const active = m.series.map(p => p.active_users)
  const ops = m.series.map(p => p.operations_created)
  const a = m.attention
  const attention = [
    { n: a.pending_identity, text: 'verificaciones de identidad para revisar', href: '/admin/identidad' },
    { n: a.open_incidents, text: 'incidentes de seguridad abiertos', href: '/admin/visitas' },
    { n: a.past_due, text: 'cuentas con pago atrasado', href: '/admin/facturacion' },
    { n: a.unconfirmed_7d, text: 'cuentas con correo electrónico sin confirmar desde hace más de 7 días', href: '/admin/cuentas' },
    { n: a.never_signed_in_7d, text: 'cuentas sin inicio de sesión (más de 7 días)', href: '/admin/cuentas' },
  ].filter(x => x.n > 0)
  const activePct = pct(m.totals.active_30d, m.totals.accounts)
  const smooth = days >= 14

  return (
    <Page wide title="Resumen" subtitle="Resumen de cuentas, actividad e ingresos de VARA." actions={<PeriodPicker value={days} onChange={setDays} options={[7, 30, 90]} />}>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Cuentas" value={fmtNum(m.totals.accounts)} sub={`${fmtNum(m.totals.new_in_period)} nuevas en ${days} días`} trend={delta(signups)} spark={signups} sparkColor={PALETTE.blue} />
        <Kpi label="Activas (30 días)" value={fmtNum(m.totals.active_30d)} sub={activePct === null ? undefined : `${activePct}% del total`} trend={delta(active)} spark={active} sparkColor={PALETTE.aqua} />
        <Kpi label="Operaciones creadas" value={fmtNum(sum(ops))} sub={`en ${days} días`} trend={delta(ops)} spark={ops} sparkColor={PALETTE.violet} />
        <Kpi label="Ingreso mensual simulado" value={fmtMoney(m.mrr.ARS, 'ARS')} sub={m.mrr.MXN ? `+ ${fmtMoney(m.mrr.MXN, 'MXN')}` : 'Todavía no se cobra'} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card title="Actividad" subtitle={smooth ? 'Cuentas nuevas y activas · promedio de los últimos 7 días' : 'Cuentas nuevas y cuentas activas por día'} className="lg:col-span-2">
          <MultiLineChart days={labels} series={[
            { name: 'Cuentas activas', color: PALETTE.aqua, values: smooth ? movingAverage(active) : active, total: sum(active) },
            { name: 'Altas', color: PALETTE.blue, values: smooth ? movingAverage(signups) : signups, total: sum(signups) },
          ]} />
        </Card>
        <Card title="Requiere atención" subtitle={attention.length ? 'Selecciona un elemento para resolverlo' : undefined}>
          {attention.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <CheckCircle2 size={28} className="text-emerald-500" aria-hidden="true" />
              <p className="mt-2 text-sm font-medium text-slate-700">Todo en orden</p>
              <p className="text-xs text-slate-500">No hay nada pendiente.</p>
            </div>
          ) : (
            <ul className="-mx-1 space-y-1">
              {attention.map(x => (
                <li key={x.text}>
                  <Link href={x.href} className="group flex items-start gap-2.5 rounded-xl p-2.5 text-sm hover:bg-slate-50">
                    <span className="mt-0.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-amber-50 px-1.5 text-xs font-bold tabular-nums text-amber-700">{fmtNum(x.n)}</span>
                    <span className="flex-1 text-slate-700">{x.text}</span>
                    <ArrowRight size={14} className="mt-1 text-slate-300 group-hover:text-slate-500" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Altas por día" subtitle="Cuentas creadas"><BarChart values={signups} days={labels} name="Altas" color={PALETTE.blue} height={150} /></Card>
        <Card title="Operaciones por día" subtitle="Compras y ventas iniciadas"><BarChart values={ops} days={labels} name="Operaciones" color={PALETTE.violet} height={150} /></Card>
      </div>
      <p className="mt-4 text-xs text-slate-500">El ingreso es una simulación: VARA todavía no cobra. Se calcula con los planes marcados «Activo» en cada cuenta.</p>
    </Page>
  )
}
