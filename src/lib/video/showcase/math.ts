export const clamp01 = (x: number) => Math.max(0, Math.min(1, x))
export const smooth = (x: number) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10) }
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3)
export const expoOut = (x: number) => (x >= 1 ? 1 : x <= 0 ? 0 : 1 - Math.pow(2, -9 * x))
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k
/** Golpe que decae desde el instante `at`. */
export const hit = (t: number, at: number, fall = 6) => (t < at ? 0 : Math.exp(-(t - at) * fall))

/** Azar con semilla: el mismo análisis da siempre el mismo video. */
export function seeded(seed: number) {
  let s = seed >>> 0
  return () => { s = (s + 0x6d2b79f5) | 0; let r = Math.imul(s ^ (s >>> 15), 1 | s); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296 }
}
