/**
 * Tope diario de lecturas pagas de Bright Data para toda la app, guardado en la base. SOLO servidor.
 *
 * El cupo en memoria de `brightdata.ts` es por instancia: se reinicia solo y no frena a nadie que caiga en otra.
 * Si la base no está configurada o la migración todavía no se aplicó, no bloquea y queda el cupo en memoria.
 */
import { createClient } from '@supabase/supabase-js'

export type QuotaRpc = (cap: number) => Promise<{ data: unknown; error: unknown }>

function defaultRpc(): QuotaRpc | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const secret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !secret) return null
  const db = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } })
  return async cap => await db.rpc('brightdata_read_claim', { p_daily_cap: cap })
}

export async function claimDailyRead(rpc: QuotaRpc | null = defaultRpc()): Promise<boolean> {
  if (!rpc) return true
  const cap = Math.max(1, Math.floor(Number(process.env.VARA_BRIGHTDATA_GLOBAL_DAILY_LIMIT ?? 100)) || 100)
  try {
    const { data, error } = await rpc(cap)
    return error ? true : data !== false
  } catch { return true }
}
