import { parseListingText } from '@/lib/scrape/parseText'

/** Some screenshot fonts make ² look like punctuation to the recognizer. Require an area label. */
export function listingCaptureFacts(text: string, mx = false) {
  const normalized = text.replace(
    /(\d[\d.,]*[ \t]*)m[ \t]*[?*°][ \t]+(?=totales?\b|tot\.|cubiert[oa]s?\b|cub(?:ie)?\.|construid[oa]s?\b|de terreno\b|de lote\b)/gi,
    '$1m² ',
  )
  const data = parseListingText(normalized, { mx: mx || /\bMXN\b/i.test(normalized) })
  // A bare $ is ambiguous when the capture does not identify the country.
  if (data.currency === 'ARS' && !/\bARS\b/i.test(normalized)) delete data.currency
  if (data.currency === 'MXN' && !/\b(?:MXN|MN)\b/i.test(normalized)) delete data.currency
  return data
}
