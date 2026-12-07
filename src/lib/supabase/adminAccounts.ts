import { tryCreateClient } from './client'
import { getSessionUser } from '@/lib/supabase/sessionUser'

/**
 * Cliente de las funciones de administración de cuentas (migración
 * 20261203000000_admin_pro). Cada función de la base rechaza a quien no sea
 * ADMIN: esta capa solo traduce los errores a algo que la pantalla pueda decir.
 */

export type AdminError = 'NO_SESSION' | 'FORBIDDEN' | 'NOT_READY' | 'INVALID' | 'FAILED'
export type AdminResult<T> = { data?: T; error?: AdminError; message?: string }

export type AccountStatus = 'active' | 'suspended' | 'deleted'
export type AccountRole = 'CLIENT' | 'PARTNER' | 'ADMIN'
export type PlanId = 'none' | 'essential' | 'plus' | 'premium'
export type BillingStatus = 'free_beta' | 'trial' | 'active' | 'past_due' | 'canceled'
export type Currency = 'ARS' | 'MXN'

export type AccountRow = {
  id: string
  email: string | null
  full_name: string | null
  phone: string | null
  province: string | null
  role: AccountRole
  created_at: string
  last_sign_in_at: string | null
  email_confirmed: boolean
  status: AccountStatus
  plan: PlanId | null
  billing_status: BillingStatus | null
  operations_count: number
  properties_count: number
}

export type AccountList = { total: number; rows: AccountRow[] }

export type AccountBilling = {
  plan: PlanId
  status: BillingStatus
  currency: Currency
  price_amount: number
  ai_credits: number
  extra_credits: number
  current_period_end: string | null
}

export type BillingEntry = {
  id: number
  kind: 'invoice' | 'payment' | 'credit_grant' | 'adjustment' | 'refund'
  amount: number
  currency: Currency
  status: 'draft' | 'issued' | 'paid' | 'void'
  reference: string | null
  description: string | null
  created_at: string
}

export type AccountNote = { id: number; author_id: string | null; body: string; created_at: string }
export type AuditItem = { id: number; at: string; action: string; actor_user_id: string | null; metadata?: Record<string, unknown> }
export type ActivityItem = { id?: number | string; type?: string; created_at?: string; at?: string; [k: string]: unknown }

export type AccountDetail = {
  account: AccountRow & { onboarded?: boolean; suspended_at?: string | null; suspended_reason?: string | null; deleted_at?: string | null }
  billing: AccountBilling | null
  entries: BillingEntry[]
  notes: AccountNote[]
  counts: { operations: number; properties: number; offers: number; visit_bookings: number }
  recent_activity: ActivityItem[]
  audit: AuditItem[]
}

export type MetricsPoint = {
  day: string
  signups: number
  active_users: number
  operations_created: number
  properties_created: number
  offers_created: number
  visit_bookings: number
}

export type Metrics = {
  days: number
  totals: {
    accounts: number; active_30d: number; new_in_period: number; suspended: number
    deleted: number; onboarded: number; admins: number; partners: number
  }
  series: MetricsPoint[]
  plans: { plan: PlanId; status: BillingStatus; currency: Currency; accounts: number; mrr: number }[]
  mrr: { ARS: number; MXN: number; simulated?: boolean }
  retention: { cohort: number; returned_w1: number }
  top_provinces: { province: string | null; accounts: number }[]
  attention: {
    unconfirmed_7d: number; never_signed_in_7d: number; past_due: number
    pending_identity: number; open_incidents: number
  }
}

export type ListQuery = {
  search?: string; status?: string; role?: string; plan?: string
  sort?: string; dir?: 'asc' | 'desc'; limit?: number; offset?: number
}

type RpcClient = {
  auth: { getUser: () => Promise<{ data: { user: { id: string } | null } }> }
  rpc: (fn: string, args?: Record<string, unknown>) =>
    Promise<{ data: unknown; error: { code?: string; message: string } | null }>
}

/** Traduce un error de Supabase a uno de los nuestros. */
export function mapError(e: { code?: string; message: string }): { error: AdminError; message: string } {
  if (e.code === '42501' || /forbidden/i.test(e.message)) return { error: 'FORBIDDEN', message: 'Solo para el equipo de VARA.' }
  if (e.code === 'PGRST202' || e.code === '42883' || e.code === '42P01') {
    return { error: 'NOT_READY', message: 'Falta aplicar la migración 20261203000000_admin_pro en Supabase.' }
  }
  // 22023 es el error que levantan las funciones de admin con un mensaje nuestro, en castellano.
  // Cualquier otro mensaje de la base puede traer detalles internos: no se le muestra al operador.
  if (e.code === '22023') return { error: 'INVALID', message: e.message }
  if (e.code === '23514' || e.code === 'P0001') return { error: 'INVALID', message: ERROR_TEXT.INVALID }
  return { error: 'FAILED', message: ERROR_TEXT.FAILED }
}

async function call<T>(fn: string, args?: Record<string, unknown>): Promise<AdminResult<T>> {
  const supabase = tryCreateClient() as unknown as RpcClient | null
  if (!supabase) return { error: 'NOT_READY', message: 'Supabase no está configurado.' }
  const { data: auth } = await getSessionUser(supabase)
  if (!auth.user) return { error: 'NO_SESSION', message: 'Iniciá sesión con una cuenta del equipo.' }
  const { data, error } = await supabase.rpc(fn, args)
  if (error) return mapError(error)
  return { data: data as T }
}

export const ERROR_TEXT: Record<AdminError, string> = {
  NO_SESSION: 'Iniciá sesión con una cuenta del equipo.',
  FORBIDDEN: 'Solo para el equipo de VARA.',
  NOT_READY: 'Falta aplicar la migración 20261203000000_admin_pro en Supabase.',
  INVALID: 'Revisá los datos: la base no los aceptó.',
  FAILED: 'No se pudo completar. Probá de nuevo.',
}

export const listAccounts = (q: ListQuery) => call<AccountList>('admin_accounts_list', {
  p_search: q.search || null, p_status: q.status || null, p_role: q.role || null, p_plan: q.plan || null,
  p_sort: q.sort ?? 'created_at', p_dir: q.dir ?? 'desc', p_limit: q.limit ?? 25, p_offset: q.offset ?? 0,
})
export const getAccount = (id: string) => call<AccountDetail>('admin_account_get', { p_id: id })
export const updateAccount = (id: string, v: { full_name: string; phone: string; province: string; role: AccountRole }) =>
  call<unknown>('admin_account_update', { p_id: id, p_full_name: v.full_name, p_phone: v.phone, p_province: v.province, p_role: v.role })
export const setSuspended = (id: string, suspended: boolean, reason?: string) =>
  call<unknown>('admin_account_set_suspended', { p_id: id, p_suspended: suspended, p_reason: reason ?? null })
export const deleteAccount = (id: string, confirmEmail: string, purge: boolean) =>
  call<{ status: 'deleted' | 'purged' }>('admin_account_delete', { p_id: id, p_confirm_email: confirmEmail, p_purge: purge })
export const restoreAccount = (id: string) => call<unknown>('admin_account_restore', { p_id: id })
export const setBilling = (id: string, b: AccountBilling) => call<unknown>('admin_billing_set', {
  p_id: id, p_plan: b.plan, p_status: b.status, p_currency: b.currency, p_price_amount: b.price_amount,
  p_ai_credits: b.ai_credits, p_extra_credits: b.extra_credits, p_period_end: b.current_period_end,
})
export const addBillingEntry = (id: string, e: {
  kind: BillingEntry['kind']; amount: number; currency: Currency; status: BillingEntry['status']; reference: string; description: string
}) => call<unknown>('admin_billing_entry_add', {
  p_id: id, p_kind: e.kind, p_amount: e.amount, p_currency: e.currency, p_status: e.status,
  p_reference: e.reference || null, p_description: e.description || null,
})
export const voidBillingEntry = (entryId: number) => call<unknown>('admin_billing_entry_void', { p_entry_id: entryId })
export const addNote = (id: string, body: string) => call<unknown>('admin_note_add', { p_id: id, p_body: body })
export const getMetrics = (days: number) => call<Metrics>('admin_metrics', { p_days: days })

/**
 * Manda el mail de «cambiá tu contraseña» a la cuenta. La contraseña nunca la
 * ve ni la elige el equipo: la persona la define desde su mail. El mail se busca
 * en la base por id de cuenta (no se acepta uno pasado desde la pantalla) para que
 * el aviso del historial sea siempre sobre la cuenta correcta.
 */
export async function sendPasswordReset(id: string): Promise<AdminResult<true>> {
  const supabase = tryCreateClient()
  if (!supabase) return { error: 'NOT_READY', message: 'Supabase no está configurado.' }
  const acc = await getAccount(id)
  if (acc.error || !acc.data) return { error: acc.error ?? 'FAILED', message: acc.message }
  const email = acc.data.account.email
  if (!email || acc.data.account.status !== 'active') {
    return { error: 'INVALID', message: 'Solo se puede enviar a una cuenta activa con mail.' }
  }
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/login` })
  if (error) return { error: 'FAILED', message: ERROR_TEXT.FAILED }
  const logged = await call<unknown>('admin_audit_log_add', { p_id: id, p_action: 'reset_password_sent' })
  if (logged.error) return { error: 'FAILED', message: 'El mail salió, pero no quedó anotado en el historial.' }
  return { data: true }
}

/** Alta: manda una invitación por mail. Necesita la clave de servicio en el servidor. */
export async function inviteAccount(email: string, fullName: string): Promise<AdminResult<true>> {
  const res = await fetch('/api/admin/cuentas/invitar', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, full_name: fullName }),
  }).catch(() => null)
  if (!res) return { error: 'FAILED', message: 'Sin conexión.' }
  const body = await res.json().catch(() => ({})) as { error?: string; message?: string }
  if (res.ok) return { data: true }
  const map: Record<string, AdminError> = { NO_SESSION: 'NO_SESSION', FORBIDDEN: 'FORBIDDEN', NOT_READY: 'NOT_READY', INVALID: 'INVALID' }
  return { error: map[body.error ?? ''] ?? 'FAILED', message: body.message ?? ERROR_TEXT.FAILED }
}
