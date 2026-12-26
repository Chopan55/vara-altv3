/**
 * Lectura del texto pegado de un aviso, con reglas y sin IA (sin costo y sin cuenta).
 *
 * Solo devuelve lo que el texto dice: lo que no aparece queda sin dato, no se
 * completa. Si hay varios avisos pegados juntos (la sección "similares" del
 * portal), vale la primera aparición, que es la del aviso principal.
 */

import { isNonSaleAmount, isRentalListing, mainListingText, readListingNumber } from './pastedNumbers'
import type { ScrapedData } from '@/app/api/scrape-property/route'
import { LOCAL_CURRENCY, countryFromText, type MarketCountry, type MoneyCurrency } from '@/lib/geo'

/** Barrios de CABA y zonas de GBA Norte. El valor es la ciudad. */
const PLACES: [string, string][] = [
  ...[
    'Agronomía', 'Almagro', 'Balvanera', 'Barracas', 'Belgrano', 'Boedo', 'Caballito', 'Chacarita', 'Coghlan',
    'Colegiales', 'Constitución', 'Flores', 'Floresta', 'La Boca', 'La Paternal', 'Liniers', 'Mataderos',
    'Monserrat', 'Monte Castro', 'Nueva Pompeya', 'Núñez', 'Palermo', 'Parque Avellaneda', 'Parque Chacabuco',
    'Parque Chas', 'Parque Patricios', 'Puerto Madero', 'Recoleta', 'Retiro', 'Saavedra', 'San Cristóbal',
    'San Nicolás', 'San Telmo', 'Vélez Sarsfield', 'Versalles', 'Villa Crespo', 'Villa del Parque', 'Villa Devoto',
    'Villa General Mitre', 'Villa Lugano', 'Villa Luro', 'Villa Ortúzar', 'Villa Pueyrredón', 'Villa Real',
    'Villa Riachuelo', 'Villa Santa Rita', 'Villa Soldati', 'Villa Urquiza',
  ].map((n): [string, string] => [n, 'CABA']),
  ...['Pilar', 'Escobar', 'Tigre', 'San Isidro', 'Vicente López', 'San Fernando', 'Nordelta']
    .map((n): [string, string] => [n, n]),
]

/** Alcaldías de CDMX, colonias muy buscadas y ciudades grandes. Las demás se leen como "Col. X". */
const PLACES_MX: [string, string][] = [
  ...[
    'Álvaro Obregón', 'Azcapotzalco', 'Benito Juárez', 'Coyoacán', 'Cuajimalpa', 'Cuauhtémoc', 'Gustavo A. Madero',
    'Iztacalco', 'Iztapalapa', 'Magdalena Contreras', 'Miguel Hidalgo', 'Milpa Alta', 'Tláhuac', 'Tlalpan',
    'Venustiano Carranza', 'Xochimilco', 'Condesa', 'Roma Norte', 'Roma Sur', 'Polanco', 'Del Valle', 'Narvarte',
    'Nápoles', 'Santa Fe', 'Lomas de Chapultepec',
  ].map((n): [string, string] => [n, 'Ciudad de México']),
  ...['Guadalajara', 'Zapopan', 'Monterrey', 'San Pedro Garza García', 'Querétaro', 'Puebla', 'Mérida']
    .map((n): [string, string] => [n, n]),
]

/** Sin tildes y en minúsculas, conservando el largo para no correr posiciones. */
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** En México la coma separa miles y el punto, decimales; en Argentina es al revés. */
const toNumber = readListingNumber
const AMOUNT = String.raw`(\d+(?:[.,]\d+)*)(?!\d|[.,]\d)`
const M2_UNIT = String.raw`\s*(?:m2|m²|mts2|mts²|metros(?: cuadrados)?)`
const M2S: Record<MarketCountry, string> = {
  AR: String.raw`(?<![\d.,])(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d{1,5}(?:[.,]\d{1,2})?)` + M2_UNIT,
  MX: String.raw`(?<![\d.,])(\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d{1,5}(?:\.\d{1,2})?)` + M2_UNIT,
}

function first(text: string, country: MarketCountry, ...patterns: string[]): number | undefined {
  for (const p of patterns) {
    const m = text.match(new RegExp(p, 'i'))
    if (m) return toNumber(m[1], country)
  }
  return undefined
}

/** Cómo se llaman los gastos del edificio y el alquiler en cada país. */
const FEES: Record<MarketCountry, string> = { AR: 'expensas', MX: '(?:cuota de )?mantenimiento' }
const SIGN: Record<MarketCountry, string> = { AR: String.raw`(?:ars|\$)`, MX: String.raw`(?:mxn\s*\$?|mn\s*\$?|\$)` }

function findExpenses(t: string, c: MarketCountry): number | undefined {
  return first(t, c,
    String.raw`${FEES[c]}\s*(?:mensual)?\s*(?:de\s+)?\s*:?\s*${SIGN[c]}\s*${AMOUNT}`,
    String.raw`${SIGN[c]}\s*${AMOUNT}\s*(?:mxn\s*)?(?:de\s+)?${FEES[c]}`,
  )
}

function findPrice(t: string, c: MarketCountry): { price: number; currency: MoneyCurrency } | undefined {
  if (isRentalListing(t)) return undefined
  const re = new RegExp(String.raw`(?<![\w$])(?:usd[ \t]*\$?|us\$|u\$s|u\$d|ars[ \t]*\$?|mxn[ \t]*\$?|m\.?n\.?[ \t]*\$?|\$)[ \t]*${AMOUNT}(?:[ \t]+(USD|ARS|MXN|MN)\b)?`, 'gi')
  for (const line of t.split('\n')) {
    for (const m of line.matchAll(re)) {
      if (isNonSaleAmount(line.slice(0, m.index), line.slice(m.index + m[0].length))) continue
      const currency: MoneyCurrency = /^(usd|us\$|u\$[sd])/i.test(m[0]) || m[2]?.toUpperCase() === 'USD' ? 'USD'
        : /^ars/i.test(m[0]) || m[2]?.toUpperCase() === 'ARS' ? 'ARS'
        : /^(mxn|m\.?n)/i.test(m[0]) || /^(MXN|MN)$/i.test(m[2] ?? '') ? 'MXN' : LOCAL_CURRENCY[c]
      const price = toNumber(m[1], c)
      if (price && price >= (currency === 'USD' ? 1000 : currency === 'MXN' ? 100_000 : 1_000_000)) return { price, currency }
    }
  }
  return undefined
}

function findPlace(t: string, c: MarketCountry): { neighborhood?: string; city?: string } | undefined {
  const hay = plain(t)
  const found: { at: number; neighborhood: string; city: string }[] = []
  for (const [name, city] of c === 'MX' ? PLACES_MX : PLACES) {
    const re = new RegExp(String.raw`\b${plain(name)}\b(?!\s+(?:al\s+)?\d)`, 'g')
    for (const m of hay.matchAll(re)) {
      // "Avenida Belgrano" o "calle Flores" son calles, no el barrio.
      if (/(?:\bav\.?|\bavenida|\bcalle|\bpasaje|\bcalzada)\s+[^,;\n]*$/.test(hay.slice(0, m.index))) continue
      found.push({ at: m.index, neighborhood: name, city })
      break
    }
  }
  found.sort((a, b) => a.at - b.at)
  if (c !== 'MX') return found[0] && { neighborhood: found[0].neighborhood, city: found[0].city }
  // En México una ciudad ("Guadalajara") no es un barrio: cede ante la colonia o alcaldía.
  const area = found.find(f => f.neighborhood !== f.city)
  const city = area?.city ?? found[0]?.city
  const colonia = t.match(/\b(?:[Cc]ol\.|[Cc]olonia)\s+([A-ZÁÉÍÓÚÑ0-9][\wáéíóúñ]*(?:[ \t]+(?:de[ \t]+|del[ \t]+|la[ \t]+)?[A-ZÁÉÍÓÚÑ0-9][\wáéíóúñ]*){0,3})/)
  // Formato de Inmuebles24: calle, colonia, alcaldía.
  const addressParts = t.split('\n').map(l => l.split(',').map(x => x.trim()))
    .find(parts => parts.length >= 3 && PLACES_MX.some(([name]) => plain(name) === plain(parts[parts.length - 1])))
  const neighborhood = colonia?.[1] ?? addressParts?.[addressParts.length - 2] ?? area?.neighborhood
  const addressCity = addressParts && PLACES_MX.find(([name]) => plain(name) === plain(addressParts[addressParts.length - 1]))?.[1]
  const resolvedCity = addressCity ?? city
  return neighborhood || resolvedCity ? { ...(neighborhood ? { neighborhood } : {}), ...(resolvedCity ? { city: resolvedCity } : {}) } : undefined
}

function findAddress(lines: string[]): string | undefined {
  const line = lines.find(l => l.length < 90 && !/m2|m²|usd|us\$|\$/i.test(l) && (
    /\bal\s+\d{2,5}\b/i.test(l) || /^(?:av\.?|avenida|calle|pasaje|calzada)\s.+\d{1,5}/i.test(l)
  ))
  return line?.split(',')[0].trim()
}

function findType(t: string): string | undefined {
  const m = plain(t).match(/\b(departamento|depto|dpto|monoambiente|ph|casa|terreno|lote)\b/)
  if (!m) return undefined
  if (m[1] === 'ph') return 'PH'
  if (m[1] === 'casa') return 'Casa'
  if (m[1] === 'terreno' || m[1] === 'lote') return 'Terreno'
  return 'Departamento'
}

export function parsePastedText(text: string, hint?: MarketCountry): ScrapedData {
  const t = mainListingText(text.replace(/\u00a0/g, ' '))
  const lines = t.split('\n').map(l => l.trim()).filter(Boolean)
  const country = hint ?? countryFromText(t) ?? 'AR'
  const M2 = M2S[country]
  const num = (...patterns: string[]) => first(t, country, ...patterns)
  const price = findPrice(t, country)
  const coveredM2 = num(String.raw`${M2}\s*(?:cub|(?:de\s+)?constr)`, String.raw`(?:sup\.?|superficie)\s*(?:cubierta|construida|de construcci[oó]n)\s*:?\s*${M2}`)
  const totalM2 = num(String.raw`${M2}\s*(?:tot|(?:de\s+)?(?:terreno|lote))`, String.raw`(?:(?:sup\.?|superficie)\s*(?:total|de terreno)|terreno)\s*:?\s*${M2}`)
    // Un "53 m²" suelto se toma como superficie total solo si el aviso no aclara ninguna.
    ?? (coveredM2 ? undefined : num(M2))
  const rooms = num(String.raw`\b(\d{1,2})\s*amb(?:iente|\.|\b)`) ?? (/\bmonoambiente\b/i.test(t) ? 1 : undefined)
  // Los portales listan la antigüedad como una línea suelta: "12 años".
  const age = lines.map(l => l.match(/^(\d{1,3}) a[ñn]os(?: de antig[üu]edad)?$/i)?.[1]).find(Boolean)
  const found: ScrapedData = {
    features: age ? [`Antigüedad: ${age} años`] : undefined,
    title: lines[0] && lines[0].length <= 140 ? lines[0] : undefined,
    price: price?.price,
    currency: price?.currency,
    address: findAddress(lines),
    ...findPlace(t, country),
    propertyType: findType(t),
    coveredM2,
    totalM2,
    rooms,
    bedrooms: num(String.raw`\b(\d{1,2})\s*(?:dorm|habitaci|rec[aá]mara|rec\.)`),
    bathrooms: num(String.raw`\b(\d{1,2})\s*ba(?:ñ|n)os?\b`),
    expenses: findExpenses(t, country),
  }
  const data = Object.fromEntries(Object.entries(found).filter(([, v]) => v !== undefined)) as ScrapedData
  // Un texto sin ningún dato de propiedad no es un aviso.
  if (!data.price && !data.coveredM2 && !data.totalM2 && !data.rooms) return {}
  return { ...data, country, description: t.slice(0, 4000) }
}
