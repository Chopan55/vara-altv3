/**
 * Avance del recorrido guiado en la cuenta de la persona (tabla `user_guided_journey`).
 *
 * Todo es tolerante: si la tabla todavía no existe (el SQL se corre a mano), no hay sesión o hay un
 * corte, devuelve `ok: false` / false y la app sigue con lo que hay en el navegador.
 * Lo que vuelve de la base se trata como dato NO confiable: pasa por `parseGuidedState`.
 */

import { tryCreateClient } from './client'
import { parseGuidedState, type GuidedState } from '@/lib/onboarding/guidedJourney'

export type RemoteJourney = { ok: true; state: GuidedState | null } | { ok: false }

/** `ok: true, state: null` = se pudo leer y no hay nada guardado; `ok: false` = no se pudo leer. */
export async function fetchRemoteJourney(): Promise<RemoteJourney> {
  const supabase = tryCreateClient()
  if (!supabase) return { ok: false }
  const { data, error } = await supabase.from('user_guided_journey').select('state').maybeSingle()
  if (error) return { ok: false }
  if (!data) return { ok: true, state: null }
  return { ok: true, state: parseGuidedState(data.state) }
}

export async function saveRemoteJourney(state: GuidedState): Promise<boolean> {
  const supabase = tryCreateClient()
  if (!supabase) return false
  const { error } = await supabase
    .from('user_guided_journey')
    .upsert({ state, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
  return !error
}

/** Borra la fila de ESA cuenta (además de la protección por usuario de la base). */
export async function deleteRemoteJourney(userId: string): Promise<boolean> {
  const supabase = tryCreateClient()
  if (!supabase) return false
  const { error } = await supabase.from('user_guided_journey').delete().eq('user_id', userId)
  return !error
}
