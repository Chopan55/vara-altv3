'use client'
import { useCallback, useRef, useState } from 'react'
import { useLoad } from '@/hooks/useLoad'
import { adminUsage, type AdminUsage, type BetaError } from '@/lib/supabase/beta'
import { Card, PeriodPicker } from '@/components/admin/ui'
import { FunnelChart, PALETTE, fmtNum } from '@/components/admin/charts'
import { pct } from '@/lib/admin/chartMath'
import { cn } from '@/lib/utils'

/** Qué funciones se usan de verdad: personas y cantidades, con porcentaje sobre la base, y por zona. */

export const FEATURE_LABEL: Record<string, string> = {
  property_analyzed: 'Cargó una propiedad', operation_buy: 'Creó una compra', operation_sell: 'Creó una venta', operation_other: 'Creó otra operación',
  document_uploaded: 'Subió documentos', offer_created: 'Hizo una oferta', negotiation: 'Armó una negociación', visit_requested: 'Pidió una visita',
  comparable_saved: 'Guardó comparables', client_context: 'Completó «Mi situación»', publish_requested: 'Pidió publicar',
  partner_applied: 'Se postuló a VARA Visit', invited_someone: 'Invitó a alguien',
  assistant_chat: 'Chat con el asistente', assistant_voice: 'Voz con el asistente',
}
const ZONE_COLS = ['property_analyzed', 'operation_buy', 'operation_sell', 'document_uploaded', 'offer_created', 'visit_requested', 'assistant_chat', 'assistant_voice'] as const
const PERIODS = [7, 30, 90, 0]

export default function BetaUsage() {
  const [days, setDays] = useState(30)
  const [scope, setScope] = useState<'all' | 'beta'>('all')
  const [u, setU] = useState<AdminUsage | null>(null)
  const [err, setErr] = useState<BetaError | null>(null)
  const [loading, setLoading] = useState(true)
  const seq = useRef(0)
  const load = useCallback(async () => {
    const mine = ++seq.current
    setLoading(true)
    const r = await adminUsage(days, scope)
    if (mine !== seq.current) return // llegó una respuesta más nueva: esta se descarta
    setU(r.data ?? null); setErr(r.error ?? null); setLoading(false)
  }, [days, scope])
  useLoad(load)

  const who = scope === 'beta' ? 'miembros de la beta' : 'cuentas de clientes'
  const range = days === 0 ? 'todo el historial' : `últimos ${days} días`

  return (
    <section className="mt-5 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card" aria-labelledby="uso-h">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="uso-h" className="text-sm font-extrabold text-slate-900">Qué se usa y dónde</h2>
          <p className="mt-1 text-xs text-slate-500">Personas distintas que hicieron cada cosa, sobre {u ? `${fmtNum(u.base)} ${who}` : who} · {range}.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5" role="group" aria-label="Quiénes cuentan">
            {(['all', 'beta'] as const).map(s => (
              <button key={s} type="button" aria-pressed={scope === s} onClick={() => setScope(s)}
                className={cn('rounded-[10px] px-3 py-1.5 text-xs font-semibold', scope === s ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100')}>
                {s === 'all' ? 'Todas las cuentas' : 'Solo beta'}
              </button>
            ))}
          </div>
          <PeriodPicker value={days} onChange={setDays} options={PERIODS} />
        </div>
      </div>

      {loading && !u && <p role="status" className="mt-4 text-sm text-slate-500">Cargando…</p>}
      {err && <p className="mt-4 text-sm text-red-700">{err === 'NOT_READY' ? 'Falta correr la migración 20261207000001_admin_beta_usage en Supabase.' : 'No se pudieron leer las estadísticas.'}</p>}
      {u && !err && (u.base === 0 ? <p className="mt-4 text-sm text-slate-500">No hay cuentas en este grupo todavía.</p> : <Body u={u} />)}
    </section>
  )
}

function Body({ u }: { u: AdminUsage }) {
  const f = u.funnel
  const steps = [
    { key: 'base', label: 'Cuentas', count: f.base }, { key: 'analyzed', label: 'Cargaron una propiedad', count: f.analyzed },
    { key: 'operation', label: 'Crearon una operación', count: f.operation }, { key: 'document', label: 'Subieron documentos', count: f.document },
    { key: 'action', label: 'Hicieron oferta, negociación o pidieron visita', count: f.action },
  ].map((s, i, a) => ({ ...s, fromPrevious: i === 0 ? null : pct(s.count, a[i - 1].count), fromVisitors: i === 0 ? null : pct(s.count, a[0].count) }))
  const ranked = [...u.features].sort((a, b) => b.users - a.users)
  const max = Math.max(1, ...ranked.map(x => x.users))
  const unused = Object.keys(FEATURE_LABEL).filter(k => !u.features.some(x => x.key === k))

  return (
    <div className="mt-4 space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Kpi label="Hicieron algo" value={`${pct(f.any, f.base) ?? 0}%`} sub={`${fmtNum(f.any)} de ${fmtNum(f.base)}`} />
        <Kpi label="Crearon una operación" value={`${pct(f.operation, f.base) ?? 0}%`} sub={`${fmtNum(f.operation)} personas`} />
        <Kpi label="Sin zona cargada" value={`${pct(u.gaps.no_zone, f.base) ?? 0}%`} sub={`${fmtNum(u.gaps.no_zone)} cuentas`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Función por función" subtitle="Personas y veces; % sobre la base">
          <ul className="space-y-3">
            {ranked.map(x => (
              <li key={x.key}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="truncate text-slate-700">{FEATURE_LABEL[x.key] ?? x.key}</span>
                  <span className="shrink-0 tabular-nums"><b className="text-slate-900">{fmtNum(x.users)}</b> <span className="text-xs text-slate-400">{pct(x.users, u.base)}% · {fmtNum(x.rows)} veces</span></span>
                </div>
                <div className="mt-1.5 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full" style={{ width: `${Math.max(2, (x.users / max) * 100)}%`, background: PALETTE.violet }} /></div>
              </li>
            ))}
          </ul>
          {unused.length > 0 && <p className="mt-3 text-xs text-slate-500">Nadie la usó en este período: {unused.map(k => FEATURE_LABEL[k]).join(', ')}.</p>}
          {!u.gaps.assistant_tracked && <p className="mt-2 text-xs text-amber-700">El uso del asistente (chat y voz) todavía no se registra en esta base, por eso no aparece.</p>}
        </Card>
        <Card title="Camino de la persona" subtitle="Cuántas llegan a cada paso">
          <FunnelChart rows={steps} />
        </Card>
      </div>

      <Card title="Por provincia / estado" subtitle="Personas que hicieron cada cosa y % de las cuentas de esa zona">
        <ZoneTable rows={u.zones.map(z => ({ name: z.zone, members: z.members, active: z.active, cells: ZONE_COLS.map(k => z.features[k]?.users ?? 0) }))} first="Zona" />
      </Card>
      <Card title="Ciudades con más cuentas" subtitle="Las 15 más grandes">
        <ZoneTable rows={u.cities.map(c => ({ name: `${c.city}${c.province && c.province !== 'Sin dato' ? ` · ${c.province}` : ''}`, members: c.members, active: c.active, cells: [c.operations] }))} first="Ciudad" cols={['Con operación']} />
      </Card>
      <p className="text-xs text-slate-500">La zona sale del perfil; si falta, de su primera operación o propiedad. Las zonas con pocas cuentas dan porcentajes poco confiables: mirá las cantidades.</p>
    </div>
  )
}

function ZoneTable({ rows, first, cols }: { rows: { name: string; members: number; active: number; cells: number[] }[]; first: string; cols?: string[] }) {
  const heads = cols ?? ZONE_COLS.map(k => FEATURE_LABEL[k].replace(/^(Creó|Hizo|Pidió|Subió|Analizó) (una |un )?/, '').replace(/^./, c => c.toUpperCase()))
  if (rows.length === 0) return <p className="text-sm text-slate-500">Sin datos todavía.</p>
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-xs text-slate-500"><tr>
          <th scope="col" className="py-1.5 font-medium">{first}</th><th scope="col" className="text-right font-medium">Cuentas</th><th scope="col" className="text-right font-medium">Activas</th>
          {heads.map(h => <th key={h} scope="col" className="text-right font-medium">{h}</th>)}
        </tr></thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.name} className="border-t border-slate-100">
              <td className="py-2 pr-2 font-medium text-slate-800">{r.name}</td>
              <td className="text-right tabular-nums">{fmtNum(r.members)}</td>
              <td className="text-right tabular-nums">{fmtNum(r.active)} <span className="text-xs text-slate-400">{pct(r.active, r.members)}%</span></td>
              {r.cells.map((c, i) => <td key={i} className="text-right tabular-nums">{fmtNum(c)} <span className="text-xs text-slate-400">{pct(c, r.members)}%</span></td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Kpi({ label, value, sub }: { label: string; value: string; sub: string }) {
  return <div className="rounded-2xl border border-slate-200/70 p-4"><p className="text-2xl font-black text-slate-900">{value}</p><p className="text-xs font-medium text-slate-700">{label}</p><p className="text-xs text-slate-500">{sub}</p></div>
}
