const PORTALS: Record<string, string> = {
  'mercadolibre.com.ar': 'MercadoLibre',
  'mercadolibre.com.mx': 'MercadoLibre',
  'mercadolibre.com': 'MercadoLibre',
  'zonaprop.com.ar': 'Zonaprop',
  'argenprop.com': 'Argenprop',
  'soloduenos.com': 'Solodueños',
  'properati.com': 'Properati',
  'properati.com.ar': 'Properati',
  'remax.com': 'RE/MAX',
  'remax.com.ar': 'RE/MAX',
  'inmobusqueda.com': 'Inmobusqueda',
  'inmobusqueda.com.ar': 'Inmobusqueda',
  'inmuebles24.com': 'Inmuebles24',
  'lamudi.com.mx': 'Lamudi',
  'vivanuncios.com.mx': 'Vivanuncios',
  'propiedades.com': 'Propiedades.com',
}

/** Portales que solo publican avisos de México. */
const MEXICO_ONLY = ['mercadolibre.com.mx', 'inmuebles24.com', 'lamudi.com.mx', 'vivanuncios.com.mx', 'propiedades.com']

export function isMexicoOnlyListing(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase().replace(/\.$/, '')
    return MEXICO_ONLY.some(domain => host === domain || host.endsWith(`.${domain}`))
  } catch { return false }
}

export function listingSourceUrl(value: string): string | undefined {
  try {
    const parsed = new URL(value.trim())
    if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) return
    return parsed.href.length <= 2048 ? parsed.href : undefined
  } catch { return undefined }
}

export function detectListingPortal(url: string): string | null {
  try {
    const host = new URL(url).hostname.toLowerCase().replace(/\.$/, '')
    for (const [domain, portal] of Object.entries(PORTALS)) {
      if (host === domain || host.endsWith(`.${domain}`)) return portal
    }
  } catch { /* puede ser una ficha sin enlace */ }
  return null
}
