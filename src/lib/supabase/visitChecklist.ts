import { tryCreateClient } from './client'
import { isUuid } from '@/lib/operationIds'
import { normalizeReview, type VisitReview } from '@/lib/visitReview'

/**
 * Checklist de visita guardado en la operación (`operations.stages_state.visitChecklist`).
 *
 * Usa una columna que ya existe y ya tiene RLS de dueño: no hace falta migración.
 * Sin sesión, o con una operación local de invitado, queda solo en el navegador.
 */

export interface SavedVisitChecklist {
  checked: string[]
  notes: Record<string, string>
  updatedAt: string
  /** Valoración propia (0–100) y comentarios por sección y general. Opcional: lo guardado antes no lo trae. */
  review?: VisitReview
}

const KEY = 'visitChecklist'

export function isSaved(v: unknown): v is SavedVisitChecklist {
  if (!v || typeof v !== 'object') return false
  const o = v as Record<string, unknown>
  return Array.isArray(o.checked) && typeof o.notes === 'object' && o.notes !== null && typeof o.updatedAt === 'string'
}

/** Gana la versión más reciente; sin fecha local, gana la de la cuenta (otro dispositivo). */
export function pickNewer(
  local: SavedVisitChecklist | null, remote: SavedVisitChecklist | null,
): SavedVisitChecklist | null {
  if (!remote) return local
  if (!local) return remote
  return remote.updatedAt > local.updatedAt ? remote : local
}

export async function fetchVisitChecklist(operationId: string): Promise<SavedVisitChecklist | null> {
  if (!isUuid(operationId)) return null
  const supabase = tryCreateClient()
  if (!supabase) return null
  const { data } = await supabase.from('operations').select('stages_state').eq('id', operationId).maybeSingle()
  const v = (data?.stages_state as Record<string, unknown> | undefined)?.[KEY]
  return isSaved(v) ? { ...v, review: normalizeReview(v.review) } : null
}

export async function saveVisitChecklist(operationId: string, value: SavedVisitChecklist): Promise<boolean> {
  if (!isUuid(operationId)) return false
  const supabase = tryCreateClient()
  if (!supabase) return false
  const { data, error } = await supabase.from('operations').select('stages_state').eq('id', operationId).maybeSingle()
  if (error || !data) return false
  const next = { ...(data.stages_state ?? {}), [KEY]: value }
  const { error: upErr } = await supabase.from('operations').update({ stages_state: next }).eq('id', operationId)
  return !upErr
}

// ───────────────────────── Por casa ─────────────────────────

/**
 * Checklist de visita guardado en la propiedad (`properties.visit_checklist`).
 *
 * Uno por casa: si mirás tres casas, cada una tiene sus tildes, comentarios y
 * valoración. Necesita la migración 20261212000000_property_visit_checklist.sql;
 * mientras no esté corrida, leer devuelve null y guardar devuelve false, y el
 * checklist sigue funcionando en el navegador.
 */

export async function fetchPropertyVisitChecklist(propertyId: string): Promise<SavedVisitChecklist | null> {
  if (!isUuid(propertyId)) return null
  const supabase = tryCreateClient()
  if (!supabase) return null
  const { data, error } = await supabase.from('properties').select('visit_checklist').eq('id', propertyId).maybeSingle()
  if (error || !data) return null
  const v = (data as { visit_checklist?: unknown }).visit_checklist
  return isSaved(v) ? { ...v, review: normalizeReview(v.review) } : null
}

export async function savePropertyVisitChecklist(propertyId: string, value: SavedVisitChecklist): Promise<boolean> {
  if (!isUuid(propertyId)) return false
  const supabase = tryCreateClient()
  if (!supabase) return false
  const { error } = await supabase.from('properties').update({ visit_checklist: value as unknown as Record<string, unknown> }).eq('id', propertyId)
  return !error
}

/** Todas las visitas guardadas de la persona, por id de propiedad (para Comparar). */
export async function fetchAllPropertyVisitChecklists(): Promise<Record<string, SavedVisitChecklist>> {
  const supabase = tryCreateClient()
  if (!supabase) return {}
  const { data, error } = await supabase.from('properties').select('id, visit_checklist').not('visit_checklist', 'is', null)
  if (error || !data) return {}
  const out: Record<string, SavedVisitChecklist> = {}
  for (const row of data as { id: string; visit_checklist?: unknown }[]) {
    const v = row.visit_checklist
    if (isSaved(v)) out[row.id] = { ...v, review: normalizeReview(v.review) }
  }
  return out
}
