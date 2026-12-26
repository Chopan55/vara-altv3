/**
 * Lectura del texto pegado de un aviso, con reglas y sin IA (sin costo y sin cuenta).
 *
 * Solo devuelve lo que el texto dice: lo que no aparece queda sin dato, no se
 * completa. Si hay varios avisos pegados juntos (la sección "similares" del
 * portal), vale la primera aparición, que es la del aviso principal.
 */

import { isNonSaleAmount, isRentalListing, mainListingText, readListingNumber } from './pastedNumbers'
import type { ScrapedData } from '@/app/api/scrape-property/route'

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

/** Sin tildes y en minúsculas, conservando el largo para no correr posiciones. */
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

const toNumber = readListingNumber

const AMOUNT = String.raw`(\d+(?:[.,]\d+)*)(?!\d|[.,]\d)`
const M2 = String.raw`(?<![\d.,])(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d{1,5}(?:[.,]\d{1,2})?)\s*(?:m2|m²|mts2|mts²|metros(?: cuadrados)?)`

function first(text: string, ...patterns: string[]): number | undefined {
  for (const p of patterns) {
    const m = text.match(new RegExp(p, 'i'))
    if (m) return toNumber(m[1])
  }
  return undefined
}

function findExpenses(t: string): number | undefined {
  return first(t,
    String.raw`expensas\s*:?\s*(?:ars|\$)\s*${AMOUNT}`,
    String.raw`(?:ars|\$)\s*${AMOUNT}\s*(?:de\s+)?expensas`,
  )
}

function findPrice(t: string): { price: number; currency: 'USD' | 'ARS' } | undefined {
  if (isRentalListing(t)) return undefined
  const re = new RegExp(String.raw`(?<![\w$])(?:usd\s*\$?|us\$|u\$s|u\$d|ars\s*\$?|\$)[ \t]*${AMOUNT}`, 'gi')
  for (const line of t.split('\n')) {
    for (const m of line.matchAll(re)) {
      if (isNonSaleAmount(line.slice(0, m.index), line.slice(m.index + m[0].length))) continue
      const currency = /^(usd|us\$|u\$[sd])/i.test(m[0]) ? 'USD' : 'ARS'
      const price = toNumber(m[1])
      if (price && price >= (currency === 'USD' ? 1000 : 1_000_000)) return { price, currency }
    }
  }
  return undefined
}

function findPlace(t: string): { neighborhood: string; city: string } | undefined {
  const hay = plain(t)
  let best: { at: number; neighborhood: string; city: string } | undefined
  for (const [name, city] of PLACES) {
    const re = new RegExp(String.raw`\b${plain(name)}\b(?!\s+(?:al\s+)?\d)`, 'g')
    for (const m of hay.matchAll(re)) {
      // "Avenida Belgrano" o "calle Flores" son calles, no el barrio.
      if (/(?:\bav\.?|\bavenida|\bcalle|\bpasaje)\s+[^,;\n]*$/.test(hay.slice(0, m.index))) continue
      if (!best || m.index < best.at) best = { at: m.index, neighborhood: name, city }
      break
    }
  }
  return best && { neighborhood: best.neighborhood, city: best.city }
}

function findAddress(lines: string[]): string | undefined {
  const line = lines.find(l => l.length < 90 && !/m2|m²|usd|us\$|\$/i.test(l) && (
    /\bal\s+\d{2,5}\b/i.test(l) || /^(?:av\.?|avenida|calle|pasaje)\s.+\d{2,5}/i.test(l)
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

export function parsePastedText(text: string): ScrapedData {
  const t = mainListingText(text.replace(/\u00a0/g, ' '))
  const lines = t.split('\n').map(l => l.trim()).filter(Boolean)
  const price = findPrice(t)
  const coveredM2 = first(t, String.raw`${M2}\s*cub`, String.raw`(?:sup\.?|superficie)\s*cubierta\s*:?\s*${M2}`)
  const totalM2 = first(t, String.raw`${M2}\s*tot`, String.raw`(?:sup\.?|superficie)\s*total\s*:?\s*${M2}`)
    // Un "53 m²" suelto se toma como superficie total solo si el aviso no aclara ninguna.
    ?? (coveredM2 ? undefined : first(t, M2))
  const rooms = first(t, String.raw`\b(\d{1,2})\s*amb(?:iente|\.|\b)`) ?? (/\bmonoambiente\b/i.test(t) ? 1 : undefined)
  // Los portales listan la antigüedad como una línea suelta: "12 años".
  const age = lines.map(l => l.match(/^(\d{1,3}) a[ñn]os(?: de antig[üu]edad)?$/i)?.[1]).find(Boolean)
  const found: ScrapedData = {
    features: age ? [`Antigüedad: ${age} años`] : undefined,
    title: lines[0] && lines[0].length <= 140 ? lines[0] : undefined,
    price: price?.price,
    currency: price?.currency,
    address: findAddress(lines),
    ...findPlace(t),
    propertyType: findType(t),
    coveredM2,
    totalM2,
    rooms,
    bedrooms: first(t, String.raw`\b(\d{1,2})\s*(?:dorm|habitaci)`),
    bathrooms: first(t, String.raw`\b(\d{1,2})\s*ba(?:ñ|n)os?\b`),
    expenses: findExpenses(t),
  }
  const data = Object.fromEntries(Object.entries(found).filter(([, v]) => v !== undefined)) as ScrapedData
  // Un texto sin ningún dato de propiedad no es un aviso.
  if (!data.price && !data.coveredM2 && !data.totalM2 && !data.rooms) return {}
  return { ...data, description: t.slice(0, 4000) }
}
