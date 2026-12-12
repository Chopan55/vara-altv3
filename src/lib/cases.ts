import { EXAMPLES, exampleLocation, formatCopiedAt, type Example } from '@/data/exampleListing'

/**
 * Casos reales de la portada como páginas fijas (/casos/palermo, …). Los datos salen del
 * texto copiado de cada aviso: no se inventa nada, y si un dato no está, no se muestra.
 */
export const CASE_IDS = EXAMPLES.map(e => e.id)

export const caseById = (id: string): Example | null => EXAMPLES.find(e => e.id === id) ?? null

export const casePath = (id: string) => `/casos/${id}`

/** Datos visibles de un aviso copiado: dirección, precio, expensas o mantenimiento, metros y ambientes. */
export function listingFacts(text: string) {
  const lines = text.split('\n')
  const address = lines[0]?.replace(/^.*?en venta en /i, '').replace(/\.$/, '') ?? ''
  const price = text.match(/(USD|MXN) [\d.,]+/)?.[0] ?? null
  const fee = text.match(/(Expensas|Mantenimiento) (\$|MXN) [\d.,]+/)?.[0] ?? null
  const size = text.match(/(\d+) m² (totales|construidos)/)?.[0] ?? null
  const rooms = text.match(/(\d+) (ambientes|recámaras)/)?.[0] ?? null
  return { address, price, fee, size, rooms }
}

export function caseSummary(e: Example) {
  const facts = listingFacts(e.text)
  const loc = exampleLocation(e.text)
  const country = e.id === 'cdmx' ? 'México' : 'Argentina'
  return {
    ...facts,
    country,
    place: [loc.neighborhood, loc.city].filter(Boolean).join(', '),
    copied: formatCopiedAt(e.copiedAt),
    comparables: e.comparables.map(c => ({ url: c.url, ...listingFacts(c.text) })),
  }
}
