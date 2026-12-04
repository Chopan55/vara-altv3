/**
 * Convierte una dirección en coordenadas con OpenStreetMap (Nominatim). SOLO servidor.
 *
 * Privacidad: lo único que viaja a OpenStreetMap es el texto de la dirección y el
 * país; nunca nombres, emails ni identificadores de la persona. El identificador
 * del cliente HTTP es genérico (nombre del producto, sin datos personales).
 *
 * Es un servicio público y gratuito con política de uso estricta (aprox. un
 * pedido por segundo y sin descargas masivas), por eso: un solo pedido a la vez,
 * espera mínima entre pedidos, caché en memoria y tope de largo del texto.
 * Si falla, devuelve `null`: nunca se inventa una ubicación.
 */

import { isValidPoint, type GeoPoint } from './nearby'

export type GeocodeCountry = 'AR' | 'MX'

const ENDPOINT = 'https://nominatim.openstreetmap.org/search'
const USER_AGENT = 'VARA-geocoder/1.0'

export const GEOCODE_LIMITS = {
  maxAddressLength: 200,
  minGapMs: 1_100,
  timeoutMs: 6_000,
  cacheTtlMs: 24 * 60 * 60 * 1000,
  cacheMax: 500,
} as const

/** Cajas aproximadas de cada país: un resultado fuera de ellas se descarta. */
const BOUNDS: Record<GeocodeCountry, { latMin: number; latMax: number; lngMin: number; lngMax: number }> = {
  AR: { latMin: -56, latMax: -21, lngMin: -74, lngMax: -53 },
  MX: { latMin: 14, latMax: 33, lngMin: -119, lngMax: -86 },
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>

export interface GeocodeOptions {
  fetchImpl?: FetchLike
  now?: () => number
  sleep?: (ms: number) => Promise<void>
}

interface CacheEntry { point: GeoPoint | null; at: number }
const cache = new Map<string, CacheEntry>()
let queue: Promise<unknown> = Promise.resolve()
let lastCallAt = 0
const inflight = new Map<string, Promise<GeoPoint | null>>()

export function resetGeocodeMemory(): void {
  cache.clear()
  inflight.clear()
  queue = Promise.resolve()
  lastCallAt = 0
}

const normalizeAddress = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()

export function inCountry(p: GeoPoint, country: GeocodeCountry): boolean {
  const b = BOUNDS[country]
  return p.lat >= b.latMin && p.lat <= b.latMax && p.lng >= b.lngMin && p.lng <= b.lngMax
}

/** Limpia el texto: sin saltos de línea ni caracteres de control, con largo acotado. */
export function cleanAddress(raw: string): string {
  return raw.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, GEOCODE_LIMITS.maxAddressLength)
}

export async function geocodeAddress(
  rawAddress: string,
  country: GeocodeCountry,
  opts: GeocodeOptions = {},
): Promise<GeoPoint | null> {
  const address = cleanAddress(rawAddress)
  if (address.length < 5) return null

  const now = opts.now ?? Date.now
  const key = `${country}:${normalizeAddress(address)}`
  const hit = cache.get(key)
  if (hit && now() - hit.at < GEOCODE_LIMITS.cacheTtlMs) return hit.point

  // Un pedido a la vez y con espera mínima entre uno y otro (política de uso de OSM).
  const run = async (): Promise<GeoPoint | null> => {
    const sleep = opts.sleep ?? ((ms: number) => new Promise<void>(r => setTimeout(r, ms)))
    const wait = lastCallAt + GEOCODE_LIMITS.minGapMs - now()
    if (wait > 0) await sleep(wait)
    lastCallAt = now()

    const qs = new URLSearchParams({
      q: address, format: 'jsonv2', limit: '1', addressdetails: '0', countrycodes: country.toLowerCase(),
    })
    const f = opts.fetchImpl ?? fetch
    let point: GeoPoint | null = null
    try {
      const res = await f(`${ENDPOINT}?${qs}`, {
        headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
        signal: AbortSignal.timeout(GEOCODE_LIMITS.timeoutMs),
        cache: 'no-store',
      })
      // Un error del servicio no se guarda en caché: puede ser pasajero.
      if (!res.ok) return null
      const json = (await res.json()) as unknown
      const first = Array.isArray(json) ? (json[0] as { lat?: unknown; lon?: unknown } | undefined) : undefined
      const lat = Number(first?.lat)
      const lng = Number(first?.lon)
      const candidate = { lat, lng }
      point = isValidPoint(candidate) && inCountry(candidate, country) ? candidate : null
    } catch {
      return null
    }

    if (cache.size >= GEOCODE_LIMITS.cacheMax) cache.delete(cache.keys().next().value as string)
    cache.set(key, { point, at: now() })
    return point
  }

  // Dos pedidos simultáneos por la misma dirección comparten una sola consulta al servicio.
  const pending = inflight.get(key)
  if (pending) return pending
  const result = queue.then(run, run)
  queue = result.catch(() => null)
  inflight.set(key, result)
  void result.finally(() => inflight.delete(key)).catch(() => undefined)
  return result
}
