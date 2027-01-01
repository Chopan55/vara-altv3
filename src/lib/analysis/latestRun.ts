/** Cada llamada abre un turno nuevo y devuelve cómo preguntar si sigue siendo el último. */
export function latestRun(): () => () => boolean {
  let current = 0
  return () => {
    const mine = ++current
    return () => mine === current
  }
}
