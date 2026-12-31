import { EXAMPLE_VICENTE_LOPEZ } from './exampleListing'

/**
 * La medición que muestra la portada, tal como la devuelve el motor de VARA para el caso real
 * de Vicente López (`/analizar?ejemplo=vicente-lopez`). No es un ejemplo armado: son los números
 * de ese análisis, verificados en producción el 12/12/2026 (el total se recalculó el 31/12/2026, con los sellos de Provincia al 2%). Si cambia el motor o el aviso de ejemplo,
 * hay que volver a correr el análisis y actualizar estas cifras (el test compara los precios con el aviso).
 */
export const HOME_MEASUREMENT = {
  example: EXAMPLE_VICENTE_LOPEZ,
  where: 'Florida, Vicente López',
  facts: 'Departamento · 1 dorm. · 56 m² cubiertos',
  currency: 'USD',
  asking: 150_000,
  /** Mediana ponderada y banda P25–P75 de los avisos parecidos (comparableListingRange). */
  median: 180_000,
  bandLow: 155_000,
  bandHigh: 215_000,
  /** differencePct del motor: el precio publicado contra la mediana. */
  differencePct: -16,
  /** Precio pedido de cada aviso parecido que usó el análisis. */
  comparables: [105_000, 154_000, 185_000, 190_000, 198_000, 208_000],
  /** Total con gastos de compra estimado por VARA (estimatedTransactionCost.totalRange). */
  totalMin: 153_834,
  totalMax: 156_923,
  /** Datos que el motor marcó como faltantes y que pueden explicar la diferencia de precio. */
  missing: 'antigüedad ni estado',
} as const

/** Precio en formato es-AR, sin moneda: 150.000 */
export const num = (n: number) => n.toLocaleString('es-AR')
