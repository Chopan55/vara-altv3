/**
 * Lo que la persona opina de la casa después de verla.
 *
 * El "Score de visita" mide cuánto del checklist se revisó; no dice si la casa
 * gustó. Esto sí: una valoración propia de 0 a 100, un comentario general y uno
 * por sección. Se guarda junto al checklist (misma operación, mismo JSON en
 * `operations.stages_state.visitChecklist`), así que no hace falta migración.
 *
 * Todo lo de acá es puro y testeable, salvo `readLocalVisitRating`, que solo lee
 * el navegador.
 */

export interface VisitReview {
  /** 0 a 100, puesta a mano. Sin valor = todavía no la valoró. */
  rating?: number
  /** Comentario general de la visita. */
  general?: string
  /** Comentario por sección del checklist (Exterior, Interior...). */
  sections?: Record<string, string>
}

export const RATING_STEP = 5

/** Redondea a pasos de 5 y la deja entre 0 y 100. Cualquier otra cosa = sin valorar. */
export function clampRating(v: unknown): number | undefined {
  if (typeof v !== 'number' || !Number.isFinite(v)) return undefined
  const r = Math.round(v / RATING_STEP) * RATING_STEP
  return Math.min(100, Math.max(0, r))
}

/** Cómo se lee el número, en palabras de la persona. */
export function ratingLabel(rating: number): string {
  if (rating >= 85) return 'Me encantó'
  if (rating >= 70) return 'Me gustó mucho'
  if (rating >= 55) return 'Me gustó, con peros'
  if (rating >= 40) return 'Tengo dudas'
  if (rating >= 20) return 'No me convenció'
  return 'La descarto'
}

/** Color de la marca para el número (texto). */
export function ratingTone(rating: number): 'ok' | 'mid' | 'low' {
  if (rating >= 70) return 'ok'
  if (rating >= 40) return 'mid'
  return 'low'
}

const cleanText = (v: unknown): string | undefined => {
  if (typeof v !== 'string') return undefined
  const t = v.trim()
  return t ? t.slice(0, 2000) : undefined
}

/** Limpia lo que viene del navegador o de la cuenta: nunca confía en la forma. */
export function normalizeReview(v: unknown): VisitReview {
  if (!v || typeof v !== 'object') return {}
  const o = v as Record<string, unknown>
  const out: VisitReview = {}
  const rating = clampRating(o.rating)
  if (rating !== undefined) out.rating = rating
  const general = cleanText(o.general)
  if (general) out.general = general
  if (o.sections && typeof o.sections === 'object') {
    const sections: Record<string, string> = {}
    for (const [k, val] of Object.entries(o.sections as Record<string, unknown>)) {
      const t = cleanText(val)
      if (t) sections[k] = t
    }
    if (Object.keys(sections).length > 0) out.sections = sections
  }
  return out
}

/** Guarda o borra el texto de una nota: vacío = se borra, no queda una nota en blanco. */
export function setNoteText(notes: Record<string, string>, id: string, text: string): Record<string, string> {
  const next = { ...notes }
  const t = text.trim()
  if (t) next[id] = t
  else delete next[id]
  return next
}

/** Cuántos comentarios dejó en total: por ítem, por sección y el general. */
export function countComments(notes: Record<string, string>, review: VisitReview): number {
  const items = Object.values(notes).filter(n => n.trim()).length
  const sections = Object.values(review.sections ?? {}).filter(n => n.trim()).length
  return items + sections + (review.general?.trim() ? 1 : 0)
}

export const visitReviewKey = (operationId: string) => `vara_visit_review_${operationId}`
export const visitUpdatedKey = (operationId: string) => `vara_visit_updated_${operationId}`

/** Lo guardado en este navegador para una operación, con su fecha. */
export function readLocalVisitReview(operationId: string): { review: VisitReview; updatedAt: string | null } {
  if (typeof localStorage === 'undefined') return { review: {}, updatedAt: null }
  try {
    const raw = localStorage.getItem(visitReviewKey(operationId))
    return {
      review: normalizeReview(raw ? JSON.parse(raw) : null),
      updatedAt: localStorage.getItem(visitUpdatedKey(operationId)),
    }
  } catch {
    return { review: {}, updatedAt: null }
  }
}

/**
 * Valoración de la visita por propiedad, para Comparar.
 *
 * El checklist vive en la operación; Comparar trabaja con propiedades. El puente
 * es `operation.propertyId`. Si dos operaciones apuntan a la misma propiedad,
 * gana la valoración guardada más reciente.
 */
export function ratingsByProperty(
  entries: { propertyId?: string; rating?: number; updatedAt?: string | null }[],
): Record<string, number> {
  const best: Record<string, { rating: number; updatedAt: string }> = {}
  for (const e of entries) {
    if (!e.propertyId || e.rating === undefined) continue
    const at = e.updatedAt ?? ''
    const cur = best[e.propertyId]
    if (!cur || at > cur.updatedAt) best[e.propertyId] = { rating: e.rating, updatedAt: at }
  }
  return Object.fromEntries(Object.entries(best).map(([k, v]) => [k, v.rating]))
}

// ───────────────────────── Un checklist por casa ─────────────────────────

/** De quién es el checklist: de una casa (lo normal) o de la operación (si todavía no hay casas cargadas). */
export type VisitScope = { kind: 'property'; id: string } | { kind: 'operation'; id: string }

/**
 * Id con el que se guarda en el navegador. La operación conserva el formato
 * viejo (`vara_visit_*_<operación>`) para no perder lo que ya estaba cargado.
 */
export const scopeStorageId = (s: VisitScope): string => (s.kind === 'property' ? `prop_${s.id}` : s.id)

export const LAST_VISIT_PROPERTY_KEY = 'vara_visit_last_property'

/**
 * Qué casa mostrar al entrar a /visitas.
 * Orden: la pedida en el link → la casa de la operación activa → la última que
 * miraste → la primera de la lista. Sin casas, null (se usa la operación).
 */
export function pickVisitProperty(opts: {
  requested?: string | null
  propertyIds: string[]
  operationPropertyId?: string | null
  lastVisited?: string | null
}): string | null {
  const { requested, propertyIds, operationPropertyId, lastVisited } = opts
  for (const id of [requested, operationPropertyId, lastVisited]) {
    if (id && propertyIds.includes(id)) return id
  }
  return propertyIds[0] ?? null
}
