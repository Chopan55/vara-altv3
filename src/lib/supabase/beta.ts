import { tryCreateClient } from './client'
import { deviceId } from '@/lib/funnel/track'
import type { BetaStatus, MyInvite } from '@/lib/beta/rules'

/**
 * VARA Beta Fundadores (migración 20261203000000_beta_fundadores).
 * Si la migración todavía no corrió, las llamadas devuelven NOT_READY en vez de romper.
 * Nada de acá manda mensajes: compartir por WhatsApp es siempre una acción del usuario.
 */

export type BetaError = 'NOT_READY' | 'NO_SESSION' | 'FORBIDDEN' | 'FAILED'

type RpcResult = { data: unknown; error: { code?: string; message?: string } | null }
type Rpc = (fn: string, args?: Record<string, unknown>) => Promise<RpcResult>

function rpc(): Rpc | null {
  const c = tryCreateClient()
  return c ? (c.rpc.bind(c) as unknown as Rpc) : null
}

function failure(error: { code?: string; message?: string }): BetaError {
  if (error.code === '42501' || /forbidden/i.test(error.message ?? '')) return 'FORBIDDEN'
  if (error.code === '42883' || error.code === 'PGRST202' || /does not exist|could not find/i.test(error.message ?? '')) return 'NOT_READY'
  return 'FAILED'
}

async function call<T>(fn: string, args?: Record<string, unknown>): Promise<{ data?: T; error?: BetaError }> {
  const r = rpc()
  if (!r) return { error: 'NO_SESSION' }
  const { data, error } = await r(fn, args)
  if (error) return { error: failure(error) }
  return { data: data as T }
}

export type PublicBetaStatus = { enabled: boolean; signupRequiresInvite: boolean; betaEndsAt: string | null }

export const getPublicStatus = () => call<PublicBetaStatus>('beta_public_status')
export const getMyStatus = () => call<BetaStatus>('beta_my_status')

export type InvitePreview = { valid: boolean; reason?: string; inviterName?: string | null; expiresAt?: string; betaEndsAt?: string | null }
export const previewInvite = (code: string) => call<InvitePreview>('beta_invite_preview', { p_code: code })

export type CreateResult = { ok: boolean; reason?: string; invite?: { id: string; code: string; expiresAt: string } }
export const createMyInvite = () => call<CreateResult>('beta_create_invite')
export const listMyInvites = () => call<MyInvite[]>('beta_list_my_invites')
export const markInviteShared = (id: string) => call<boolean>('beta_mark_shared', { p_invite: id })
export const cancelInvite = (id: string) => call<boolean>('beta_cancel_invite', { p_invite: id })

export type RedeemResult = { ok: boolean; reason?: string; already?: boolean; inReview?: boolean }
export const redeemInvite = (code: string) => call<RedeemResult>('beta_redeem_invite', { p_code: code, p_device: deviceId() })

export const reportAbuse = (code: string, reason: 'SPAM' | 'UNWANTED' | 'FAKE' | 'OTHER') =>
  call<boolean>('beta_report_abuse', { p_code: code, p_reason: reason })

// ── Administración (la base rechaza a quien no es ADMIN) ──

export type AdminMember = {
  userId: string; email: string; status: 'ACTIVE' | 'SUSPENDED'; flag: string | null; activated: boolean
  reason: string | null; invitedBy: string | null; createdAt: string; invitesUsed: number; quota: number
}
export type AdminOverview = {
  settings: { enabled: boolean; signup_requires_invite: boolean; initial_quota: number; max_quota: number; invite_ttl_days: number; beta_ends_at: string | null }
  members: number; activated: number; suspended: number
  invites: Partial<Record<string, number>>
  events: Partial<Record<string, number>>
  members_list: AdminMember[]
}
export const adminOverview = () => call<AdminOverview>('beta_admin_overview')
export type UsageFeature = { users: number; rows: number }
export type AdminUsage = {
  days: number; scope: 'all' | 'beta'; base: number
  features: ({ key: string } & UsageFeature)[]
  funnel: { base: number; analyzed: number; operation: number; document: number; action: number; any: number }
  zones: { zone: string; members: number; active: number; features: Record<string, UsageFeature> }[]
  cities: { city: string; province: string; members: number; active: number; operations: number }[]
  gaps: { no_zone: number; assistant_tracked: boolean }
}
export const adminUsage = (days: number, scope: 'all' | 'beta') => call<AdminUsage>('beta_admin_usage', { p_days: days, p_scope: scope })
export const adminSetSettings = (s: { enabled: boolean; requiresInvite: boolean; initial: number; max: number; ttlDays: number; endsAt: string | null }) =>
  call<PublicBetaStatus>('beta_admin_set_settings', {
    p_enabled: s.enabled, p_requires_invite: s.requiresInvite, p_initial: s.initial, p_max: s.max, p_ttl_days: s.ttlDays, p_ends_at: s.endsAt,
  })
export const adminAddFounder = (email: string) => call<{ ok: boolean; reason?: string }>('beta_admin_add_founder', { p_email: email })
export const adminSuspendMember = (userId: string, reason: string) => call<boolean>('beta_admin_suspend_member', { p_user: userId, p_reason: reason })
export const adminRestoreMember = (userId: string) => call<boolean>('beta_admin_restore_member', { p_user: userId })

// ── VARA Visit: postulación ──

export type PartnerApplicationStatus = 'APPLICANT' | 'IN_REVIEW' | 'APPROVED' | 'REJECTED' | 'SUSPENDED'
export type MyApplication = { status: PartnerApplicationStatus; zone: string; createdAt: string; reviewedAt: string | null; nominated: boolean } | null
export const myPartnerApplication = () => call<MyApplication>('visit_partner_my_application')
export const applyAsPartner = (a: { zone: string; experience: string; consent: boolean; nomination?: string }) =>
  call<{ ok: boolean; reason?: string }>('visit_partner_apply', {
    p_zone: a.zone, p_experience: a.experience, p_consent: a.consent, p_nomination: a.nomination?.trim() || null,
  })
export type AdminApplication = { id: string; status: PartnerApplicationStatus; zone: string; experience: string; email: string; nominatedBy: string | null; createdAt: string; note: string | null }
export const adminPartnerApplications = () => call<AdminApplication[]>('visit_partner_admin_list')
export const adminReviewApplication = (id: string, status: Exclude<PartnerApplicationStatus, 'APPLICANT'>, note: string) =>
  call<boolean>('visit_partner_admin_review', { p_id: id, p_status: status, p_note: note || null })
