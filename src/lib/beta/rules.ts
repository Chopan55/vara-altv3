/**
 * Reglas y textos de VARA Beta Fundadores (lógica pura, sin React ni red).
 * Los cupos, estados y límites reales los decide la base (migración 20261203000000_beta_fundadores);
 * acá solo viven los textos, el armado del mensaje de WhatsApp y pequeños cálculos para la pantalla.
 */

export const BETA_NAME = 'VARA Beta Fundadores'
export const BETA_CODE_KEY = 'vara_beta_code'
export const INVITE_CODE_RE = /^[0-9a-f]{32}$/

export type InviteStatus = 'available' | 'sent' | 'accepted' | 'expired' | 'cancelled' | 'suspended'

export type MyInvite = {
  id: string
  code: string
  status: InviteStatus
  createdAt: string
  sharedAt: string | null
  expiresAt: string
  acceptedAt: string | null
}

export type BetaStatus = {
  signedIn: boolean
  enabled?: boolean
  member?: boolean
  gated?: boolean
  status?: 'ACTIVE' | 'SUSPENDED' | null
  activated?: boolean
  quota?: number
  used?: number
  inReview?: boolean
  betaEndsAt?: string | null
  maxQuota?: number
  inviteTtlDays?: number
  founderBenefit?: string | null
}

export function inviteLink(code: string, origin: string): string {
  return `${origin.replace(/\/$/, '')}/beta/${code}`
}

/** Mensaje de invitación: claro, sin presión. Nada se manda solo: el usuario toca «enviar» en WhatsApp. */
export function whatsappMessage(link: string): string {
  return `Te invito a probar VARA, una plataforma para entender mejor una compra o venta de propiedad, sin comisión inmobiliaria. Podés entrar desde este enlace: ${link}`
}

export function whatsappUrl(link: string): string {
  return `https://wa.me/?text=${encodeURIComponent(whatsappMessage(link))}`
}

export const STATUS_LABEL: Record<InviteStatus, string> = {
  available: 'Lista para compartir',
  sent: 'Enviada',
  accepted: 'Aceptada',
  expired: 'Vencida',
  cancelled: 'Cancelada',
  suspended: 'Suspendida',
}

/** Lo que ve quien abre el link (antes de tener cuenta). */
export const PREVIEW_MESSAGES: Record<string, { title: string; body: string }> = {
  EXPIRED: { title: 'Esta invitación venció', body: 'Pedile a quien te invitó que te mande una nueva. Las invitaciones duran unos días.' },
  USED: { title: 'Esta invitación ya fue utilizada', body: 'Cada invitación sirve para una sola persona. Pedile a quien te invitó que te mande otra.' },
  INVALID: { title: 'No pudimos abrir esta invitación', body: 'El enlace no es válido o ya no está disponible. Pedí uno nuevo a quien te invitó.' },
  DISABLED: { title: 'La beta privada todavía no está abierta', body: 'Estamos preparando el acceso. Vas a poder entrar con tu invitación apenas se abra.' },
}

/** Lo que ve quien intenta canjear la invitación con su cuenta. */
export const REDEEM_MESSAGES: Record<string, string> = {
  EXPIRED: 'Esta invitación venció. Pedile a quien te invitó que te mande una nueva.',
  USED: 'Esta invitación ya fue utilizada. Cada una sirve para una sola persona.',
  INVALID: 'No pudimos validar esta invitación. Revisá el código o pedí una nueva.',
  DISABLED: 'La beta privada todavía no está abierta.',
  OWN: 'Esta invitación es tuya: compartila con otra persona.',
  ALREADY_MEMBER: 'Ya tenés acceso a la beta con tu cuenta. No hace falta usar otra invitación.',
  EMAIL_NOT_VERIFIED: 'Primero confirmá tu email (te mandamos un link) y volvé a abrir la invitación.',
  DUPLICATE_ACCOUNT: 'Ya hay un acceso a la beta con este email. Si es tuyo, entrá con esa cuenta.',
  RATE_LIMITED: 'Hiciste muchos intentos seguidos. Esperá un rato y probá de nuevo.',
  NOT_SIGNED_IN: 'Entrá o creá tu cuenta para usar la invitación.',
  NOT_READY: 'La beta todavía no está activada en VARA. Probá de nuevo en unos días.',
  FAILED: 'No pudimos procesar la invitación. Probá de nuevo en un momento.',
}

export const CREATE_MESSAGES: Record<string, string> = {
  NO_QUOTA: 'No te quedan invitaciones por ahora. Cuando uses VARA en serio vas a poder compartir más.',
  RATE_LIMITED: 'Generaste varias invitaciones seguidas. Esperá un rato para crear otra.',
  SUSPENDED: 'Tus invitaciones están pausadas. Escribinos si creés que es un error.',
  NOT_MEMBER: 'Todavía no sos parte de la beta.',
  DISABLED: 'La beta privada todavía no está abierta.',
  NOT_SIGNED_IN: 'Entrá a tu cuenta para invitar.',
  NOT_READY: 'La beta todavía no está activada en VARA.',
  FAILED: 'No pudimos crear la invitación. Probá de nuevo.',
}

export function summarizeInvites(list: MyInvite[]): Record<InviteStatus, number> {
  const out: Record<InviteStatus, number> = { available: 0, sent: 0, accepted: 0, expired: 0, cancelled: 0, suspended: 0 }
  for (const i of list) out[i.status] += 1
  return out
}

/** Cuántas invitaciones puede generar todavía. */
export function remainingInvites(status: Pick<BetaStatus, 'quota' | 'used'>): number {
  return Math.max(0, (status.quota ?? 0) - (status.used ?? 0))
}

/** Cuántas quedan bloqueadas hasta que la persona use VARA de verdad. */
export function lockedInvites(status: Pick<BetaStatus, 'quota' | 'maxQuota' | 'activated'>): number {
  if (status.activated) return 0
  return Math.max(0, (status.maxQuota ?? 0) - (status.quota ?? 0))
}

export function daysLeft(expiresAt: string, now: number = Date.now()): number {
  return Math.max(0, Math.ceil((new Date(expiresAt).getTime() - now) / 86_400_000))
}

export function formatDate(iso: string): string {
  const d = new Date(iso)
  return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`
}

/** Qué pasa cuando termine la beta. Sin fecha fija, no se promete ninguna. */
export function betaEndText(betaEndsAt: string | null | undefined): string {
  const when = betaEndsAt ? `hasta el ${formatDate(betaEndsAt)}` : 'durante el período de prueba'
  return `La beta es gratis ${when}. Antes de que termine te avisamos con tiempo y te mostramos los planes; no se cobra nada sin que lo aceptes.`
}

/** Pantalla de «beta privada» para quien se registró sin invitación cuando el acceso está cerrado. */
export function shouldShowBetaGate(s: BetaStatus | null): boolean {
  return Boolean(s?.signedIn && s.enabled && s.gated && !s.member)
}
