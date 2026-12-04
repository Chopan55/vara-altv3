'use client'
import { useCallback, useState } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, Download, Loader2, Search, UserPlus } from 'lucide-react'
import { useLoad } from '@/hooks/useLoad'
import {
  inviteAccount, listAccounts, type AccountList, type AccountRow, type AdminError,
} from '@/lib/supabase/adminAccounts'
import {
  BILLING_LABEL, btnGhost, btnPrimary, Card, ErrorBox, fieldCls, Page, PLAN_LABEL, ROLE_LABEL, StatusBadge,
} from '@/components/admin/ui'
import { fmtDate, fmtNum } from '@/components/admin/charts'

const PAGE = 25
const SORTS = [
  { v: 'created_at', l: 'Más nuevas' }, { v: 'last_sign_in_at', l: 'Última entrada' },
  { v: 'operations_count', l: 'Más operaciones' }, { v: 'email', l: 'Mail (A-Z)' },
]

function csv(rows: AccountRow[]) {
  const esc = (s: unknown) => `"${String(s ?? '').replace(/"/g, '""')}"`
  const head = ['id', 'mail', 'nombre', 'telefono', 'provincia', 'rol', 'estado', 'plan', 'alta', 'ultima_entrada', 'operaciones', 'propiedades']
  const body = rows.map(r => [r.id, r.email, r.full_name, r.phone, r.province, r.role, r.status, r.plan, r.created_at, r.last_sign_in_at, r.operations_count, r.properties_count].map(esc).join(','))
  return '﻿' + [head.join(','), ...body].join('\n')
}

export default function CuentasPage() {
  const [q, setQ] = useState({ search: '', status: '', role: '', plan: '', sort: 'created_at', dir: 'desc' as 'asc' | 'desc' })
  const [draft, setDraft] = useState('')
  const [page, setPage] = useState(0)
  const [data, setData] = useState<AccountList | null>(null)
  const [err, setErr] = useState<{ error: AdminError; message?: string } | null>(null)
  const [loading, setLoading] = useState(true)
  const [invite, setInvite] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const r = await listAccounts({ ...q, limit: PAGE, offset: page * PAGE })
    setData(r.data ?? null); setErr(r.error ? { error: r.error, message: r.message } : null)
    setLoading(false)
  }, [q, page])
  useLoad(load)

  const set = (patch: Partial<typeof q>) => { setPage(0); setQ(p => ({ ...p, ...patch })) }
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE)) : 1

  function download() {
    if (!data) return
    const url = URL.createObjectURL(new Blob([csv(data.rows)], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a'); a.href = url; a.download = 'cuentas-vara.csv'; a.click(); URL.revokeObjectURL(url)
  }

  if (err && !data) return <ErrorBox {...err} />

  return (
    <Page wide title="Cuentas" subtitle={data ? `${fmtNum(data.total)} cuentas con estos filtros.` : undefined}
      actions={<div className="flex gap-2">
        <button type="button" onClick={download} disabled={!data?.rows.length} className={btnGhost}><Download size={14} aria-hidden="true" /> Exportar página (CSV)</button>
        <button type="button" onClick={() => setInvite(v => !v)} className={btnPrimary}><UserPlus size={14} aria-hidden="true" /> Invitar cuenta</button>
      </div>}>
      {invite && <InviteForm onDone={() => { setInvite(false); void load() }} />}

      <form onSubmit={e => { e.preventDefault(); set({ search: draft.trim() }) }} className="flex flex-wrap items-end gap-2">
        <div className="relative min-w-[14rem] flex-1">
          <label htmlFor="b" className="sr-only">Buscar por mail, nombre o teléfono</label>
          <Search size={15} className="absolute left-3 top-2.5 text-slate-400" aria-hidden="true" />
          <input id="b" value={draft} onChange={e => setDraft(e.target.value)} placeholder="Buscar por mail, nombre o teléfono" className={`${fieldCls} pl-9`} />
        </div>
        <Select label="Estado" value={q.status} onChange={v => set({ status: v })} options={[['', 'Todos'], ['active', 'Activas'], ['suspended', 'Suspendidas'], ['deleted', 'De baja']]} />
        <Select label="Rol" value={q.role} onChange={v => set({ role: v })} options={[['', 'Todos'], ['CLIENT', 'Clientes'], ['PARTNER', 'Partners'], ['ADMIN', 'Admins']]} />
        <Select label="Plan" value={q.plan} onChange={v => set({ plan: v })} options={[['', 'Todos'], ['none', 'Sin plan'], ['essential', 'Essential'], ['plus', 'Plus'], ['premium', 'Premium']]} />
        <Select label="Orden" value={q.sort} onChange={v => set({ sort: v })} options={SORTS.map(s => [s.v, s.l] as [string, string])} />
        <button type="submit" className={btnPrimary}>Buscar</button>
      </form>

      <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-card" aria-busy={loading}>
        {loading && <div className="flex justify-center p-2"><Loader2 size={16} className="animate-spin text-slate-300" aria-label="Cargando" /></div>}
        {data && data.rows.length === 0 && <p className="p-8 text-center text-sm text-slate-500">No hay cuentas con estos filtros.</p>}
        {data && data.rows.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr><th scope="col" className="px-4 py-2.5">Cuenta</th><th scope="col">Estado</th><th scope="col">Rol</th><th scope="col">Plan</th><th scope="col">Alta</th><th scope="col">Última entrada</th><th scope="col" className="text-right">Oper.</th><th scope="col" className="pr-4 text-right">Prop.</th></tr>
              </thead>
              <tbody>
                {data.rows.map(r => (
                  <tr key={r.id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="px-4 py-2.5">
                      <Link href={`/admin/cuentas/${r.id}`} className="font-semibold text-slate-900 hover:text-brand-700">{r.full_name || r.email || 'Sin nombre'}</Link>
                      <p className="text-xs text-slate-500">{r.email}{!r.email_confirmed && ' · sin confirmar'}</p>
                    </td>
                    <td><StatusBadge status={r.status} /></td>
                    <td className="text-slate-600">{ROLE_LABEL[r.role]}</td>
                    <td className="text-slate-600">{PLAN_LABEL[r.plan ?? 'none']}{r.billing_status && r.billing_status !== 'free_beta' ? <span className="text-xs text-slate-400"> · {BILLING_LABEL[r.billing_status]}</span> : null}</td>
                    <td className="text-slate-600">{fmtDate(r.created_at)}</td>
                    <td className="text-slate-600">{fmtDate(r.last_sign_in_at)}</td>
                    <td className="text-right tabular-nums">{r.operations_count}</td>
                    <td className="pr-4 text-right tabular-nums">{r.properties_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
        <span>Página {page + 1} de {pages}</span>
        <div className="flex gap-2">
          <button type="button" className={btnGhost} disabled={page === 0 || loading} onClick={() => setPage(p => p - 1)}><ChevronLeft size={14} aria-hidden="true" /> Anterior</button>
          <button type="button" className={btnGhost} disabled={page + 1 >= pages || loading} onClick={() => setPage(p => p + 1)}>Siguiente <ChevronRight size={14} aria-hidden="true" /></button>
        </div>
      </div>
    </Page>
  )
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <label className="text-xs font-medium text-slate-500">
      {label}
      <select value={value} onChange={e => onChange(e.target.value)} className={`${fieldCls} mt-1 w-auto`}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  )
}

function InviteForm({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null)
    const r = await inviteAccount(email, name)
    setBusy(false)
    if (r.error) return setMsg({ ok: false, text: r.message ?? 'No se pudo invitar.' })
    setMsg({ ok: true, text: 'Invitación enviada. La persona elige su propia contraseña desde el mail.' })
    setTimeout(onDone, 1200)
  }
  return (
    <Card title="Dar de alta una cuenta" className="mb-4">
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label className="text-xs font-medium text-slate-500">Mail<input type="email" required value={email} onChange={e => setEmail(e.target.value)} className={`${fieldCls} mt-1`} /></label>
        <label className="text-xs font-medium text-slate-500">Nombre (opcional)<input value={name} onChange={e => setName(e.target.value)} className={`${fieldCls} mt-1`} /></label>
        <button type="submit" disabled={busy || !email} className={btnPrimary}>{busy ? 'Enviando…' : 'Enviar invitación'}</button>
      </form>
      <p className="mt-2 text-xs text-slate-500">La persona recibe un mail y define su contraseña. El equipo no ve ni elige contraseñas.</p>
      {msg && <p role="status" className={`mt-2 text-xs font-semibold ${msg.ok ? 'text-emerald-700' : 'text-red-700'}`}>{msg.text}</p>}
    </Card>
  )
}
