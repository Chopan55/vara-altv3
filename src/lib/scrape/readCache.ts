/** Memoria corta de avisos ya leídos. Es por instancia del servidor: ahorra relecturas, no las garantiza. */
export function createReadCache<T>(ttlMs: number, max: number) {
  const items = new Map<string, { value: T; expiresAt: number }>()
  return {
    get(key: string, now: number = Date.now()): T | undefined {
      const hit = items.get(key)
      if (!hit) return undefined
      if (hit.expiresAt > now) return hit.value
      items.delete(key)
      return undefined
    },
    set(key: string, value: T, now: number = Date.now()): void {
      items.delete(key)
      items.set(key, { value, expiresAt: now + ttlMs })
      if (items.size > max) items.delete(items.keys().next().value as string)
    },
  }
}
