import type { ListingFacts } from '../types'
import { listingFromZonaprop, type ZonapropRecord } from './zonaprop'

export interface SweepManifest {
  id: string
  zones: string[]
  startedAt: string
  limitPerZone: number
  /** null = no se terminó de ingresar; [] = sin cobertura comprobable. */
  successfulZones: string[] | null
}

/** Una corrida lista no prueba que una propiedad se vendió. Solo informa qué
 * búsqueda se ejecutó y qué avisos quedaron en su muestra. */
export function scopedSnapshot(
  records: ZonapropRecord[],
  manifest: SweepManifest | null,
  progress: { records: number | null; errors: number | null },
  fallbackAt: Date,
): { listings: ListingFacts[]; successfulZones: string[] } {
  const at = manifest ? new Date(manifest.startedAt) : fallbackAt
  let allAttributed = !!manifest
  const unique = new Map<string, ListingFacts>()
  for (const record of records) {
    if (!record || typeof record !== 'object') { allAttributed = false; continue }
    const l = listingFromZonaprop(record, at)
    const input = record.input
    const inputUrl = input && typeof input === 'object' && 'url' in input ? input.url : undefined
    // En una corrida de una sola búsqueda no hay ambigüedad. En varias,
    // solo usamos la URL de entrada explícita del proveedor.
    const zone = manifest?.zones.length === 1 && inputUrl === undefined
      ? manifest.zones[0]
      : typeof inputUrl === 'string' && manifest?.zones.includes(inputUrl) ? inputUrl : undefined
    if (!l || !zone) allAttributed = false
    if (l) {
      const zones = [...new Set([...(unique.get(l.id)?.marketSweepZones ?? []), ...(zone ? [zone] : [])])]
      unique.set(l.id, zones.length ? { ...l, marketSweepZones: zones } : l)
    }
  }
  // Un error o respuesta incompleta nunca habilita el descarte. En un lote
  // multi-zona vacío no hay evidencia individual; conservar todos los avisos.
  const reliable = allAttributed && progress.errors === 0 && progress.records === records.length
    && (!!records.length || manifest?.zones.length === 1)
  // Solo se avanza el reloj de las zonas con evidencia individual; una
  // corrida de una sola zona sin resultados también cuenta si salió bien.
  const listings = [...unique.values()]
  const covered = new Set(listings.flatMap(l => l.marketSweepZones ?? []))
  const successfulZones = reliable
    ? manifest!.zones.filter(z => covered.has(z) || manifest!.zones.length === 1)
    : []
  return { listings, successfulZones }
}
