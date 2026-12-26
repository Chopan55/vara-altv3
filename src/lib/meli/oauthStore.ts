import { createClient } from '@supabase/supabase-js'

const TABLE = 'meli_oauth_tokens'

function db() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}

export async function readMeliRefreshToken(): Promise<string | null> {
  try {
    const client = db()
    if (!client) return null
    const { data } = await client.from(TABLE).select('refresh_token').eq('id', 1).maybeSingle()
    return typeof data?.refresh_token === 'string' && data.refresh_token.trim() ? data.refresh_token : null
  } catch { return null }
}

export async function saveMeliOAuth(input: { accessToken: string; refreshToken: string; expiresAt: string }): Promise<void> {
  const client = db()
  if (!client) throw new Error('Supabase no está configurado para guardar MercadoLibre.')
  const { error } = await client.from(TABLE).upsert({
    id: 1,
    access_token: input.accessToken,
    refresh_token: input.refreshToken,
    expires_at: input.expiresAt,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'id' })
  if (error) throw new Error('No se pudo guardar la autorización de MercadoLibre.')
}
