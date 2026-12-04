import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  CREATE_MESSAGES, INVITE_CODE_RE, PREVIEW_MESSAGES, REDEEM_MESSAGES, STATUS_LABEL, betaEndText, daysLeft, inviteLink,
  lockedInvites, remainingInvites, shouldShowBetaGate, summarizeInvites, whatsappMessage, whatsappUrl, type MyInvite,
} from '@/lib/beta/rules'
import { isBetaGateAllowed } from '@/components/beta/BetaGateScreen'

const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf8')
const code = 'a'.repeat(32)

describe('mensaje y link de invitación', () => {
  it('el link apunta a /beta/<código> (no a /invitacion, que es de operaciones)', () => {
    expect(inviteLink(code, 'https://vara-ar.vercel.app/')).toBe(`https://vara-ar.vercel.app/beta/${code}`)
  })
  it('el mensaje de WhatsApp es el acordado y el link va codificado; no manda nada solo', () => {
    const link = inviteLink(code, 'https://x.test')
    expect(whatsappMessage(link)).toBe(`Te invito a probar VARA, una plataforma para entender mejor una compra o venta de propiedad, sin comisión inmobiliaria. Podés entrar desde este enlace: ${link}`)
    expect(whatsappUrl(link)).toMatch(/^https:\/\/wa\.me\/\?text=/)
    expect(decodeURIComponent(whatsappUrl(link).split('text=')[1])).toBe(whatsappMessage(link))
  })
  it('el código es de 32 hex', () => {
    expect(INVITE_CODE_RE.test(code)).toBe(true)
    expect(INVITE_CODE_RE.test('ABC')).toBe(false)
    expect(INVITE_CODE_RE.test(code + 'a')).toBe(false)
  })
})

describe('cupos', () => {
  it('quedan = cupo habilitado - usadas, nunca negativo', () => {
    expect(remainingInvites({ quota: 3, used: 1 })).toBe(2)
    expect(remainingInvites({ quota: 3, used: 5 })).toBe(0)
    expect(remainingInvites({})).toBe(0)
  })
  it('bloqueadas hasta activarse: 7 de 10; ninguna si ya se activó', () => {
    expect(lockedInvites({ quota: 3, maxQuota: 10, activated: false })).toBe(7)
    expect(lockedInvites({ quota: 10, maxQuota: 10, activated: true })).toBe(0)
  })
  it('cuenta invitaciones por estado', () => {
    const mk = (status: MyInvite['status']): MyInvite => ({ id: status, code, status, createdAt: '', sharedAt: null, expiresAt: '', acceptedAt: null })
    const c = summarizeInvites([mk('sent'), mk('sent'), mk('accepted'), mk('expired')])
    expect(c).toMatchObject({ sent: 2, accepted: 1, expired: 1, available: 0 })
  })
  it('días que faltan para vencer', () => {
    const now = Date.parse('2026-12-01T00:00:00Z')
    expect(daysLeft('2026-12-04T00:00:00Z', now)).toBe(3)
    expect(daysLeft('2026-11-01T00:00:00Z', now)).toBe(0)
  })
})

describe('textos', () => {
  it('hay mensaje para cada situación pedida', () => {
    for (const k of ['EXPIRED', 'USED', 'INVALID']) expect(PREVIEW_MESSAGES[k].title.length).toBeGreaterThan(5)
    for (const k of ['EXPIRED', 'USED', 'ALREADY_MEMBER', 'DUPLICATE_ACCOUNT', 'RATE_LIMITED']) expect(REDEEM_MESSAGES[k]).toBeTruthy()
    expect(CREATE_MESSAGES.NO_QUOTA).toBeTruthy()
    expect(STATUS_LABEL.expired).toBe('Vencida')
  })
  it('los mensajes de error no revelan si un email o teléfono está registrado', () => {
    const all = [...Object.values(REDEEM_MESSAGES), ...Object.values(CREATE_MESSAGES), ...Object.values(PREVIEW_MESSAGES).flatMap(m => [m.title, m.body])].join(' ')
    expect(all).not.toMatch(/ya existe|está registrad|ya tiene una cuenta con ese/i)
  })
  it('no promete cobrar ni garantías: la beta es gratis y se avisa antes', () => {
    expect(betaEndText(null)).toMatch(/gratis/)
    expect(betaEndText('2027-03-31T23:59:59Z')).toContain('31/03/2027')
    expect(betaEndText(null)).toMatch(/no se cobra nada sin que lo aceptes/)
  })
})

describe('pantalla de beta privada', () => {
  it('solo aparece con beta activa, invitación obligatoria, cuenta nueva y sin ser miembro', () => {
    expect(shouldShowBetaGate(null)).toBe(false)
    expect(shouldShowBetaGate({ signedIn: false })).toBe(false)
    expect(shouldShowBetaGate({ signedIn: true, enabled: false, gated: true, member: false })).toBe(false)
    expect(shouldShowBetaGate({ signedIn: true, enabled: true, gated: false, member: false })).toBe(false)
    expect(shouldShowBetaGate({ signedIn: true, enabled: true, gated: true, member: true })).toBe(false)
    expect(shouldShowBetaGate({ signedIn: true, enabled: true, gated: true, member: false })).toBe(true)
  })
  it('deja pasar el canje de invitación, el login, las invitaciones de operación y la postulación de Visit', () => {
    for (const p of ['/beta/canjear', `/beta/${code}`, '/login', '/invitacion/abc', '/vara-visit/postular', '/analizar']) expect(isBetaGateAllowed(p), p).toBe(true)
    for (const p of ['/dashboard', '/operacion/1', '/asistente']) expect(isBetaGateAllowed(p), p).toBe(false)
  })
})

describe('contratos del código', () => {
  it('el login ya no muestra «ese mail ya tiene cuenta» ni loguea el usuario', () => {
    const src = read('src/components/auth/AuthScreen.tsx')
    expect(src).not.toMatch(/identities/)
    expect(src).not.toMatch(/console\.(info|log)\(/)
    expect(src).not.toContain('Ese mail ya tiene una cuenta')
  })
  it('las pantallas de la beta no indexan ni mandan referrer, y el cliente no guarda el código en la URL de login', () => {
    const layout = read('src/app/beta/layout.tsx')
    expect(layout).toContain("referrer: 'no-referrer'")
    expect(layout).toContain('index: false')
    expect(read('src/app/beta/[code]/page.tsx')).toContain("accountUrl('/beta/canjear'")
  })
  it('la migración no toca tablas existentes salvo triggers y no guarda mails en eventos', () => {
    const sql = read('supabase/migrations/20261203000000_beta_fundadores.sql')
    expect(sql).not.toMatch(/alter table (profiles|operations|properties|visit_partners)\b/i)
    expect(sql).not.toMatch(/drop table|truncate/i)
    expect(sql).toMatch(/enabled\s+boolean not null default false/)
  })
})
