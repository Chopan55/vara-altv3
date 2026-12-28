import type { ScrapedData } from '@/app/api/scrape-property/route'
import { withoutBrowserFrame } from '@/lib/scrape/browserFrame'
import { knownPlace, placeFromListingUrl } from '@/lib/scrape/knownPlaces'
import { locationFromTitle, placeFromCapture } from '@/lib/scrape/locationFromTitle'
import { parseListingText } from '@/lib/scrape/parseText'

/** Separa el texto de una captura del de la siguiente. */
export const CAPTURE_BREAK = '\n\f\n'

/** Título del bloque de avisos ajenos que los portales ponen debajo de la ficha. */
const OTHER_LISTINGS = /^[^\p{L}\n]*(?:(?:publicaciones|propiedades|avisos|inmuebles|anuncios)\s+(?:similares|relacionad[oa]s|promocionad[oa]s|recomendad[oa]s|destacad[oa]s)|tambi[eé]n te puede interesar|te puede interesar|quienes vieron est)/imu

/** «Departamento en venta» encabeza cualquier aviso: sirve más la línea siguiente. */
const GENERIC_TITLE = /^(?:casa|departamento|depto|ph|terreno|lote|local|oficina|quinta)s?\s+en\s+(?:venta|alquiler)\s*(?:$|[|+·-]|publicado)/i
const PROPERTY_WORD = /\b(?:casa|casaquinta|chalet|departamento|depto|dpto|ph|d[uú]plex|tr[ií]plex|loft|monoambiente|semipiso|piso|torre|terreno|lote|local|oficina|cochera|quinta|ambientes?|amb|dormitorios?|dorm)\b/i
/** Pestañas, menús, buscadores y caminos de la página nombran propiedades pero no son el título. */
const NOT_TITLE = /[>›»]|^\W*\(\d+\)|puede[ns]? interesar|publicado|buscar|categor[ií]as|publicaciones|volver al listado|resultados/i
const FACTS_LINE = /^\W*\d+\s*(?:m[²2]|amb|dorm|baño)|\|/i

/** El título del aviso: la primera línea que habla de una propiedad. Si sigue en el renglón de abajo, se completa. */
function captureTitle(text: string): string | undefined {
  const lines = text.split('\n').map(line => line.trim()).filter(Boolean)
  const at = lines.findIndex(line => line.length >= 8 && line.length <= 140 && PROPERTY_WORD.test(line)
    && ![GENERIC_TITLE, NOT_TITLE].some(pattern => pattern.test(line)) && !/(?:USD|U\$S|US\$|\$)\s*\d/i.test(line)
    && !(FACTS_LINE.test(line) && !/\b(?:con|en|al)\b/i.test(line)))
  if (at < 0) return
  const next = lines[at + 1] ?? ''
  const cut = /\b(?:con|en|y|e|de|del|al|a|la|el|sin|para)$/i.test(lines[at]) && /^\p{L}/u.test(next) && next.length <= 60 && !/\$/.test(next)
  return `${lines[at]}${cut ? ` ${next}` : ''}`.replace(/^[^\p{L}\d¡¿]+|[^\p{L}\d.!)²]+$/gu, '').slice(0, 140)
}

const hasFacts = (data: ScrapedData) => data.price !== undefined || data.totalM2 !== undefined || data.coveredM2 !== undefined

/** Some screenshot fonts make ² look like punctuation to the recognizer. Require an area label. */
function readUnits(text: string) {
  return text.replace(
    /(\d[\d.,]*[ \t]*)m[ \t]*[?*°][ \t]+(?=totales?\b|tot\.|cubiert[oa]s?\b|cub(?:ie)?\.|construid[oa]s?\b|de terreno\b|de lote\b)/gi,
    '$1m² ',
  ).replace(
    // Fila de ficha técnica: «Superficie cubierta — 58 m?»
    /(superficie[ \t]+(?:total|cubierta|construida|(?:del?[ \t]+)?(?:terreno|lote)))[^\d\n]*(\d[\d.,]*)[ \t]*m[²2?*°]/gi,
    '$1: $2 m²',
  )
}

/** Saca los avisos ajenos: con lo del aviso ya leído, todo lo que sigue a su título es de otras propiedades. */
function ownPages(pages: string[], mx: boolean): string[] {
  const own: string[] = []
  for (const page of pages) {
    const at = page.search(OTHER_LISTINGS)
    if (at >= 0) {
      const before = [...own, page.slice(0, at)]
      if (hasFacts(parseListingText(before.join('\n'), { mx }))) return before
    }
    own.push(page)
  }
  return own
}

export function listingCaptureFacts(text: string, mx = false, url?: string) {
  const normalized = readUnits(text).split('\f').map(withoutBrowserFrame).join('\f')
  const isMx = mx || /\bMXN\b/i.test(normalized)
  const pages = ownPages(normalized.split('\f'), isMx)
  const own = pages.join('\n')
  const data = parseListingText(own, { mx: isMx })
  // El precio es el de la primera captura que lo muestra: las de más abajo pueden traer montos de otra cosa.
  const priced = pages.map(page => parseListingText(page, { mx: isMx })).find(page => page.price !== undefined)
  if (priced) { data.price = priced.price; data.currency = priced.currency }
  // A bare $ is ambiguous when the capture does not identify the country.
  if (data.currency === 'ARS' && !/\bARS\b/i.test(own)) delete data.currency
  if (data.currency === 'MXN' && !/\b(?:MXN|MN)\b/i.test(own)) delete data.currency
  const title = captureTitle(own)
  if (title) data.title = title
  else if (data.title && (GENERIC_TITLE.test(data.title) || NOT_TITLE.test(data.title))) delete data.title
  const inTitle = locationFromTitle(data.title)
  const where = inTitle.neighborhood && inTitle.city
    ? `${inTitle.neighborhood}, ${inTitle.city}`
    : placeFromCapture(own) ?? knownPlace(data.title ?? '') ?? placeFromListingUrl(url)
  return { ...data, ...(where ? { where } : {}) }
}
