/**
 * Comparación por radio: «¿qué hay publicado a X metros de esta propiedad y
 * cómo está mi precio contra eso?». Funciones puras, sin red ni base de datos.
 *
 * Son PRECIOS PEDIDOS de avisos publicados, no de cierre: el resultado dice
 * dónde está un precio frente a lo que publican los vecinos, nunca cuánto
 * «vale» la propiedad. Las coordenadas de terceros no se devuelven: solo la
 * distancia, redondeada.
 */

import { isPlausiblePrice } from '../priceIntelligence'
import type { ListingCurrency, ListingFacts, PricePosition, PropertyKind } from '../types'

export interface GeoPoint { lat: number; lng: number }

export const NEARBY_LIMITS = {
  /** Radio mínimo y máximo aceptados, en metros. */
  minRadiusM: 100,
  maxRadiusM: 20_000,
  /** Con menos avisos que esto no se afirma ninguna posición de precio. */
  minSample: 5,
  /** La distancia que sale al navegador se redondea a este paso (metros). */
  distanceStepM: 50,
} as const

const EARTH_RADIUS_M = 6_371_008.8

const finitePositive = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0

/**
 * Percentil con interpolación lineal (el «tipo 7» de R y NumPy).
 * Con pocos avisos, el «rango más cercano» salta de un valor a otro y mueve
 * la banda y el corte de atípicos; interpolar la hace estable.
 */
export function percentile(values: number[], p: number): number {
  if (values.length === 0) return NaN
  const s = [...values].sort((a, b) => a - b)
  const idx = (s.length - 1) * Math.min(1, Math.max(0, p))
  const lo = Math.floor(idx)
  const hi = Math.ceil(idx)
  return s[lo] + (s[hi] - s[lo]) * (idx - lo)
}

const rad = (deg: number) => (deg * Math.PI) / 180

export function isValidPoint(p: Partial<GeoPoint> | undefined | null): p is GeoPoint {
  return !!p
    && typeof p.lat === 'number' && typeof p.lng === 'number'
    && Number.isFinite(p.lat) && Number.isFinite(p.lng)
    && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180
    // (0, 0) es el valor que dejan los datos faltantes: no es una ubicación.
    && !(p.lat === 0 && p.lng === 0)
}

/** Distancia en metros entre dos puntos (fórmula de haversine). */
export function distanceMeters(a: GeoPoint, b: GeoPoint): number {
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)))
}

export function clampRadius(radiusM: number): number {
  if (!Number.isFinite(radiusM)) return NEARBY_LIMITS.minRadiusM
  return Math.min(NEARBY_LIMITS.maxRadiusM, Math.max(NEARBY_LIMITS.minRadiusM, Math.round(radiusM)))
}

export interface NearbyFilter {
  kind?: PropertyKind
  /** Moneda de los precios que se comparan. Una sola: no se mezclan monedas. */
  currency: ListingCurrency
  /** Superficie cubierta del sujeto y tolerancia (0.3 = ±30 %). Sin superficie no se filtra por tamaño. */
  coveredArea?: number
  areaTolerancePct?: number
  minBedrooms?: number
  /** Identificador del propio aviso, para no compararlo consigo mismo. */
  excludeId?: string
}

export interface NearbyListing {
  listing: ListingFacts
  distanceM: number
}

/** Avisos activos dentro del radio, del más cercano al más lejano. */
export function listingsWithin(listings: ListingFacts[], center: GeoPoint, radiusM: number, filter?: NearbyFilter): NearbyListing[] {
  // Un centro inválido no es «cero resultados»: es un error del que llama, y callarlo daría un análisis vacío.
  if (!isValidPoint(center)) throw new RangeError('El centro de la búsqueda no es una ubicación válida.')
  const radius = clampRadius(radiusM)
  const out: NearbyListing[] = []
  for (const l of listings) {
    if (l.status === 'removed') continue
    if (filter?.excludeId && l.id === filter.excludeId) continue
    if (!isValidPoint({ lat: l.lat, lng: l.lng })) continue
    if (filter?.currency && l.currency !== filter.currency) continue
    // Si el filtro pide un dato, un aviso sin ese dato no es comparable: no se lo cuela.
    if (filter?.kind && l.kind !== filter.kind) continue
    if (filter?.minBedrooms && !(typeof l.bedrooms === 'number' && l.bedrooms >= filter.minBedrooms)) continue
    if (filter?.coveredArea && filter.areaTolerancePct !== undefined) {
      if (!finitePositive(l.coveredArea) || !finitePositive(filter.coveredArea)) continue
      if (Math.abs(l.coveredArea - filter.coveredArea) / filter.coveredArea > filter.areaTolerancePct) continue
    }
    const d = distanceMeters(center, { lat: l.lat as number, lng: l.lng as number })
    if (d <= radius) out.push({ listing: l, distanceM: d })
  }
  return out.sort((a, b) => a.distanceM - b.distanceM)
}

/** Lo único de cada aviso cercano que puede llegar al navegador: sin coordenadas y con la distancia redondeada. */
export interface PublicNearbyListing {
  /** Link al aviso original, solo de portales conocidos y sin parámetros. */
  url?: string
  kind?: PropertyKind
  price?: number
  currency?: ListingCurrency
  coveredArea?: number
  bedrooms?: number
  distanceM: number
}

const KNOWN_PORTALS = ['zonaprop.com.ar', 'mercadolibre.com.ar', 'mercadolibre.com.mx', 'argenprop.com'] as const
const MAX_URL_LENGTH = 300

/** Solo https de un portal conocido, sin usuario, puerto, parámetros ni ancla; si no, nada. */
export function safeListingUrl(raw: string | undefined): string | undefined {
  if (!raw) return undefined
  try {
    const u = new URL(raw)
    const host = u.hostname.toLowerCase()
    const known = KNOWN_PORTALS.some(p => host === p || host.endsWith(`.${p}`))
    if (u.protocol !== 'https:' || !known || u.username || u.password || u.port) return undefined
    const clean = `${u.origin}${u.pathname}`
    return clean.length <= MAX_URL_LENGTH ? clean : undefined
  } catch {
    return undefined
  }
}

/**
 * El título y el identificador interno del aviso NO salen: son texto de terceros
 * que puede traer direcciones o datos de contacto.
 */
// Hoy la API no devuelve avisos individuales (política de no redistribuir datos de terceros);
// se conserva saneado por si se decide mostrarlos con atribución.
export function toPublicNearby(nearby: NearbyListing[]): PublicNearbyListing[] {
  return nearby.map(({ listing: l, distanceM }) => ({
    url: safeListingUrl(l.url), kind: l.kind, price: l.price, currency: l.currency,
    coveredArea: l.coveredArea, bedrooms: l.bedrooms, distanceM: roundDistance(distanceM),
  }))
}

export interface PerM2Band { p25: number; median: number; p75: number }

export interface NearbySummary {
  radiusM: number
  currency: ListingCurrency
  /** Avisos dentro del radio que cumplen los filtros. */
  found: number
  /** Los que tienen precio pedido plausible y superficie cubierta: base del cálculo. */
  used: number
  /** Excluidos por atípicos (regla de Tukey sobre el precio por m²). */
  outliersExcluded: number
  pricePerM2: PerM2Band | null
  subject: {
    pricePerM2: number | null
    position: PricePosition
    /** Diferencia % del precio por m² del sujeto contra la mediana. */
    differencePct: number | null
  }
  notes: string[]
}

const round = (n: number) => Math.round(n)

export function roundDistance(m: number): number {
  const step = NEARBY_LIMITS.distanceStepM
  return Math.max(step, Math.round(m / step) * step)
}

/**
 * Resume el precio por m² de lo publicado alrededor y ubica el precio del sujeto.
 * No afirma nada con menos de `minSample` avisos usables.
 */
export function summarizeNearby(
  nearby: NearbyListing[],
  radiusM: number,
  subject: { price?: number; coveredArea?: number; currency: ListingCurrency },
): NearbySummary {
  const currency = subject.currency
  const notes: string[] = [
    'Son precios pedidos de avisos publicados, no precios de cierre: orientan, no tasan.',
    'Se compara por superficie cubierta: dos casas con terrenos muy distintos pueden no ser comparables.',
  ]

  const eligible = nearby.filter(({ listing: l }) =>
    l.priceProvenance === 'ASKING_PRICE'
    && l.currency === currency
    && finitePositive(l.price) && isPlausiblePrice(l.price, l.currency)
    && finitePositive(l.coveredArea))

  const perM2 = eligible.map(({ listing: l }) => (l.price as number) / (l.coveredArea as number))

  let kept = perM2
  let outliersExcluded = 0
  if (perM2.length >= NEARBY_LIMITS.minSample) {
    const q1 = percentile(perM2, 0.25)
    const q3 = percentile(perM2, 0.75)
    const iqr = q3 - q1
    const lo = q1 - 1.5 * iqr
    const hi = q3 + 1.5 * iqr
    kept = perM2.filter(v => v >= lo && v <= hi)
    outliersExcluded = perM2.length - kept.length
  }

  const subjectPpm = finitePositive(subject.price) && finitePositive(subject.coveredArea) && isPlausiblePrice(subject.price, currency)
    ? subject.price / subject.coveredArea
    : null

  if (kept.length < NEARBY_LIMITS.minSample) {
    notes.push(
      `Hay solo ${kept.length} aviso${kept.length === 1 ? '' : 's'} comparable${kept.length === 1 ? '' : 's'} en este radio: son pocos para opinar sobre el precio. Probá con un radio mayor.`,
    )
    return {
      radiusM: clampRadius(radiusM), currency, found: nearby.length, used: kept.length, outliersExcluded,
      pricePerM2: null,
      subject: { pricePerM2: subjectPpm === null ? null : round(subjectPpm), position: 'UNKNOWN', differencePct: null },
      notes,
    }
  }

  const band: PerM2Band = {
    p25: round(percentile(kept, 0.25)),
    median: round(percentile(kept, 0.5)),
    p75: round(percentile(kept, 0.75)),
  }

  let position: PricePosition = 'UNKNOWN'
  let differencePct: number | null = null
  if (subjectPpm !== null) {
    position = subjectPpm < band.p25 ? 'BELOW' : subjectPpm > band.p75 ? 'ABOVE' : 'WITHIN'
    differencePct = Math.round(((subjectPpm - band.median) / band.median) * 100)
  } else {
    notes.push('Falta el precio o la superficie cubierta de la propiedad para ubicarla contra el entorno.')
  }
  if (outliersExcluded > 0) notes.push(`Se dejaron afuera ${outliersExcluded} aviso${outliersExcluded === 1 ? '' : 's'} con precio por m² muy fuera de lo normal.`)

  return {
    radiusM: clampRadius(radiusM), currency, found: nearby.length, used: kept.length, outliersExcluded,
    pricePerM2: band,
    subject: { pricePerM2: subjectPpm === null ? null : round(subjectPpm), position, differencePct },
    notes,
  }
}
