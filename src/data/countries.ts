import { guideBySlug, type Guide } from '@/data/guides'

/**
 * Portadas por país (/ar y /mx). Cada una con su tratamiento (vos en Argentina, tú en México),
 * su vocabulario y sus costos, para que no sean copias de la portada general.
 * Los costos salen de las guías (mismas fuentes oficiales): no hay cifras sin fuente.
 */
export type CountryCode = 'AR' | 'MX'

export type CountryLandingData = {
  code: CountryCode
  path: '/ar' | '/mx'
  name: string
  locale: 'es_AR' | 'es_MX'
  title: string
  description: string
  h1: string
  lead: string
  /** Respuesta directa: qué es VARA en este país, en una oración que se entiende sola. */
  answer: string
  costsTitle: string
  costsGuide: string
  sellTitle: string
  sell: string[]
  professional: string
  cases: string[]
  guides: string[]
  cta: string
  analyzeHint: string
  otherCountry: { path: string; label: string }
}

export const COUNTRY_LANDINGS: Record<CountryCode, CountryLandingData> = {
  AR: {
    code: 'AR',
    path: '/ar',
    name: 'Argentina',
    locale: 'es_AR',
    title: 'Comprar o vender una propiedad sin inmobiliaria en Argentina | VARA',
    description: 'Comprá o vendé tu casa o departamento en Argentina sin inmobiliaria: costo total con escritura y sellos según la provincia, precio frente a avisos parecidos y checklist para el escribano.',
    h1: 'Comprá o vendé tu propiedad sin inmobiliaria en Argentina',
    lead: 'Para CABA, Provincia de Buenos Aires y el resto del país: costo total en dólares y pesos, documentos y la consulta para tu escribano.',
    answer: 'VARA te ayuda a comprar o vender una casa o un departamento en Argentina sin inmobiliaria y sin pagar comisión inmobiliaria: calcula el costo total con escritura e impuesto de sellos según la provincia, compara el precio con avisos parecidos y arma el checklist para el escribano.',
    costsTitle: 'Qué cuesta comprar en Argentina además del precio',
    costsGuide: 'costo-total-de-comprar-una-propiedad',
    sellTitle: 'Si vendés de dueño directo',
    sell: [
      'Estimá cuánto vale tu casa o departamento comparando con avisos parecidos de la zona (VARA no hace tasaciones formales).',
      'Prepará la descripción y los datos del aviso, y elegí vos dónde publicarlo.',
      'Juntá los documentos que va a pedir el escribano del comprador: título de propiedad, planos aprobados y libre deuda de impuestos, servicios y expensas.',
      'Negociá directo con quien compra y acordá la seña por escrito, con el escribano.',
    ],
    professional: 'La escritura la hace un escribano público. VARA te prepara las preguntas y los documentos, pero no reemplaza al escribano ni al abogado.',
    cases: ['palermo', 'vicente-lopez'],
    guides: ['costo-total-de-comprar-una-propiedad', 'que-documentos-pedir-al-comprar-una-casa', 'vender-sin-inmobiliaria', 'inmobiliaria-o-vender-por-tu-cuenta', 'cuanto-vale-mi-casa', 'que-mirar-en-una-visita'],
    cta: 'Analizá un aviso gratis',
    analyzeHint: 'Pegá el link del aviso o cargá los datos. Sin cuenta.',
    otherCountry: { path: '/mx', label: '¿Estás en México? Ver VARA México' },
  },
  MX: {
    code: 'MX',
    path: '/mx',
    name: 'México',
    locale: 'es_MX',
    title: 'Comprar o vender casa sin inmobiliaria en México | VARA',
    description: 'Compra o vende tu casa o departamento en México sin inmobiliaria: costo total con ISAI y gastos notariales según el estado, precio frente a avisos parecidos y checklist para el notario.',
    h1: 'Compra o vende tu casa sin inmobiliaria en México',
    lead: 'Para la CDMX y el resto del país: costo total en pesos mexicanos, documentos y la consulta para tu notario.',
    answer: 'VARA te ayuda a comprar o vender una casa o un departamento en México sin inmobiliaria y sin pagar comisión inmobiliaria: calcula el costo total con ISAI y gastos notariales según el estado, compara el precio con avisos parecidos y arma el checklist para el notario.',
    costsTitle: 'Qué cuesta comprar en México además del precio',
    costsGuide: 'gastos-notariales-mexico',
    sellTitle: 'Si vendes por tu cuenta',
    sell: [
      'Estima cuánto vale tu casa o departamento comparando con avisos parecidos de la zona (VARA no hace avalúos formales).',
      'Prepara la descripción y los datos del anuncio, y elige tú dónde publicarlo.',
      'Reúne los documentos que pedirá el notario: escritura, predial y agua al corriente, y constancia de no adeudo de mantenimiento si es condominio.',
      'Consulta con el notario si te corresponde la exención de ISR por venta de casa habitación.',
    ],
    professional: 'La escritura la hace un notario público. VARA te prepara las preguntas y los documentos, pero no reemplaza al notario ni al abogado.',
    cases: ['cdmx'],
    guides: ['gastos-notariales-mexico', 'comprar-departamento-sin-inmobiliaria-cdmx', 'vender-sin-inmobiliaria', 'inmobiliaria-o-vender-por-tu-cuenta', 'cuanto-vale-mi-casa', 'que-mirar-en-una-visita'],
    cta: 'Analiza un anuncio gratis',
    analyzeHint: 'Pega el link del anuncio o carga los datos. Sin cuenta.',
    otherCountry: { path: '/ar', label: '¿Estás en Argentina? Ver VARA Argentina' },
  },
}

/** Lista de costos del país: la primera lista de la guía de costos (misma fuente). */
export function countryCosts(c: CountryLandingData): { items: string[]; guide: Guide } {
  const guide = guideBySlug(c.costsGuide)
  if (!guide) throw new Error(`Falta la guía ${c.costsGuide}`)
  const items = guide.sections.find(s => s.list)?.list ?? []
  return { items, guide }
}

export function countryGuides(c: CountryLandingData): Guide[] {
  return c.guides.map(s => guideBySlug(s)).filter((g): g is Guide => g !== null)
}
