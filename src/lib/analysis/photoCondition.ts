export type PhotoConditionState = 'UPDATED' | 'WELL_KEPT' | 'NEEDS_UPDATE' | 'NEEDS_REPAIR' | 'UNKNOWN'
export type PhotoConditionConfidence = 'HIGH' | 'MEDIUM' | 'LOW'

export interface PhotoConditionObservation {
  room: string
  signal: string
  impact: 'POSITIVE' | 'NEUTRAL' | 'CAUTION'
  confidence: PhotoConditionConfidence
}

export interface PhotoConditionResult {
  state: PhotoConditionState
  confidence: PhotoConditionConfidence
  summary: string
  observations: PhotoConditionObservation[]
  missingViews: string[]
  limitations: string[]
  analyzedPhotos: number
}

const STATES = new Set<PhotoConditionState>(['UPDATED', 'WELL_KEPT', 'NEEDS_UPDATE', 'NEEDS_REPAIR', 'UNKNOWN'])
const CONFIDENCES = new Set<PhotoConditionConfidence>(['HIGH', 'MEDIUM', 'LOW'])

export function parsePhotoCondition(raw: unknown, analyzedPhotos: number): PhotoConditionResult {
  const value = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {}
  const observations = Array.isArray(value.observations) ? value.observations.slice(0, 12).flatMap(item => {
    if (!item || typeof item !== 'object') return []
    const o = item as Record<string, unknown>
    const room = typeof o.room === 'string' ? o.room.trim().slice(0, 80) : ''
    const signal = typeof o.signal === 'string' ? o.signal.trim().slice(0, 280) : ''
    const impact: PhotoConditionObservation['impact'] = o.impact === 'POSITIVE' || o.impact === 'CAUTION' ? o.impact : 'NEUTRAL'
    const confidence = CONFIDENCES.has(o.confidence as PhotoConditionConfidence) ? o.confidence as PhotoConditionConfidence : 'LOW'
    return room && signal ? [{ room, signal, impact, confidence }] : []
  }) : []
  const missingViews = Array.isArray(value.missingViews)
    ? value.missingViews.filter((v): v is string => typeof v === 'string' && v.trim().length > 0).slice(0, 8).map(v => v.trim().slice(0, 100))
    : []
  const limitations = Array.isArray(value.limitations)
    ? value.limitations.filter((v): v is string => typeof v === 'string' && v.trim().length > 0).slice(0, 8).map(v => v.trim().slice(0, 180))
    : ['Una foto no permite confirmar instalaciones, humedad estructural ni calidad constructiva.']
  return {
    state: STATES.has(value.state as PhotoConditionState) ? value.state as PhotoConditionState : 'UNKNOWN',
    confidence: CONFIDENCES.has(value.confidence as PhotoConditionConfidence) ? value.confidence as PhotoConditionConfidence : 'LOW',
    summary: typeof value.summary === 'string' && value.summary.trim() ? value.summary.trim().slice(0, 500) : 'No hubo suficiente evidencia visual para concluir sobre el estado.',
    observations, missingViews, limitations, analyzedPhotos,
  }
}
