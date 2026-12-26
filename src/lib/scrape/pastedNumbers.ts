// Número explícito: no recortar prefijos ni borrar separadores arbitrariamente.
export function readListingNumber(raw: string, country: 'AR' | 'MX' = 'AR'): number | undefined {
  const s = raw.trim()
  const group = country === 'MX' ? ',' : '.'
  const decimal = country === 'MX' ? '.' : ','
  const g = group === '.' ? '\\.' : group
  const d = decimal === '.' ? '\\.' : decimal
  let normalized: string
  if (new RegExp('^\\d{1,3}(?:' + g + '\\d{3})+(?:' + d + '\\d{1,2})?$').test(s)) {
    normalized = s.split(group).join('').replace(decimal, '.')
  } else if (/^\d+(?:[.,]\d{1,2})?$/.test(s)) {
    normalized = s.replace(',', '.')
  } else return undefined
  const n = Number(normalized)
  return Number.isFinite(n) && n > 0 ? n : undefined
}

// Cortar antes de extraer cualquier campo, también antes de enviar a la IA.
export function mainListingText(text: string): string {
  return text.split(/^\s*(?:(?:otras?\s+)?(?:propiedades|avisos|anuncios|publicaciones|inmuebles)\s+(?:similares|relacionad[oa]s|recomendad[oa]s)|tambi[eé]n te puede interesar|te puede interesar|ver(?: m[aá]s)? propiedades similares)\b/im)[0].trim()
}

export function isNonSaleAmount(before: string, after: string): boolean {
  // Solo el renglón del monto (el siguiente puede ser otro campo).
  return /(?:expensas|mantenimiento|alquiler|renta|cuota|anticipo|dep[oó]sito|comisi[oó]n|precio por m[²2])\s*(?:de\s+)?[:+]?\s*$/i.test(before)
    || /^\s*(?:de\s+)?(?:expensas|mantenimiento|alquiler|renta|por mes|mensual|al mes|\/mes|por m[²2])\b/i.test(after)
}

export function isRentalListing(text: string): boolean {
  const header = text.split('\n').filter(l => l.trim()).slice(0, 3).join(' ')
  return /\b(?:alquiler|renta)\b/i.test(header) && !/\bventa\b/i.test(header)
}
