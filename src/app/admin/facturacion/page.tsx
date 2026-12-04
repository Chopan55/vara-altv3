'use client'
import { useCallback, useState } from 'react'
import Link from 'next/link'
import { useLoad } from '@/hooks/useLoad'
import {
  getMetrics, listAccounts, type AccountList, type AdminError, type Metrics,
} from '@/lib/supabase/adminAccounts'
import { BILLING_LABEL, Card, ErrorBox, fieldCls, Loading, Page, PLAN_LABEL } from '@/components/admin/ui'
import { Kpi, fmtDate, fmtMoney, fmtNum } from '@/components/admin/charts'

/**
 * Facturación. VARA todavía no cobra: acá se ve qué plan tiene cada cuenta, el
 * ingreso mensual que daría si todo lo «Activo» se cobrara, y quién está atrasado.
 * Los movimientos (facturas, pagos, ajustes) se registran a mano en cada cuenta.
 */
export default function FacturacionPage() {
  const [plan, setPlan] = useState('')
  const [m, setM] = useState<Metrics | null>(null)
  const [list, setList] = useState<AccountList | null>(null)
  const [err, setErr] = useState<{ error: AdminError; message?: string } | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    const [mr, lr] = await Promise.all([getMetrics(30), listAccounts({ plan, status: 'active', sort: 'created_at', limit: 100 })])
    const e = mr.error ?? lr.error
    setM(mr.data ?? null); setList(lr.data ?? null)
    setErr(e ? { error: e, message: mr.message ?? lr.message } : null)
    setLoading(false)
  }, [plan])
  useLoad(load)

  if (loading && !m) return <Loading />
  if (err) return <ErrorBox {...err} />
  if (!m || !list) return null

  const paying = m.plans.filter(p => p.status === 'active').reduce((n, p) => n + p.accounts, 0)
  const free = m.plans.filter(p => p.status === 'free_beta').reduce((n, p) => n + p.accounts, 0)

  return (
    <Page wide title="Facturación" subtitle="Planes y movimientos por cuenta. Todavía no se cobra: es el registro y la simulación.">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Ingreso mensual simulado (ARS)" value={fmtMoney(m.mrr.ARS, 'ARS')} />
        <Kpi label="Ingreso mensual simulado (MXN)" value={fmtMoney(m.mrr.MXN, 'MXN')} />
        <Kpi label="Cuentas con plan activo" value={fmtNum(paying)} sub={`${fmtNum(free)} en beta gratis`} />
        <Kpi label="Con pago atrasado" value={fmtNum(m.attention.past_due)} tone={m.attention.past_due ? 'warn' : undefined} />
      </div>

      <Card title="Cuentas activas" className="mt-4">
        <label className="text-xs font-medium text-slate-500">Plan
          <select value={plan} onChange={e => setPlan(e.target.value)} className={`${fieldCls} mt-1 w-auto`}>
            <option value="">Todos</option><option value="none">Sin plan</option>
            <option value="essential">Essential</option><option value="plus">Plus</option><option value="premium">Premium</option>
          </select>
        </label>
        {list.rows.length === 0 ? <p className="mt-3 text-sm text-slate-500">No hay cuentas con ese plan.</p> : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-slate-500"><tr><th scope="col" className="py-1.5">Cuenta</th><th scope="col">Plan</th><th scope="col">Estado de pago</th><th scope="col">Alta</th></tr></thead>
              <tbody>
                {list.rows.map(r => (
                  <tr key={r.id} className="border-t border-slate-100">
                    <td className="py-2"><Link href={`/admin/cuentas/${r.id}`} className="font-semibold text-slate-900 hover:text-brand-700">{r.full_name || r.email}</Link></td>
                    <td className="text-slate-600">{PLAN_LABEL[r.plan ?? 'none']}</td>
                    <td className="text-slate-600">{BILLING_LABEL[r.billing_status ?? 'free_beta']}</td>
                    <td className="text-slate-600">{fmtDate(r.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {list.total > list.rows.length && <p className="mt-2 text-xs text-slate-500">Se muestran las primeras {list.rows.length} de {fmtNum(list.total)}. Afiná con el filtro o buscá en Cuentas.</p>}
          </div>
        )}
      </Card>
    </Page>
  )
}
