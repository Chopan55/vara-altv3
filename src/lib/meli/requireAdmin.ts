import { createClient, isSupabaseConfigured } from '@/lib/supabase/server'

export async function meliAdminAllowed(): Promise<boolean> {
  if (!isSupabaseConfigured) return false
  try {
    const supabase = await createClient()
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) return false
    const { data: profile } = await supabase.from('profiles').select('role, suspended_at, deleted_at').eq('id', auth.user.id).maybeSingle()
    const p = profile as { role?: string; suspended_at?: string | null; deleted_at?: string | null } | null
    return p?.role === 'ADMIN' && !p.suspended_at && !p.deleted_at
  } catch { return false }
}
