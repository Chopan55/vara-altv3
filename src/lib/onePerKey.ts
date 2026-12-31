/** Mientras una tarea para la misma clave está en curso, las llamadas nuevas esperan esa en vez de repetirla. */
export function onePerKey<K extends object, V>() {
  const running = new WeakMap<K, Promise<V>>()
  return (key: K, task: () => Promise<V>): Promise<V> => {
    const current = running.get(key)
    if (current) return current
    const next = task().finally(() => running.delete(key))
    running.set(key, next)
    return next
  }
}
