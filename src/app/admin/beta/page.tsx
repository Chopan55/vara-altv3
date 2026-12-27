'use client'
import { useCallback, useState } from 'react'
import { Loader2, Lock } from 'lucide-react'
import { useLoad } from '@/hooks/useLoad'
import {
  adminAddFounder, adminOverview, adminPartnerApplications, adminRestoreMember, adminReviewApplication,
  adminSetSettings, adminSuspendMember, type AdminApplication, type AdminOverview, type BetaError,
} from '@/lib/supabase/beta'
import { formatDate } from '@/lib/beta/rules'
import { cn } from '@/lib/utils'
import BetaUsage from '@/components/admin/BetaUsage'

/**
 * Administración de la beta. La protección real está en la base: cada función rechaza a quien no es ADMIN.
 * Solo se ven mails enmascarados y ids; nunca los códigos de invitación.
 */

const ERROR_TEXT: Record<BetaError, string> = {
  NO_SESSION: 'Iniciá sesión con una cuenta del equipo.',
  FORBIDDEN: 'Solo para el equipo de VARA.',
  NOT_READY: 'Falta correr la migración 20261203000000_beta_fundadores en Supabase.',
  FAILED: 'No se pudieron leer los datos. Probá de nuevo.',
}
const EVENT_LABEL: Record<string, string> = {
  invite_created: 'Invitaciones generadas', invite_shared: 'Compartidas', invite_accepted: 'Aceptadas', user_registered: 'Registrados',
  user_activated: 'Activados', first_property_analyzed: 'Primera propiedad analizada', first_operation_created: 'Primera operación',
  invite_rejected: 'Rechazadas', invite_expired: 'Vencidas', invite_reused: 'Reutilizadas', abuse_reported: 'Reportes de abuso',
  abuse_flagged: 'Señales de abuso', partner_applied: 'Postulaciones Visit',
}
const ADD_REASON: Record<string, string> = {
  NOT_FOUND: 'No existe una cuenta con ese email. La persona tiene que registrarse primero.',
  EMAIL_NOT_VERIFIED: 'Esa cuenta todavía no confirmó su email.',
  ALREADY_MEMBER: 'Ya es parte de la beta.',
  DUPLICATE_ACCOUNT: 'Ya hay otro acceso con ese mismo email.',
}

export default function AdminBetaPage() {
  const [data, setData] = useState<AdminOverview | null>(null)
  const [apps, setApps] = useState<AdminApplication[]>([])
  const [error, setError] = useState<BetaError | null>(null)
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [form, setForm] = useState<{ enabled: boolean; requires: boolean; initial: number; max: number; ttl: number; ends: string } | null>(null)

  const load = useCallback(async () => {
    const [o, a] = await Promise.all([adminOverview(), adminPartnerApplications()])
    setData(o.data ?? null)
    setApps(a.data ?? [])
    setError(o.error ?? null)
    if (o.data) {
      const s = o.data.settings
      setForm(f => f ?? { enabled: s.enabled, requires: s.signup_requires_invite, initial: s.initial_quota, max: s.max_quota, ttl: s.invite_ttl_days, ends: s.beta_ends_at ? s.beta_ends_at.slice(0, 10) : '' })
    }
    setLoading(false)
  }, [])
  useLoad(load)

  if (loading) return <div role="status" className="flex min-h-[60vh] items-center justify-center"><Loader2 size={22} className="animate-spin text-slate-300" aria-label="Cargando" /></div>
  if (error || !data || !form) {
    return <div className="flex min-h-[60vh] items-center justify-center px-4 text-center"><div><Lock size={26} className="mx-auto text-slate-300" aria-hidden="true" /><p className="mt-2 text-sm text-slate-600">{ERROR_TEXT[error ?? 'FAILED']}</p></div></div>
  }

  async function save() {
    if (!form) return
    const r = await adminSetSettings({ enabled: form.enabled, requiresInvite: form.requires, initial: form.initial, max: form.max, ttlDays: form.ttl, endsAt: form.ends ? new Date(form.ends + 'T23:59:59Z').toISOString() : null })
    setMsg(r.error ? 'No se pudo guardar.' : 'Configuración guardada.')
    await load()
  }
  async function addFounder() {
    const r = await adminAddFounder(email.trim())
    setMsg(r.data?.ok ? 'Fundador agregado.' : (ADD_REASON[r.data?.reason ?? ''] ?? 'No se pudo agregar.'))
    if (r.data?.ok) setEmail('')
    await load()
  }
  async function toggle(userId: string, suspended: boolean) {
    if (suspended) await adminRestoreMember(userId); else await adminSuspendMember(userId, 'manual')
    await load()
  }
  async function review(id: string, status: 'IN_REVIEW' | 'APPROVED' | 'REJECTED' | 'SUSPENDED') {
    await adminReviewApplication(id, status, '')
    await load()
  }

  const num = (k: 'initial' | 'max' | 'ttl') => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: Number(e.target.value) })

  return (
    <main className="mx-auto w-full max-w-[1100px] px-4 py-6 pb-16 sm:px-8 sm:py-8">
      <h1 className="text-[26px] font-bold tracking-tight text-slate-900">VARA Beta Fundadores · administración</h1>
      {msg && <p role="status" className="mt-3 rounded-xl bg-brand-50 px-3 py-2 text-sm text-brand-800">{msg}</p>}

      <section className="mt-5 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card">
        <h2 className="text-sm font-extrabold text-slate-900">Configuración</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.enabled} onChange={e => setForm({ ...form, enabled: e.target.checked })} /> Beta activada</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.requires} disabled={!form.enabled} onChange={e => setForm({ ...form, requires: e.target.checked })} /> Cuentas nuevas solo con invitación</label>
          <Field label="Invitaciones al entrar"><input type="number" min={0} max={10} value={form.initial} onChange={num('initial')} className="w-24 rounded-lg border border-slate-300 px-2 py-1" /></Field>
          <Field label="Invitaciones al activarse"><input type="number" min={1} max={50} value={form.max} onChange={num('max')} className="w-24 rounded-lg border border-slate-300 px-2 py-1" /></Field>
          <Field label="Días de vigencia"><input type="number" min={1} max={90} value={form.ttl} onChange={num('ttl')} className="w-24 rounded-lg border border-slate-300 px-2 py-1" /></Field>
          <Field label="Fin de la beta (opcional)"><input type="date" value={form.ends} onChange={e => setForm({ ...form, ends: e.target.value })} className="rounded-lg border border-slate-300 px-2 py-1" /></Field>
        </div>
        <button onClick={save} className="mt-4 rounded-full bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800">Guardar</button>
        <p className="mt-2 text-xs text-slate-500">Las cuentas que ya existían antes de exigir invitación no se ven afectadas.</p>
      </section>

      <section className="mt-5 grid gap-3 sm:grid-cols-4">
        <Stat label="Miembros" value={data.members} /><Stat label="Activados" value={data.activated} />
        <Stat label="Suspendidos" value={data.suspended} /><Stat label="Aceptadas" value={data.invites.accepted ?? 0} />
      </section>

      <BetaUsage />

      <section className="mt-5 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card">
        <h2 className="text-sm font-extrabold text-slate-900">Métricas</h2>
        <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
          {Object.entries(EVENT_LABEL).map(([k, label]) => (
            <div key={k} className="flex justify-between border-b border-slate-100 py-1"><dt className="text-slate-600">{label}</dt><dd className="font-bold text-slate-900">{data.events[k] ?? 0}</dd></div>
          ))}
        </dl>
      </section>

      <section className="mt-5 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card">
        <h2 className="text-sm font-extrabold text-slate-900">Primeros fundadores</h2>
        <p className="mt-1 text-xs text-slate-500">Escribí el email de una cuenta que ya existe y confirmó su mail. Entra con todas sus invitaciones habilitadas.</p>
        <form onSubmit={e => { e.preventDefault(); void addFounder() }} className="mt-3 flex flex-wrap gap-2">
          <label htmlFor="founder-email" className="sr-only">Email del fundador</label>
          <input id="founder-email" type="email" value={email} onChange={e => setEmail(e.target.value)} className="min-w-64 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <button type="submit" disabled={!email.trim()} className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Agregar</button>
        </form>
      </section>

      <section className="mt-5 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card">
        <h2 className="text-sm font-extrabold text-slate-900">Miembros</h2>
        {data.members_list.length === 0 ? <p className="mt-2 text-sm text-slate-500">Todavía no hay miembros.</p> : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-slate-500"><tr><th className="py-1 pr-3">Email</th><th className="pr-3">Estado</th><th className="pr-3">Activado</th><th className="pr-3">Invitaciones</th><th className="pr-3">Alta</th><th /></tr></thead>
              <tbody>
                {data.members_list.map(m => (
                  <tr key={m.userId} className="border-t border-slate-100">
                    <td className="py-2 pr-3">{m.email}{m.invitedBy ? '' : ' · fundador'}</td>
                    <td className="pr-3"><span className={cn('rounded-full px-2 py-0.5 text-xs font-bold', m.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700')}>{m.status === 'ACTIVE' ? 'Activo' : 'Suspendido'}</span>{m.flag && <span className="ml-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-800">En revisión</span>}</td>
                    <td className="pr-3">{m.activated ? 'Sí' : 'No'}</td>
                    <td className="pr-3">{m.invitesUsed}/{m.quota}</td>
                    <td className="pr-3">{formatDate(m.createdAt)}</td>
                    <td><button onClick={() => toggle(m.userId, m.status === 'SUSPENDED' || Boolean(m.flag))} className="text-xs font-semibold text-brand-700 hover:underline">{m.status === 'SUSPENDED' ? 'Restaurar' : m.flag ? 'Liberar revisión' : 'Suspender'}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-5 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card">
        <h2 className="text-sm font-extrabold text-slate-900">VARA Visit · postulaciones</h2>
        <p className="mt-1 text-xs text-slate-500">«Aprobado» acá solo autoriza a seguir con identidad, capacitación y visitas supervisadas. No activa al partner.</p>
        {apps.length === 0 ? <p className="mt-2 text-sm text-slate-500">No hay postulaciones.</p> : (
          <ul className="mt-3 space-y-3">
            {apps.map(a => (
              <li key={a.id} className="rounded-xl border border-slate-200 p-3 text-sm">
                <p className="font-semibold text-slate-900">{a.email} · {a.zone} <span className="ml-1 text-xs font-bold text-slate-500">{a.status}</span>{a.nominatedBy && <span className="ml-1 text-xs text-brand-700">· recomendada</span>}</p>
                <p className="mt-1 text-slate-600">{a.experience}</p>
                <div className="mt-2 flex flex-wrap gap-3 text-xs font-semibold">
                  {(['IN_REVIEW', 'APPROVED', 'REJECTED', 'SUSPENDED'] as const).map(s => (
                    <button key={s} onClick={() => review(a.id, s)} disabled={a.status === s} className="text-brand-700 hover:underline disabled:text-slate-400 disabled:no-underline">{({ IN_REVIEW: 'En revisión', APPROVED: 'Aprobar', REJECTED: 'Rechazar', SUSPENDED: 'Suspender' })[s]}</button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="flex items-center justify-between gap-3 text-sm text-slate-700"><span>{label}</span>{children}</label>
}
function Stat({ label, value }: { label: string; value: number }) {
  return <div className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-card"><p className="text-2xl font-black text-slate-900">{value}</p><p className="text-xs text-slate-500">{label}</p></div>
}
