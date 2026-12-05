/** Cuentas puras de los gráficos del admin: escalas, marcas del eje, fechas y variación. Sin React. */

/** Escala "linda" para datos que pueden ser enteros chicos (0, 1, 2…): el tope y las marcas del eje Y. */
export function niceScale(max: number, wantedTicks = 4): { max: number; ticks: number[] } {
  const m = Number.isFinite(max) && max > 0 ? max : 0
  if (m === 0) return { max: 4, ticks: [0, 2, 4] }
  const raw = m / wantedTicks
  const pow = Math.pow(10, Math.floor(Math.log10(raw)))
  const candidates = [1, 2, 2.5, 5, 10].map(c => c * pow)
  let step = candidates.find(c => c >= raw) ?? 10 * pow
  // Los conteos son enteros: nunca una marca en 0,5.
  if (step < 1) step = 1
  const top = Math.ceil(m / step) * step
  const ticks: number[] = []
  for (let v = 0; v <= top + 1e-9; v += step) ticks.push(Math.round(v * 100) / 100)
  return { max: top, ticks }
}

/** Índices de las etiquetas del eje X, repartidos parejo e incluyendo el primero y el último. */
export function xTickIndices(n: number, maxTicks = 6): number[] {
  if (n <= 0) return []
  if (n <= maxTicks) return Array.from({ length: n }, (_, i) => i)
  const out = new Set<number>([0, n - 1])
  const inner = maxTicks - 1
  for (let k = 1; k < inner; k++) out.add(Math.round((k * (n - 1)) / inner))
  return [...out].sort((a, b) => a - b)
}

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

/** '2026-12-04' → '4 dic'. Si no es una fecha, devuelve el texto como vino. */
export function dayLabel(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso)
  if (!m) return iso
  const month = MONTHS[Number(m[2]) - 1]
  return month ? `${Number(m[3])} ${month}` : iso
}

/** Variación (%) de la segunda mitad del período contra la primera. null si no hay base para comparar. */
export function delta(values: number[]): number | null {
  if (values.length < 4) return null
  // Dos tramos del mismo largo: con un período impar (7 días) el día del medio no cuenta, así no se sesga la variación.
  const h = Math.floor(values.length / 2)
  const prev = values.slice(0, h).reduce((a, b) => a + b, 0)
  const cur = values.slice(values.length - h).reduce((a, b) => a + b, 0)
  if (prev === 0) return cur === 0 ? 0 : null
  return Math.round(((cur - prev) / prev) * 100)
}

export const sum = (values: number[]): number => values.reduce((a, b) => a + b, 0)

/** Porcentaje entero de `part` sobre `whole`; null si no hay total. */
export function pct(part: number, whole: number): number | null {
  return whole > 0 ? Math.round((part / whole) * 100) : null
}

/** Camino SVG de una línea a partir de puntos ya en píxeles. */
export function linePath(points: ReadonlyArray<readonly [number, number]>): string {
  return points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
}

/** Promedio móvil de `window` días (con menos días al principio). Alisa el ruido diario sin cambiar el largo de la serie. */
export function movingAverage(values: number[], window = 7): number[] {
  const w = Number.isFinite(window) && window >= 1 ? Math.floor(window) : 1
  return values.map((_, i) => {
    const from = Math.max(0, i - w + 1)
    const slice = values.slice(from, i + 1)
    return Math.round((slice.reduce((a, b) => a + b, 0) / slice.length) * 10) / 10
  })
}
