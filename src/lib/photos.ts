/** Fotos de avisos: solo se piden a los servidores de imágenes de los portales que VARA lee. */
const ALLOWED_HOSTS = ['zonaprop.com.ar', 'zonapropcdn.com', 'mercadolibre.com.ar', 'mlstatic.com', 'argenprop.com', 'naventcdn.com', 'inmuebles24.com']

export function safePhotoUrl(raw: unknown): string | null {
  if (typeof raw !== 'string' || raw.length > 2000) return null
  try {
    const u = new URL(raw)
    const host = u.hostname.toLowerCase()
    if (u.protocol !== 'https:' || u.port || u.username || !ALLOWED_HOSTS.some(h => host === h || host.endsWith(`.${h}`))) return null
    return u.toString()
  } catch { return null }
}
