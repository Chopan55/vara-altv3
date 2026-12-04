import { NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'
import { log } from '@/lib/observability/logger'
import { createRateLimiter } from '@/lib/analysis/aiAccess'

/**
 * Alta de una cuenta por invitación: Supabase le manda un mail a la persona y
 * ella elige su propia contraseña. El equipo nunca ve ni define una contraseña.
 *
 * Necesita SUPABASE_SERVICE_ROLE_KEY, que solo existe en las variables de
 * Vercel. Sin ella, responde NOT_READY y la pantalla lo explica. Antes de usar
 * la clave se comprueba que quien llama sea ADMIN (no se confía en el cliente).
 */

// Topes por instancia del servidor (frenan abusos y errores de uso, no son contabilidad exacta).
const perActor = createRateLimiter(30, 60 * 60 * 1000)
const perTarget = createRateLimiter(3, 60 * 60 * 1000)

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/

export async function POST(req: Request) {
  if (!isSupabaseConfigured) return NextResponse.json({ error: 'NOT_READY', message: 'Supabase no está configurado.' }, { status: 503 })

  const supabase = await createClient()
  const { data: auth } = await supabase.auth.getUser()
  if (!auth.user) return NextResponse.json({ error: 'NO_SESSION' }, { status: 401 })
  // Admin ACTIVO: un admin suspendido o dado de baja con la sesión todavía viva no puede invitar.
  const { data: profile } = await supabase.from('profiles').select('role, suspended_at, deleted_at').eq('id', auth.user.id).maybeSingle()
  const p = profile as { role?: string; suspended_at?: string | null; deleted_at?: string | null } | null
  if (p?.role !== 'ADMIN' || p.suspended_at || p.deleted_at) return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 })
  if (!perActor.allow(auth.user.id)) {
    return NextResponse.json({ error: 'INVALID', message: 'Hiciste muchas invitaciones seguidas. Probá de nuevo en un rato.' }, { status: 429 })
  }

  let body: { email?: unknown; full_name?: unknown }
  try {
    const raw = await req.text()
    if (raw.length > 2000) return NextResponse.json({ error: 'INVALID', message: 'Pedido demasiado grande.' }, { status: 413 })
    body = JSON.parse(raw)
  } catch {
    return NextResponse.json({ error: 'INVALID', message: 'Pedido ilegible.' }, { status: 400 })
  }
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const fullName = typeof body.full_name === 'string' ? body.full_name.trim().slice(0, 120) : ''
  if (!EMAIL.test(email)) return NextResponse.json({ error: 'INVALID', message: 'El mail no es válido.' }, { status: 400 })

  if (!perTarget.allow(email)) {
    return NextResponse.json({ error: 'INVALID', message: 'Ya se invitó a ese mail hace poco.' }, { status: 429 })
  }

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!serviceKey) {
    return NextResponse.json({
      error: 'NOT_READY',
      message: 'Falta cargar SUPABASE_SERVICE_ROLE_KEY en Vercel para poder invitar cuentas.',
    }, { status: 503 })
  }

  const admin = createAdminClient(process.env.NEXT_PUBLIC_SUPABASE_URL as string, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const origin = new URL(req.url).origin
  const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
    data: { full_name: fullName }, redirectTo: `${origin}/login`,
  })
  if (error) {
    // Solo un código fijo en el log: el texto de Supabase podría traer el mail.
    log.warn('admin.invite_failed', 'supabase_invite_error', { status: error.status ?? null })
    const dup = /already|registered|exists/i.test(error.message)
    return NextResponse.json(
      { error: dup ? 'INVALID' : 'FAILED', message: dup ? 'Ya existe una cuenta con ese mail.' : 'No se pudo enviar la invitación.' },
      { status: dup ? 409 : 502 },
    )
  }
  if (data.user) {
    // Auditoría sin mail ni nombre: solo quién invitó y a qué cuenta.
    const { error: auditError } = await admin.from('audit_events').insert({
      actor_user_id: auth.user.id, actor_role: 'ADMIN', action: 'account_invited',
      entity_type: 'account', entity_id: data.user.id, metadata: {},
    })
    // La invitación ya salió: no se la desdice, pero la falta de auditoría no pasa en silencio.
    if (auditError) log.error('admin.invite_audit_failed', 'no se pudo anotar la invitación', { account: data.user.id })
  }
  return NextResponse.json({ ok: true })
}
