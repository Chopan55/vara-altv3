/**
 * Consulta «¿cómo está mi precio contra lo publicado a X metros?». SOLO servidor.
 *
 * Valida la entrada, trae los avisos de la ciudad del almacén, filtra por
 * distancia y devuelve solo estadísticas (mediana y rango del precio por m², cantidad).
 * No sale ningún aviso individual de terceros: ni coordenadas, ni link, ni precio exacto.
 * No toca la base: usa la interfaz `MarketStore` que ya existe.
 */

import type { ListingCurrency, PropertyKind } from '../types'
import type { GeocodeCountry } from './geocode'
import type { MarketStore } from './store'
import {
  NEARBY_LIMITS, clampRadius, isValidPoint, listingsWithin, summarizeNearby,
  type NearbySummary,
} from './nearby'

export const NEARBY_QUERY = {
  /** Avisos que se traen de la ciudad antes de filtrar por distancia. */
  storeLimit: 2_000,
  /** Tolerancia de superficie para considerar «parecida»: ±30 %. */
  areaTolerancePct: 0.3,
} as const

const CURRENCIES: ListingCurrency[] = ['USD', 'ARS', 'MXN']
const KINDS: PropertyKind[] = ['house', 'apartment', 'ph', 'lot', 'other']

export class NearbyInputError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'NearbyInputError'
  }
}

export interface NearbyRequest {
  /** Ubicación de la propiedad: coordenadas, o una dirección que el servidor convierte. */
  lat?: number
  lng?: number
  address?: string
  country: GeocodeCountry
  radiusM: number
  /** Para traer los avisos del almacén. Obligatoria: el almacén consulta por zona. */
  city: string
  currency: ListingCurrency
  kind?: PropertyKind
  price?: number
  coveredArea?: number
  minBedrooms?: number
  /** Id del propio aviso, para no compararlo consigo mismo. */
  excludeId?: string
}

export interface NearbyResponse {
  summary: NearbySummary
  /** El almacén devolvió el máximo: puede haber avisos de la ciudad sin mirar. */
  truncated: boolean
  /** Cuántos avisos de la ciudad se miraron. */
  scanned: number
  notes: string[]
}

const num = (v: unknown): number | undefined =>
  typeof v === 'number' && Number.isFinite(v) ? v : undefined
const text = (v: unknown, max: number): string | undefined =>
  typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined

/** Convierte un cuerpo desconocido en un pedido válido, o falla con un mensaje claro. */
export function parseNearbyRequest(body: unknown): NearbyRequest {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>

  const hasPoint = b.lat !== undefined || b.lng !== undefined
  const lat = num(b.lat)
  const lng = num(b.lng)
  const address = text(b.address, 200)
  if (hasPoint && (lat === undefined || lng === undefined || !isValidPoint({ lat, lng }))) {
    throw new NearbyInputError('La ubicación (lat y lng) no es válida.')
  }
  if (!hasPoint && !address) {
    throw new NearbyInputError('Falta la ubicación de la propiedad: coordenadas o una dirección.')
  }
  // Sin país se asume Argentina; un país que no es AR ni MX se rechaza en vez de geocodificar en otro lado.
  if (b.country !== undefined && b.country !== 'AR' && b.country !== 'MX') {
    throw new NearbyInputError('El país no es válido (AR o MX).')
  }
  const country: GeocodeCountry = b.country === 'MX' ? 'MX' : 'AR'

  const radiusRaw = num(b.radiusM)
  if (radiusRaw === undefined || radiusRaw <= 0) throw new NearbyInputError('Falta el radio en metros (mayor a 0).')

  const city = text(b.city, 120)
  if (!city) throw new NearbyInputError('Falta la ciudad para buscar los avisos.')

  const currency = CURRENCIES.find(c => c === b.currency)
  if (!currency) throw new NearbyInputError('La moneda debe ser USD, ARS o MXN.')

  const kind = b.kind === undefined ? undefined : KINDS.find(k => k === b.kind)
  if (b.kind !== undefined && !kind) throw new NearbyInputError('El tipo de propiedad no es válido.')

  const positive = (v: unknown, label: string): number | undefined => {
    if (v === undefined || v === null) return undefined
    const n = num(v)
    if (n === undefined || n <= 0) throw new NearbyInputError(`${label} debe ser un número mayor a 0.`)
    return n
  }

  return {
    lat, lng, address, country,
    radiusM: clampRadius(radiusRaw),
    city, currency, kind,
    price: positive(b.price, 'El precio'),
    coveredArea: positive(b.coveredArea, 'La superficie cubierta'),
    minBedrooms: positive(b.minBedrooms, 'Los dormitorios mínimos'),
    excludeId: text(b.excludeId, 120),
  }
}

/** Pedido con la ubicación ya resuelta (coordenadas). */
export type ResolvedNearbyRequest = NearbyRequest & { lat: number; lng: number }

export async function runNearbyQuery(store: MarketStore, req: ResolvedNearbyRequest): Promise<NearbyResponse> {
  const found = await store.query({ city: req.city, limit: NEARBY_QUERY.storeLimit })
  const truncated = found.length >= NEARBY_QUERY.storeLimit

  const nearby = listingsWithin(found, { lat: req.lat, lng: req.lng }, req.radiusM, {
    currency: req.currency,
    kind: req.kind,
    coveredArea: req.coveredArea,
    areaTolerancePct: req.coveredArea ? NEARBY_QUERY.areaTolerancePct : undefined,
    minBedrooms: req.minBedrooms,
    excludeId: req.excludeId,
  })

  const summary = summarizeNearby(nearby, req.radiusM, {
    price: req.price, coveredArea: req.coveredArea, currency: req.currency,
  })

  const notes: string[] = []
  if (truncated) {
    const msg = `Se miraron los ${NEARBY_QUERY.storeLimit} avisos más recientes de la ciudad; puede haber más sin revisar, así que tomalo como orientativo.`
    notes.push(msg)
    summary.notes.push(msg)
  }
  if (found.length === 0) notes.push('Todavía no hay avisos guardados para esta ciudad.')
  if (found.length > 0 && !found.some(l => isValidPoint({ lat: l.lat, lng: l.lng }))) {
    notes.push('Los avisos guardados de esta ciudad no traen ubicación: no se puede medir distancia.')
  }

  return {
    summary,
    truncated,
    scanned: found.length,
    notes,
  }
}

export { NEARBY_LIMITS }
