/**
 * Confeti corto al terminar el recorrido. Se carga recién cuando hace falta y no se muestra
 * si la persona pidió menos movimiento. Es decorativo: no cambia ni anuncia nada por sí solo.
 */
export async function celebrate(): Promise<void> {
  try {
    if (typeof window === 'undefined') return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const { default: confetti } = await import('canvas-confetti')
    const colors = ['#5b5ceb', '#6e6fed', '#8a8cf0', '#10b981', '#f59e0b']
    const base = { colors, disableForReducedMotion: true, zIndex: 10001, ticks: 220 }
    confetti({ ...base, particleCount: 90, spread: 70, origin: { x: 0.5, y: 0.75 } })
    setTimeout(() => confetti({ ...base, particleCount: 50, angle: 60, spread: 60, origin: { x: 0, y: 0.8 } }), 180)
    setTimeout(() => confetti({ ...base, particleCount: 50, angle: 120, spread: 60, origin: { x: 1, y: 0.8 } }), 180)
  } catch { /* el confeti nunca debe romper el recorrido */ }
}
