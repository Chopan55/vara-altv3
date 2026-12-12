/**
 * Zonas de mercado: de dónde se bajan los comparables.
 *
 * Antes la lista vivía escrita en dos rutas (`sweep/route.ts` y `sweep/cron/route.ts`) y era una sola
 * zona (barrios cerrados de Pilar). Ahora hay un catálogo único y se puede cambiar SIN tocar código con
 * la variable `MARKET_ZONES_JSON` (ver `parseZonesEnv`).
 *
 * Los links de Zonaprop se arman con el patrón `/<tipo>-venta-<zona>.html`. El patrón de Pilar sale del
 * código que ya corría; el de las demás zonas es [inferido] y se confirma abriendo el link en el
 * navegador antes de prender el barrido.
 */

import { norm } from '../normalize'
import { SWEEP_LIMITS } from './brightdata'

export type ZoneScope = 'caba' | 'gba-norte'

export interface MarketZone {
  /** Identificador estable (también es el pedazo del link de Zonaprop). */
  slug: string
  label: string
  scope: ZoneScope
  /** Nombres de barrio/ciudad (normalizados) que caen en esta zona. */
  aliases: string[]
  /** Link completo de Zonaprop para esta zona, si no sigue el patrón. */
  urls?: string[]
}

const ZONAPROP = 'https://www.zonaprop.com.ar'
const KINDS = ['casas', 'departamentos'] as const

/** Catálogo inicial: CABA y GBA Norte. Se amplía por `MARKET_ZONES_JSON`, no editando rutas. */
export const DEFAULT_MARKET_ZONES: MarketZone[] = [
  { slug: 'palermo', label: 'Palermo', scope: 'caba', aliases: ['palermo', 'palermo soho', 'palermo hollywood', 'palermo chico', 'palermo viejo'] },
  { slug: 'belgrano', label: 'Belgrano', scope: 'caba', aliases: ['belgrano', 'belgrano r', 'belgrano c', 'barrio chino'] },
  { slug: 'recoleta', label: 'Recoleta', scope: 'caba', aliases: ['recoleta'] },
  { slug: 'nunez', label: 'Núñez', scope: 'caba', aliases: ['nunez'] },
  { slug: 'colegiales', label: 'Colegiales', scope: 'caba', aliases: ['colegiales'] },
  { slug: 'villa-urquiza', label: 'Villa Urquiza', scope: 'caba', aliases: ['villa urquiza'] },
  { slug: 'caballito', label: 'Caballito', scope: 'caba', aliases: ['caballito'] },
  { slug: 'almagro', label: 'Almagro', scope: 'caba', aliases: ['almagro'] },
  { slug: 'vicente-lopez', label: 'Vicente López', scope: 'gba-norte', aliases: ['vicente lopez', 'olivos', 'florida', 'munro', 'la lucila', 'villa martelli'] },
  { slug: 'san-isidro', label: 'San Isidro', scope: 'gba-norte', aliases: ['san isidro', 'martinez', 'beccar', 'acassuso', 'boulogne'] },
  { slug: 'tigre', label: 'Tigre', scope: 'gba-norte', aliases: ['tigre', 'nordelta', 'general pacheco', 'don torcuato'] },
  { slug: 'pilar', label: 'Pilar', scope: 'gba-norte', aliases: ['pilar', 'del viso', 'derqui', 'villa rosa'],
    // Es el link que ya corría en producción antes de este cambio.
    urls: ['https://www.zonaprop.com.ar/casas-venta-pilar-q-barrio-cerrado.html'] },
]

const ZONE_URL = /^https:\/\/(www\.)?zonaprop\.com\.ar\/[a-z0-9-]+(?:-q-[a-z0-9-]+)?\.html$/

/** Links de Zonaprop de una zona: casas y departamentos, o los links explícitos. */
export function zoneUrls(z: MarketZone): string[] {
  return z.urls?.length ? z.urls : KINDS.map(k => `${ZONAPROP}/${k}-venta-${z.slug}.html`)
}

/**
 * Lee `MARKET_ZONES_JSON`: lista de `{slug,label,scope,aliases,urls?}`. Si falta o está mal formada
 * se usa el catálogo por defecto (nunca queda sin zonas ni rompe la corrida). Descarta lo inválido.
 */
export function parseZonesEnv(raw: string | undefined): MarketZone[] {
  if (!raw?.trim()) return DEFAULT_MARKET_ZONES
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return DEFAULT_MARKET_ZONES
    const zones = parsed.flatMap((z): MarketZone[] => {
      if (!z || typeof z !== 'object') return []
      const r = z as Record<string, unknown>
      const slug = typeof r.slug === 'string' ? r.slug.trim().toLowerCase() : ''
      if (!/^[a-z0-9-]{2,40}$/.test(slug)) return []
      const scope: ZoneScope = r.scope === 'caba' ? 'caba' : 'gba-norte'
      const aliases = (Array.isArray(r.aliases) ? r.aliases : []).filter((a): a is string => typeof a === 'string').map(norm).filter(Boolean)
      const urls = (Array.isArray(r.urls) ? r.urls : []).filter((u): u is string => typeof u === 'string' && ZONE_URL.test(u))
      return [{
        slug, scope,
        label: typeof r.label === 'string' && r.label.trim() ? r.label.trim().slice(0, 60) : slug,
        aliases: aliases.length ? aliases : [norm(slug.replace(/-/g, ' '))],
        ...(urls.length ? { urls } : {}),
      }]
    })
    return zones.length ? zones : DEFAULT_MARKET_ZONES
  } catch {
    return DEFAULT_MARKET_ZONES
  }
}

export function marketZones(env: Record<string, string | undefined> = process.env): MarketZone[] {
  return parseZonesEnv(env.MARKET_ZONES_JSON)
}

/** Links del barrido programado: todas las zonas, sin repetir. */
export function sweepZoneUrls(zones: MarketZone[] = marketZones()): string[] {
  return [...new Set(zones.flatMap(zoneUrls))]
}

/** Zona a la que pertenece un aviso (por barrio, localidad o ciudad), o null si no está en el catálogo. */
export function zoneFor(
  loc: { neighborhood?: string; city?: string; community?: string },
  zones: MarketZone[] = marketZones(),
): MarketZone | null {
  const names = [loc.neighborhood, loc.city, loc.community].filter((v): v is string => !!v).map(norm)
  for (const n of names) {
    const hit = zones.find(z => z.aliases.includes(n) || norm(z.slug.replace(/-/g, ' ')) === n)
    if (hit) return hit
  }
  return null
}

/** Reparte el tope total del barrido entre los links, sin pasar del tope por zona. */
export function limitPerLink(links: number): number {
  return Math.max(1, Math.min(SWEEP_LIMITS.defaultPerZone, Math.floor(SWEEP_LIMITS.maxTotal / Math.max(1, links))))
}
