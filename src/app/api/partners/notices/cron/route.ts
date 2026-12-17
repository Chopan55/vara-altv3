export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 60

import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { cronAuthorized } from '@/lib/cron/auth'
import { resolveBaseUrl } from '@/lib/config/env'
import { emailConfig, sendEmail } from '@/lib/alerts/sendEmail'
import { buildNoticeEmail } from '@/lib/varaVisit/noticeEmail'
import { log } from '@/lib/observability/logger'

/**
 * Manda por email los avisos del alta de los Visit Partners que todavía no salieron
 * (tabla partner_onboarding_notices, migración 20261215000000).
 *
 * APAGADO salvo `PARTNER_NOTICES_EMAIL_ENABLED=1`. Además necesita `CRON_SECRET`, la clave secreta
 * de Supabase y Resend (`RESEND_API_KEY`, `ALERTS_FROM_EMAIL`). Solo a emails confirmados.
 * Un aviso se marca como enviado aunque el usuario no tenga email confirmado, para no reintentarlo siempre.
 */

const MAX_NOTICES = 200

export async function GET(req: Request) {
  if (process.env.PARTNER_NOTICES_EMAIL_ENABLED !== '1') return NextResponse.json({ status: 'disabled' })
  if (!cronAuthorized(req)) return NextResponse.json({ error: 'No autorizado.' }, { status: 401 })

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY
  const mail = emailConfig()
  const appUrl = resolveBaseUrl()
  const missing = [
    !url && 'NEXT_PUBLIC_SUPABASE_URL',
    !secret && 'SUPABASE_SECRET_KEY',
    !mail && 'RESEND_API_KEY / ALERTS_FROM_EMAIL',
    !appUrl && 'APP_BASE_URL',
  ].filter(Boolean)
  if (missing.length > 0 || !url || !secret || !mail || !appUrl) {
    return NextResponse.json({ error: 'Falta configuración.', missing }, { status: 503 })
  }

  const db = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } })
  const counts = { notices: 0, sent: 0, skipped: 0, failed: 0 }

  const pending = await db.from('partner_onboarding_notices')
    .select('id, user_id, title, body')
    .is('emailed_at', null)
    .order('created_at', { ascending: true })
    .limit(MAX_NOTICES)
  if (pending.error) {
    log.error('partners.notices.read_failed', { code: pending.error.code ?? 'unknown' })
    return NextResponse.json({ error: 'No se pudieron leer los avisos.' }, { status: 500 })
  }

  for (const n of (pending.data ?? []) as { id: string; user_id: string; title: string; body: string }[]) {
    counts.notices++
    try {
      const user = await db.auth.admin.getUserById(n.user_id)
      const email = user.data.user?.email
      if (email && user.data.user?.email_confirmed_at) {
        const e = buildNoticeEmail(n, appUrl)
        const ok = await sendEmail(mail, { to: email, subject: e.subject, html: e.html, text: e.text })
        if (!ok) { counts.failed++; continue }
        counts.sent++
      } else {
        counts.skipped++
      }
      await db.from('partner_onboarding_notices').update({ emailed_at: new Date().toISOString() }).eq('id', n.id)
    } catch {
      counts.failed++
    }
  }

  log.info('partners.notices.done', counts)
  return NextResponse.json(counts)
}
