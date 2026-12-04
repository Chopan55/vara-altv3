'use client'
import { useCallback, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ArrowLeft, KeyRound, PauseCircle, PlayCircle, RotateCcw, Trash2 } from 'lucide-react'
import { useLoad } from '@/hooks/useLoad'
import {
  addBillingEntry, addNote, deleteAccount, getAccount, restoreAccount, sendPasswordReset, setBilling,
  setSuspended, updateAccount, voidBillingEntry,
  type AccountBilling, type AccountDetail, type AccountRole, type AdminError, type BillingEntry, type Currency,
} from '@/lib/supabase/adminAccounts'
import {
  BILLING_LABEL, btnDanger, btnGhost, btnPrimary, Card, ErrorBox, fieldCls, Loading, Page, PLAN_LABEL, ROLE_LABEL, StatusBadge,
} from '@/components/admin/ui'
import { fmtDate, fmtDateTime, fmtMoney } from '@/components/admin/charts'

const AUDIT_LABEL: Record<string, string> = {
  reset_password_sent: 'Se envió el mail para cambiar la contraseña',
  account_invited: 'Se invitó la cuenta', account_updated: 'Se editaron los datos', account_suspended: 'Se suspendió',
  account_reactivated: 'Se reactivó', account_deleted: 'Se dio de baja', account_restored: 'Se restauró la baja',
  account_purged: 'Se borró definitivamente', billing_set: 'Se cambió el plan o la facturación',
  billing_entry_added: 'Se registró un movimiento de facturación', billing_entry_voided: 'Se anuló un movimiento', note_added: 'Se agregó una nota',
}

export default function CuentaDetallePage() {
  const { id } = useParams<{ id: string }>()
  const [d, setD] = useState<AccountDetail | null>(null)
  const [err, setErr] = useState<{ error: AdminError; message?: string } | null>(null)
  const [loading, setLoading] = useState(true)
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const r = await getAccount(id)
    setD(r.data ?? null); setErr(r.error ? { error: r.error, message: r.message } : null)
    setLoading(false)
  }, [id])
  useLoad(load)

  /** Corre una acción, muestra el resultado y recarga la ficha. */
  async function act(run: () => Promise<{ error?: AdminError; message?: string }>, okText: string) {
    if (busy) return false
    setBusy(true); setFlash(null)
    try {
      const r = await run()
      if (r.error) { setFlash({ ok: false, text: r.message ?? 'No se pudo completar.' }); return false }
      setFlash({ ok: true, text: okText }); await load(); return true
    } finally { setBusy(false) }
  }

  if (loading) return <Loading />
  if (err || !d) return <ErrorBox error={err?.error ?? 'FAILED'} message={err?.message} />
  const a = d.account

  return (
    <Page wide title={a.full_name || a.email || 'Cuenta'} subtitle={a.email ?? undefined}
      actions={<Link href="/admin/cuentas" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800"><ArrowLeft size={14} aria-hidden="true" /> Cuentas</Link>}>
      <div className="mb-4 flex flex-wrap items-center gap-3 text-xs text-slate-500">
        <StatusBadge status={a.status} /> <span>{ROLE_LABEL[a.role]}</span>
        <span>Alta {fmtDate(a.created_at)}</span><span>Última entrada {fmtDateTime(a.last_sign_in_at)}</span>
        <span>{a.email_confirmed ? 'Mail confirmado' : 'Mail sin confirmar'}</span>
      </div>
      {flash && <p role="status" className={`mb-4 rounded-xl px-3 py-2 text-sm font-semibold ${flash.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>{flash.text}</p>}

      {/* Mientras corre una acción se bloquean todos los botones: nada se dispara dos veces. */}
      <fieldset disabled={busy} aria-busy={busy} className="m-0 min-w-0 border-0 p-0">
      <div className="grid gap-4 lg:grid-cols-2">
        <ProfileCard d={d} act={act} />
        <AccessCard d={d} act={act} />
        <BillingCard d={d} act={act} />
        <EntriesCard d={d} act={act} />
        <Card title="Uso">
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {([['Operaciones', d.counts.operations], ['Propiedades', d.counts.properties], ['Ofertas', d.counts.offers], ['Visitas pedidas', d.counts.visit_bookings]] as const).map(([k, v]) => (
              <div key={k}><dt className="text-xs text-slate-500">{k}</dt><dd className="text-xl font-extrabold tabular-nums text-slate-900">{v}</dd></div>
            ))}
          </dl>
          {d.recent_activity.length > 0 && (
            <ul className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-600">
              {d.recent_activity.slice(0, 8).map((e, i) => (
                <li key={e.id ?? i} className="flex justify-between gap-3"><span>{String(e.type ?? 'actividad')}</span><span className="text-slate-400">{fmtDateTime(e.created_at ?? e.at)}</span></li>
              ))}
            </ul>
          )}
        </Card>
        <NotesCard d={d} act={act} />
      </div>
      </fieldset>

      <Card title="Historial de cambios del equipo" className="mt-4">
        {d.audit.length === 0 ? <p className="text-sm text-slate-500">Todavía no hay cambios registrados.</p> : (
          <ul className="space-y-1.5 text-sm">
            {d.audit.map(x => (
              <li key={x.id} className="flex justify-between gap-3"><span className="text-slate-700">{AUDIT_LABEL[x.action] ?? x.action}</span><span className="shrink-0 text-xs text-slate-400">{fmtDateTime(x.at)}</span></li>
            ))}
          </ul>
        )}
      </Card>
    </Page>
  )
}

type Act = (run: () => Promise<{ error?: AdminError; message?: string }>, okText: string) => Promise<boolean>

function ProfileCard({ d, act }: { d: AccountDetail; act: Act }) {
  const a = d.account
  const [v, setV] = useState({ full_name: a.full_name ?? '', phone: a.phone ?? '', province: a.province ?? '', role: a.role as AccountRole })
  return (
    <Card title="Datos de la cuenta">
      <form onSubmit={e => { e.preventDefault(); void act(() => updateAccount(a.id, v), 'Datos guardados.') }} className="space-y-3">
        <label className="block text-xs font-medium text-slate-500">Nombre<input value={v.full_name} onChange={e => setV({ ...v, full_name: e.target.value })} className={`${fieldCls} mt-1`} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-xs font-medium text-slate-500">Teléfono<input value={v.phone} onChange={e => setV({ ...v, phone: e.target.value })} className={`${fieldCls} mt-1`} /></label>
          <label className="block text-xs font-medium text-slate-500">Provincia<input value={v.province} onChange={e => setV({ ...v, province: e.target.value })} className={`${fieldCls} mt-1`} /></label>
        </div>
        <label className="block text-xs font-medium text-slate-500">Rol
          <select value={v.role} onChange={e => setV({ ...v, role: e.target.value as AccountRole })} className={`${fieldCls} mt-1`}>
            {(Object.keys(ROLE_LABEL) as AccountRole[]).map(r => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
          </select>
        </label>
        {v.role === 'ADMIN' && a.role !== 'ADMIN' && <p className="text-xs font-semibold text-amber-700">Ojo: un admin ve y modifica todas las cuentas.</p>}
        <p className="text-xs text-slate-500">El mail no se edita desde acá: lo cambia la propia persona.</p>
        <button type="submit" className={btnPrimary}>Guardar datos</button>
      </form>
    </Card>
  )
}

function AccessCard({ d, act }: { d: AccountDetail; act: Act }) {
  const a = d.account
  const [reason, setReason] = useState('')
  const [confirm, setConfirm] = useState('')
  const [step, setStep] = useState<'none' | 'suspend' | 'delete' | 'purge'>('none')
  return (
    <Card title="Acceso y baja">
      <div className="space-y-4 text-sm">
        <div>
          <p className="text-xs text-slate-500">La persona recibe un mail para elegir una contraseña nueva. El equipo nunca ve contraseñas.</p>
          <button type="button" disabled={!a.email} onClick={() => void act(() => sendPasswordReset(a.id), 'Mail enviado.')} className={`${btnGhost} mt-2`}><KeyRound size={14} aria-hidden="true" /> Enviar mail para cambiar contraseña</button>
        </div>

        {a.status === 'deleted' ? (
          <div className="space-y-2 border-t border-slate-100 pt-3">
            <p className="text-slate-700">Cuenta de baja desde {fmtDate(a.deleted_at)}. No puede entrar.</p>
            <button type="button" onClick={() => void act(() => restoreAccount(a.id), 'Cuenta restaurada.')} className={btnGhost}><RotateCcw size={14} aria-hidden="true" /> Restaurar</button>
            {step !== 'purge' ? <button type="button" onClick={() => setStep('purge')} className={`${btnDanger} ml-2`}><Trash2 size={14} aria-hidden="true" /> Borrar definitivamente…</button> : (
              <div className="rounded-xl border border-red-200 bg-red-50/50 p-3">
                <p className="text-xs text-red-800">Esto borra la cuenta y todos sus datos y no se puede deshacer. Escribí el mail para confirmar: <b>{a.email}</b></p>
                <input value={confirm} onChange={e => setConfirm(e.target.value)} aria-label="Mail de la cuenta para confirmar" className={`${fieldCls} mt-2`} />
                <div className="mt-2 flex gap-2">
                  <button type="button" disabled={confirm.trim().toLowerCase() !== (a.email ?? '').toLowerCase()} onClick={() => void act(() => deleteAccount(a.id, confirm, true), 'Cuenta borrada.')} className={btnDanger}>Borrar para siempre</button>
                  <button type="button" onClick={() => setStep('none')} className={btnGhost}>Cancelar</button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3 border-t border-slate-100 pt-3">
            {a.status === 'suspended' ? (
              <div>
                <p className="text-slate-700">Suspendida{a.suspended_reason ? `: ${a.suspended_reason}` : ''}. No puede entrar.</p>
                <button type="button" onClick={() => void act(() => setSuspended(a.id, false), 'Cuenta reactivada.')} className={`${btnGhost} mt-2`}><PlayCircle size={14} aria-hidden="true" /> Reactivar</button>
              </div>
            ) : step === 'suspend' ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3">
                <label className="text-xs font-medium text-slate-600">Motivo (queda en el historial)<input value={reason} onChange={e => setReason(e.target.value)} className={`${fieldCls} mt-1`} /></label>
                <div className="mt-2 flex gap-2">
                  <button type="button" onClick={() => void act(() => setSuspended(a.id, true, reason), 'Cuenta suspendida.')} className={btnPrimary}>Suspender</button>
                  <button type="button" onClick={() => setStep('none')} className={btnGhost}>Cancelar</button>
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => setStep('suspend')} className={btnGhost}><PauseCircle size={14} aria-hidden="true" /> Suspender (reversible)</button>
            )}
            {step === 'delete' ? (
              <div className="rounded-xl border border-red-200 bg-red-50/50 p-3">
                <p className="text-xs text-red-800">La cuenta deja de funcionar pero los datos se conservan y se puede restaurar. El borrado definitivo es un paso aparte.</p>
                <div className="mt-2 flex gap-2">
                  <button type="button" onClick={() => void act(() => deleteAccount(a.id, '', false), 'Cuenta dada de baja.')} className={btnDanger}>Dar de baja</button>
                  <button type="button" onClick={() => setStep('none')} className={btnGhost}>Cancelar</button>
                </div>
              </div>
            ) : <button type="button" onClick={() => setStep('delete')} className={btnDanger}><Trash2 size={14} aria-hidden="true" /> Dar de baja…</button>}
          </div>
        )}
      </div>
    </Card>
  )
}

const BLANK: AccountBilling = { plan: 'none', status: 'free_beta', currency: 'ARS', price_amount: 0, ai_credits: 0, extra_credits: 0, current_period_end: null }

function BillingCard({ d, act }: { d: AccountDetail; act: Act }) {
  const [b, setB] = useState<AccountBilling>(d.billing ?? BLANK)
  const num = (s: string) => (s === '' ? 0 : Number(s))
  return (
    <Card title="Plan y facturación">
      <form onSubmit={e => { e.preventDefault(); void act(() => setBilling(d.account.id, b), 'Plan guardado.') }} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs font-medium text-slate-500">Plan
            <select value={b.plan} onChange={e => setB({ ...b, plan: e.target.value as AccountBilling['plan'] })} className={`${fieldCls} mt-1`}>
              {(Object.keys(PLAN_LABEL) as AccountBilling['plan'][]).map(p => <option key={p} value={p}>{PLAN_LABEL[p]}</option>)}
            </select></label>
          <label className="text-xs font-medium text-slate-500">Estado
            <select value={b.status} onChange={e => setB({ ...b, status: e.target.value as AccountBilling['status'] })} className={`${fieldCls} mt-1`}>
              {(Object.keys(BILLING_LABEL) as AccountBilling['status'][]).map(s => <option key={s} value={s}>{BILLING_LABEL[s]}</option>)}
            </select></label>
          <label className="text-xs font-medium text-slate-500">Moneda
            <select value={b.currency} onChange={e => setB({ ...b, currency: e.target.value as Currency })} className={`${fieldCls} mt-1`}><option>ARS</option><option>MXN</option></select></label>
          <label className="text-xs font-medium text-slate-500">Precio mensual<input type="number" min={0} value={b.price_amount} onChange={e => setB({ ...b, price_amount: num(e.target.value) })} className={`${fieldCls} mt-1`} /></label>
          <label className="text-xs font-medium text-slate-500">Créditos de IA<input type="number" min={0} value={b.ai_credits} onChange={e => setB({ ...b, ai_credits: num(e.target.value) })} className={`${fieldCls} mt-1`} /></label>
          <label className="text-xs font-medium text-slate-500">Créditos extra<input type="number" min={0} value={b.extra_credits} onChange={e => setB({ ...b, extra_credits: num(e.target.value) })} className={`${fieldCls} mt-1`} /></label>
        </div>
        <label className="block text-xs font-medium text-slate-500">Vence el
          <input type="date" value={b.current_period_end?.slice(0, 10) ?? ''} onChange={e => setB({ ...b, current_period_end: e.target.value ? new Date(e.target.value).toISOString() : null })} className={`${fieldCls} mt-1`} /></label>
        <p className="text-xs text-slate-500">VARA todavía no cobra: esto es el registro del plan que tiene o tendría la cuenta.</p>
        <button type="submit" className={btnPrimary}>Guardar plan</button>
      </form>
    </Card>
  )
}

function EntriesCard({ d, act }: { d: AccountDetail; act: Act }) {
  const [e, setE] = useState<{ kind: BillingEntry['kind']; amount: string; currency: Currency; status: BillingEntry['status']; reference: string; description: string }>(
    { kind: 'invoice', amount: '', currency: d.billing?.currency ?? 'ARS', status: 'issued', reference: '', description: '' })
  const KIND: Record<BillingEntry['kind'], string> = { invoice: 'Factura', payment: 'Pago', credit_grant: 'Créditos regalados', adjustment: 'Ajuste', refund: 'Devolución' }
  return (
    <Card title="Movimientos (registro manual)">
      {d.entries.length === 0 ? <p className="text-sm text-slate-500">Sin movimientos.</p> : (
        <ul className="divide-y divide-slate-100 text-sm">
          {d.entries.map(x => (
            <li key={x.id} className="flex items-center justify-between gap-3 py-2">
              <div className={x.status === 'void' ? 'text-slate-400 line-through' : ''}>
                <p className="font-medium text-slate-800">{KIND[x.kind]} · {fmtMoney(x.amount, x.currency)}</p>
                <p className="text-xs text-slate-500">{fmtDate(x.created_at)}{x.reference ? ` · ${x.reference}` : ''}{x.description ? ` · ${x.description}` : ''}</p>
              </div>
              {x.status !== 'void' && <button type="button" onClick={() => void act(() => voidBillingEntry(x.id), 'Movimiento anulado.')} className="text-xs font-semibold text-red-700 hover:underline">Anular</button>}
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={async ev => {
        ev.preventDefault()
        if (await act(() => addBillingEntry(d.account.id, { ...e, amount: Number(e.amount) }), 'Movimiento registrado.')) setE({ ...e, amount: '', reference: '', description: '' })
      }} className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
        <select aria-label="Tipo" value={e.kind} onChange={ev => setE({ ...e, kind: ev.target.value as BillingEntry['kind'] })} className={fieldCls}>
          {(Object.keys(KIND) as BillingEntry['kind'][]).map(k => <option key={k} value={k}>{KIND[k]}</option>)}</select>
        <input aria-label="Monto" required type="number" step="0.01" placeholder="Monto" value={e.amount} onChange={ev => setE({ ...e, amount: ev.target.value })} className={fieldCls} />
        <select aria-label="Estado" value={e.status} onChange={ev => setE({ ...e, status: ev.target.value as BillingEntry['status'] })} className={fieldCls}>
          <option value="issued">Emitido</option><option value="paid">Pagado</option><option value="draft">Borrador</option></select>
        <input aria-label="Número o referencia" placeholder="Nº de factura o referencia" value={e.reference} onChange={ev => setE({ ...e, reference: ev.target.value })} className={fieldCls} />
        <input aria-label="Detalle" placeholder="Detalle" value={e.description} onChange={ev => setE({ ...e, description: ev.target.value })} className={`${fieldCls} col-span-2`} />
        <button type="submit" disabled={!e.amount} className={`${btnPrimary} col-span-2`}>Registrar movimiento</button>
      </form>
    </Card>
  )
}

function NotesCard({ d, act }: { d: AccountDetail; act: Act }) {
  const [body, setBody] = useState('')
  return (
    <Card title="Notas internas">
      <form onSubmit={async e => { e.preventDefault(); if (await act(() => addNote(d.account.id, body), 'Nota guardada.')) setBody('') }} className="space-y-2">
        <textarea aria-label="Nueva nota" value={body} onChange={e => setBody(e.target.value)} maxLength={2000} rows={3} placeholder="Ej.: pidió pasarse a Plus cuando cobremos" className={fieldCls} />
        <button type="submit" disabled={!body.trim()} className={btnPrimary}>Agregar nota</button>
      </form>
      <ul className="mt-3 space-y-2">
        {d.notes.map(n => (
          <li key={n.id} className="rounded-xl bg-slate-50 p-3 text-sm text-slate-700"><p className="whitespace-pre-wrap">{n.body}</p><p className="mt-1 text-[11px] text-slate-400">{fmtDateTime(n.created_at)}</p></li>
        ))}
      </ul>
    </Card>
  )
}
