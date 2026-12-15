import { findSurfaces, parseListingText } from '@/lib/scrape/parseText'

/** Some screenshot fonts make ² look like punctuation to the recognizer. Require an area label. */
export function listingCaptureFacts(text: string, mx = false) {
  const normalized = text.replace(
    /(\d[\d.,]*[ \t]*)m[ \t]*[?*°][ \t]+(?=totales?\b|tot\.|cubiert[oa]s?\b|cub(?:ie)?\.|construid[oa]s?\b|de terreno\b|de lote\b)/gi,
    '$1m² ',
  ).replace(/(m[²2][ \t]*)tot\./gi, '$1totales')
    .replace(/(m[²2][ \t]*)cub(?:ie)?\./gi, '$1cubiertos')
  const data = parseListingText(normalized, { mx: mx || /\bMXN\b/i.test(normalized) })
  // El encabezado puede mostrar m² cubiertos sin etiqueta. Prioriza el total explícito de la ficha.
  const declaredTotal = findSurfaces(normalized).find(s => s.kind === 'total' && /\btotales?\b/i.test(s.raw))
  if (declaredTotal) data.totalM2 = declaredTotal.m2
  // A bare $ is ambiguous when the capture does not identify the country.
  if (data.currency === 'ARS' && !/\bARS\b/i.test(normalized)) delete data.currency
  if (data.currency === 'MXN' && !/\b(?:MXN|MN)\b/i.test(normalized)) delete data.currency
  return data
}
