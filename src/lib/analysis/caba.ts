/**
 * Un mismo barrio de CABA, escrito de dos maneras.
 *
 * En el barrido de Zonaprop el barrio viene en el lugar de la ciudad (`city: 'Palermo'`, `neighborhood: 'Palermo Soho'`
 * o vacío). MercadoLibre y otros portales dicen `city: 'Capital Federal'`, `neighborhood: 'Palermo'`. Comparados campo
 * contra campo no coinciden nunca, y los avisos guardados del barrio quedaban invisibles para el análisis.
 *
 * Acá las dos formas se llevan a la segunda SOLO para comparar: ni la base ni lo que se muestra cambian.
 * Módulo puro: lo usan el navegador y el servidor. Cubre los barrios de CABA del catálogo de barridos (`market/zones`).
 */

import { norm } from './normalize'

const BARRIOS: Record<string, string[]> = {
  Palermo: ['palermo', 'palermo soho', 'palermo hollywood', 'palermo chico', 'palermo viejo', 'palermo nuevo', 'las canitas', 'barrio parque', 'botanico'],
  Belgrano: ['belgrano', 'belgrano r', 'belgrano c', 'belgrano chico', 'barrio chino'],
  Recoleta: ['recoleta'],
  Núñez: ['nunez'],
  Colegiales: ['colegiales'],
  'Villa Urquiza': ['villa urquiza'],
  Caballito: ['caballito'],
  Almagro: ['almagro'],
}
const CITY = 'Capital Federal'
/** «Buenos Aires» a secas es ambiguo (también es la provincia): solo cuenta si el barrio es del catálogo. */
const CITY_NAMES = new Set(['capital federal', 'caba', 'c a b a', 'ciudad autonoma de buenos aires', 'ciudad de buenos aires', 'buenos aires'])

const byName = new Map(Object.entries(BARRIOS).flatMap(([label, names]) => names.map(n => [n, label] as const)))

interface Place { country?: string; city?: string; neighborhood?: string; microzone?: string }

/** Barrio de CABA al que pertenece, o null. Un «Belgrano» de Rosario no es de CABA: manda la ciudad. */
export function cabaBarrio({ country, city, neighborhood }: Place): string | null {
  if (country && country !== 'AR') return null
  const c = city ? norm(city) : ''
  const n = neighborhood ? norm(neighborhood) : ''
  // La ciudad solo puede ser el barrio mismo (forma de Zonaprop), no una subzona como «Barrio Parque».
  const asCity = byName.get(c)
  if (asCity && norm(asCity) === c) return asCity
  if (!c || CITY_NAMES.has(c)) {
    const hit = byName.get(n)
    // Sin ciudad, un nombre genérico («Barrio Parque», «Botánico») no alcanza: tiene que ser el barrio.
    return hit && (c || norm(hit) === n || n.startsWith(norm(hit))) ? hit : null
  }
  return null
}

/** Ubicación lista para comparar: ciudad, barrio y subzona (Palermo Soho) cada uno en su lugar. */
export function comparablePlace<T extends Place>(p: T): T {
  const barrio = cabaBarrio(p)
  if (!barrio) return p
  const sub = p.neighborhood && norm(p.neighborhood) !== norm(barrio) && !CITY_NAMES.has(norm(p.neighborhood)) ? p.neighborhood : undefined
  return { ...p, city: CITY, neighborhood: barrio, microzone: p.microzone ?? sub }
}
