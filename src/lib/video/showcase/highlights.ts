/**
 * Lo que el propio aviso destaca, para mostrarlo rotulado «según el aviso».
 *
 * Más estricto que `detectAmenities` a propósito: ahí «parque» o «jardín» alcanzan, y un departamento cerca del
 * Jardín Botánico quedaría con jardín propio. Acá una frase negada («sin cochera», «no apto crédito») no cuenta.
 */
/** Sin rótulo fijo se usa la palabra del aviso (luminoso / luminosa). */
const PATTERNS: [RegExp, string | null][] = [
  [/balcon corrido/, 'Balcón corrido'],
  [/balcon(?:es)?(?! corrido| terraza)/, 'Balcón'],
  [/balcon terraza/, 'Balcón terraza'],
  [/terraza (?:propia|privada)/, 'Terraza propia'],
  [/patio (?:propio|privado)/, 'Patio propio'],
  [/jardin (?:propio|privado)|con jardin/, 'Jardín'],
  [/al frente/, 'Al frente'],
  [/vista abierta|vistas abiertas/, 'Vista abierta'],
  [/luminos[oa]/, null],
  [/apto credito/, 'Apto crédito'],
  [/apto profesional/, 'Apto profesional'],
  [/a estrenar/, 'A estrenar'],
  [/reciclad[oa]|refaccionad[oa]/, null],
  [/cocheras?|estacionamiento/, 'Cochera'],
  [/pileta|piscina|alberca/, 'Pileta'],
  [/parrilla/, 'Parrilla'],
  [/quincho/, 'Quincho'],
  [/gimnasio/, 'Gimnasio'],
  [/baulera/, 'Baulera'],
]
const NEGATED = /(?:\bsin|\bno(?: es| tiene| incluye| posee)?|\bni)(?: \w+)?\s*$/
const OPTIONAL = /^\s*(?:opcional|a consultar|no incluid|aparte|en alquiler)/

export const MAX_HIGHLIGHTS = 4

export function listingHighlights(text: string): string[] {
  const t = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\w\s.,;]/g, ' ').replace(/\s+/g, ' ')
  const out: string[] = []
  for (const [re, label] of PATTERNS) {
    const all = [...t.matchAll(new RegExp(`\\b(?:${re.source})`, 'g'))]
    if (all.length === 0) continue
    // Si el aviso lo niega en algún lado, ante la duda no se afirma.
    const denied = all.some(m => NEGATED.test(t.slice(0, m.index)) || OPTIONAL.test(t.slice(m.index + m[0].length)))
    if (!denied) out.push(label ?? all[0][0][0].toUpperCase() + all[0][0].slice(1))
  }
  if (out.includes('Balcón corrido') || out.includes('Balcón terraza')) return out.filter(l => l !== 'Balcón').slice(0, MAX_HIGHLIGHTS)
  return out.slice(0, MAX_HIGHLIGHTS)
}
