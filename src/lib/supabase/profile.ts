import { tryCreateClient } from './client'
import { sanitizeProfile, type ProfileForm } from '@/lib/profileEdit'
import { forgetSessionUser, getSessionUser } from '@/lib/supabase/sessionUser'

export type MyProfile =
  | { status: 'ok'; email: string; role: 'CLIENT' | 'PARTNER' | 'ADMIN'; form: ProfileForm }
  | { status: 'signed_out' }
  | { status: 'unavailable' }

/** Mi perfil: la fila es mía (RLS: solo veo y cambio la propia). */
export async function loadMyProfile(): Promise<MyProfile> {
  try { return await loadMyProfileUnsafe() } catch { return { status: 'unavailable' } }
}

async function loadMyProfileUnsafe(): Promise<MyProfile> {
  const supabase = tryCreateClient()
  if (!supabase) return { status: 'unavailable' }
  const { data: u } = await getSessionUser(supabase)
  if (!u.user) return { status: 'signed_out' }
  const { data, error } = await supabase.from('profiles').select('full_name, phone, role').eq('id', u.user.id).maybeSingle()
  if (error) return { status: 'unavailable' }
  const metaName = typeof u.user.user_metadata?.full_name === 'string' ? u.user.user_metadata.full_name : ''
  const role = data?.role === 'ADMIN' || data?.role === 'PARTNER' ? data.role : 'CLIENT'
  return {
    status: 'ok',
    email: u.user.email ?? '',
    role,
    form: sanitizeProfile({ fullName: data?.full_name || metaName, phone: data?.phone ?? '' }),
  }
}

/** Solo escribe nombre y teléfono; el rol lo protege la base. */
export async function saveMyProfile(raw: ProfileForm): Promise<boolean> {
  try { return await saveMyProfileUnsafe(raw) } catch { return false }
}

async function saveMyProfileUnsafe(raw: ProfileForm): Promise<boolean> {
  const supabase = tryCreateClient()
  if (!supabase) return false
  const { data: u } = await getSessionUser(supabase)
  if (!u.user) return false
  const f = sanitizeProfile(raw)
  const { data, error } = await supabase
    .from('profiles')
    .update({ full_name: f.fullName || null, phone: f.phone || null })
    .eq('id', u.user.id)
    .select('id')
  if (error || (data ?? []).length === 0) return false
  forgetSessionUser(supabase) // el nombre cambió: la próxima consulta lo trae de nuevo
  try { localStorage.setItem('vara_user_name', f.fullName); window.dispatchEvent(new Event('vara-user-name-changed')) } catch {}
  return true
}

/** Manda el mail para cambiar la clave (el mismo circuito que «Me olvidé la contraseña»). */
export async function sendPasswordChangeEmail(email: string): Promise<boolean> {
  try { return await sendPasswordChangeEmailUnsafe(email) } catch { return false }
}

async function sendPasswordChangeEmailUnsafe(email: string): Promise<boolean> {
  const supabase = tryCreateClient()
  if (!supabase || !email) return false
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/auth/callback?next=/auth/nueva-clave` })
  return !error
}
