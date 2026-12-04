/**
 * Avisos que la persona suma para comparar, en su cuenta (tabla `user_comparables`).
 *
 * Todo es tolerante: si la tabla todavía no existe en la base (el SQL se corre a mano) o no hay
 * sesión o hay un corte, devuelve null/false y la app sigue con lo que hay en el navegador.
 */

import { tryCreateClient } from './client'
import type { ListingFacts } from '@/lib/analysis/types'

/** Id de la persona con sesión (null si no hay): la sincronización lo compara antes de escribir en el navegador. */
export async function currentUserId(): Promise<string | null> {
  const supabase = tryCreateClient()
  if (!supabase) return null
  const { data } = await supabase.auth.getSession()
  return data.session?.user.id ?? null
}

/** Se guarda lo necesario para comparar: el texto libre del aviso (puede traer nombres o teléfonos) no viaja a la cuenta. */
function minimal(l: ListingFacts): ListingFacts {
  const { description: _description, ...rest } = l
  void _description
  return rest as ListingFacts
}

/** null = no se pudo leer (sin tabla, sin sesión, corte): no es lo mismo que «no hay ninguno». */
export async function fetchRemoteComparables(): Promise<ListingFacts[] | null> {
  const supabase = tryCreateClient()
  if (!supabase) return null
  const { data, error } = await supabase
    .from('user_comparables')
    .select('listing_id, listing')
    .order('created_at', { ascending: false })
    .limit(30)
  if (error || !data) return null
  return data.map(r => r.listing as ListingFacts).filter(l => l && typeof l.id === 'string')
}

export async function upsertRemoteComparables(list: ListingFacts[]): Promise<boolean> {
  if (list.length === 0) return true
  const supabase = tryCreateClient()
  if (!supabase) return false
  const { error } = await supabase
    .from('user_comparables')
    .upsert(list.map(l => ({ listing_id: l.id, listing: minimal(l) })), { onConflict: 'user_id,listing_id' })
  return !error
}

export async function deleteRemoteComparable(listingId: string): Promise<boolean> {
  const supabase = tryCreateClient()
  if (!supabase) return false
  const { error } = await supabase.from('user_comparables').delete().eq('listing_id', listingId)
  return !error
}
