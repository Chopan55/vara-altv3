export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

import { NextResponse } from 'next/server'
import { createClient as createAdmin } from '@supabase/supabase-js'
import { createClient, getCurrentUser } from '@/lib/supabase/server'
import { allowRequest } from '@/lib/api/rateLimit'
import { deletionBlockedReason, emailMatches, purgeUserFiles } from '@/lib/account/deleteAccount'
import { log } from '@/lib/observability/logger'

/**
 * Eliminar mi cuenta y mis datos. Solo la propia cuenta, nunca otra.
 *
 * Para que nadie la borre con una sesión abierta ajena exige: sesión válida, el email escrito a mano y
 * la contraseña actual (se verifica contra Auth con un cliente aparte que no guarda sesión).
 * Necesita la clave secreta de Supabase SOLO en el servidor (`SUPABASE_SECRET_KEY`); sin ella responde 503 y no borra nada.
 * Orden: primero la base (una sola operación; las tablas caen en cascada), después los archivos.
 */

const fail = (error: string, status: number, extra: Record<string, unknown> = {}) =>
  NextResponse.json({ ok: false, error, ...extra }, { status })

export async function POST(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !anon || !secret) {
    return fail('La eliminación automática todavía no está disponible. Escribinos desde el formulario de contacto y la hacemos con vos.', 503)
  }

  const user = await getCurrentUser()
  if (!user?.email) return fail('Entrá a tu cuenta para eliminarla.', 401)

  if (!allowRequest(`delete-account:${user.id}`, 3, 60 * 60 * 1000)) {
    return fail('Hiciste varios intentos seguidos. Esperá un rato y probá de nuevo.', 429)
  }

  let body: { email?: unknown; password?: unknown; confirmed?: unknown }
  try { body = await req.json() } catch { return fail('Pedido inválido.', 400) }
  if (body.confirmed !== true || !emailMatches(body.email, user.email) || typeof body.password !== 'string' || body.password.length === 0 || body.password.length > 200) {
    return fail('Escribí tu email y tu contraseña actual para confirmar.', 400)
  }

  const supabase = await createClient()
  const { data: profile, error: profileError } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  // Sin perfil legible o sin rol CLIENT explícito no se borra sola: pasa por una persona.
  const blocked = profileError ? deletionBlockedReason(null) : deletionBlockedReason(profile?.role)
  if (blocked) return fail(blocked, 403)

  // Contraseña actual: cliente aparte, sin guardar sesión ni tocar las cookies del usuario.
  const verifier = createAdmin(url, anon, { auth: { persistSession: false, autoRefreshToken: false } })
  const check = await verifier.auth.signInWithPassword({ email: user.email, password: body.password })
  if (check.error || check.data.user?.id !== user.id) return fail('La contraseña no es correcta.', 403)
  await verifier.auth.signOut().catch(() => undefined)

  const admin = createAdmin(url, secret, { auth: { persistSession: false, autoRefreshToken: false } })
  const del = await admin.auth.admin.deleteUser(user.id)
  if (del.error) {
    log.error('account.delete_failed', del.error.message, { httpStatus: del.error.status ?? 0 })
    return fail('No pudimos eliminar la cuenta. No se borró nada; escribinos y lo resolvemos con vos.', 500)
  }

  let files: { removed: number; failedBuckets: string[] } = { removed: 0, failedBuckets: [] }
  try { files = await purgeUserFiles(admin.storage as never, user.id) } catch { files = { removed: 0, failedBuckets: ['unknown'] } }
  log.info('account.deleted', { count: files.removed })
  // Sin reintento automático: si algún bucket falló, quedan archivos huérfanos que se limpian a mano (ver docs/BETA_FUNDADORES.md).
  if (files.failedBuckets.length > 0) log.error('account.storage_cleanup_pending', `buckets: ${files.failedBuckets.join(',')}`, { count: files.failedBuckets.length })

  return NextResponse.json({ ok: true, storageCleanup: files.failedBuckets.length === 0 ? 'done' : 'pending' })
}
