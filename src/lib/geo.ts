/**
 * País y moneda de un aviso. Solo Argentina y México; sumar otro país es
 * agregarlo acá y enseñarle sus palabras al lector de texto.
 */

export type MarketCountry = 'AR' | 'MX'
export type MoneyCurrency = 'USD' | 'ARS' | 'MXN'

export const COUNTRY_NAME: Record<MarketCountry, string> = { AR: 'Argentina', MX: 'México' }
export const LOCAL_CURRENCY: Record<MarketCountry, MoneyCurrency> = { AR: 'ARS', MX: 'MXN' }

/** Moneda conocida o nada: una moneda que no se reconoce nunca se convierte en otra. */
export function asCurrency(v: unknown): MoneyCurrency | undefined {
  return v === 'USD' || v === 'ARS' || v === 'MXN' ? v : undefined
}

export function countryFromUrl(url: string): MarketCountry | undefined {
  let host: string
  try { host = new URL(url).hostname.toLowerCase() } catch { return undefined }
  if (host.endsWith('.mx') || /(^|\.)inmuebles24\.com$/.test(host)) return 'MX'
  if (host.endsWith('.ar') || /(^|\.)argenprop\.com$/.test(host)) return 'AR'
  return undefined
}

/** Señales que solo aparecen en avisos de México. */
export function countryFromText(text: string): MarketCountry | undefined {
  return /\bMXN\b|\bM\.?N\.?\s*(?=\$?\s*\d)|pesos mexicanos|rec[aá]maras?\b|\bCDMX\b|ciudad de m[eé]xico|\bguadalajara\b|\bmonterrey\b/i.test(text)
    ? 'MX' : undefined
}

/** Herramientas anteriores que todavía no admiten otra moneda. */
export function legacyCurrencySupported(v: unknown): v is 'USD' | 'ARS' {
  return v === 'USD' || v === 'ARS'
}
