/** Tablas `market_live_*` en Supabase. SOLO servidor (clave secreta; la tabla no tiene acceso público). */

import { createClient } from '@supabase/supabase-js'
import type { LiveClaim, LiveDb, LiveRow } from './live'

const CLAIMS: readonly LiveClaim[] = ['start', 'cached', 'wait', 'zone_fresh', 'capped']

/** Un error de la base nunca lleva el mensaje del proveedor (puede reflejar la consulta). */
function fail(op: string, error: { code?: string } | null): never {
  throw new Error(`market live db: ${op} falló${error?.code ? ` (${error.code})` : ''}`)
}

export function createSupabaseLiveDb(url: string, secretKey: string): LiveDb {
  const db = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } })
  return {
    async claim(linkKey, zoneSlug, dailyCap, cooldownHours) {
      const { data, error } = await db.rpc('market_live_claim', {
        p_link_key: linkKey, p_zone_slug: zoneSlug, p_daily_cap: dailyCap, p_zone_cooldown_hours: cooldownHours,
      })
      if (error) fail('reservar', error)
      // Si la función devolviera algo inesperado, se trata como tope: nunca se gasta de más.
      return CLAIMS.includes(data as LiveClaim) ? (data as LiveClaim) : 'capped'
    },
    async get(linkKey) {
      const { data, error } = await db.from('market_live_requests').select('status,snapshot_id,zone_slug').eq('link_key', linkKey).maybeSingle()
      if (error) fail('leer', error)
      if (!data) return null
      const r = data as { status: LiveRow['status']; snapshot_id: string | null; zone_slug: string }
      return { status: r.status, snapshotId: r.snapshot_id, zoneSlug: r.zone_slug }
    },
    async setSnapshot(linkKey, snapshotId) {
      const { error } = await db.from('market_live_requests').update({ snapshot_id: snapshotId }).eq('link_key', linkKey)
      if (error) fail('guardar', error)
    },
    async finish(linkKey, status) {
      const { error } = await db.from('market_live_requests')
        .update({ status, ingested_at: status === 'ingested' ? new Date().toISOString() : null }).eq('link_key', linkKey)
      if (error) fail('cerrar', error)
    },
  }
}
