/**
 * Avisos que la persona suma para comparar, en su cuenta (tabla `user_comparables`).
 *
 * Todo es tolerante: si la tabla todavía no existe en la base (el SQL se corre a mano) o no hay
 * sesión o hay un corte, devuelve null/false y la app sigue con lo que hay en el navegador.
 */

import { tryCreateClient } from './client'
import type { ListingFacts } from '@/lib/analysis/types'

/** null = no se pudo leer (sin tabla, sin sesión, corte): no es lo mismo que «no hay ninguno». */
export async function fetchRemoteComparables(): Promise<ListingFacts[] | null> {
  const supabase = tryCreateClient()
  if (!supabase) return null
  const { data, error } = await supabase
    .from('user_comparables')
    .select('listing_id, listing')
    .order('created_at', { ascending: false })
    .limit(60)
  if (error || !data) return null
  return data.map(r => r.listing as ListingFacts).filter(l => l && typeof l.id === 'string')
}

export async function upsertRemoteComparables(list: ListingFacts[]): Promise<boolean> {
  if (list.length === 0) return true
  const supabase = tryCreateClient()
  if (!supabase) return false
  const { error } = await supabase
    .from('user_comparables')
    .upsert(list.map(l => ({ listing_id: l.id, listing: l })), { onConflict: 'user_id,listing_id' })
  return !error
}

export async function deleteRemoteComparable(listingId: string): Promise<boolean> {
  const supabase = tryCreateClient()
  if (!supabase) return false
  const { error } = await supabase.from('user_comparables').delete().eq('listing_id', listingId)
  return !error
}
