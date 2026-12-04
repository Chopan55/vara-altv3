/**
 * Tipos de la base de conocimiento de VARA. Viven aparte para que los archivos de contenido
 * (src/data/knowledge/*.ts) los importen sin dependencia circular con knowledge.ts.
 */
export type Audience = 'BUY' | 'SELL' | 'BOTH'

export type KnowledgeCountry = 'AR' | 'MX'

export type KnowledgeStage =
  | 'Reserva'
  | 'Documentación del vendedor'
  | 'Documentación del comprador'
  | 'Estudio de títulos y certificaciones'
  | 'Boleto de compraventa'
  | 'Escrituración'
  // México
  | 'Apartado'
  | 'Certificados y avalúo'
  | 'Promesa de compraventa'
  | 'Firma ante notario'

/**
 * Tipo de ficha:
 *  - process:   guía del proceso de compraventa (se muestra en /guia y alimenta al asistente).
 *  - product:   qué es cada función de VARA, para qué sirve, cuándo ofrecerla y cómo usarla (solo asistente).
 *  - risk:      problemas legales y prácticos de una operación y cómo prevenirlos (solo asistente).
 *  - architect: cómo leer y analizar una propiedad como arquitecto (solo asistente).
 *  - decor:     decoración, mejoras y puesta en escena de una propiedad (solo asistente).
 */
export type KnowledgeKind = 'process' | 'product' | 'risk' | 'architect' | 'decor'

/** Qué tan firme es el dato. «baja» = orientativo: siempre se confirma con el profesional. */
export type Confidence = 'alta' | 'media' | 'baja'

export interface KnowledgeEntry {
  id: string
  title: string
  /** Palabras con las que se busca esta entrada. En minúscula y sin tildes. */
  terms: string[]
  audience: Audience
  /** País al que aplica. Sin valor: Argentina (el contenido original). */
  country?: KnowledgeCountry
  stage?: KnowledgeStage
  summary: string
  body: string
  watchOut?: string[]

  /** Tipo de ficha. Sin valor: 'process'. */
  kind?: KnowledgeKind
  /** Solo para el asistente: no aparece en la guía pública (/guia). Obligatorio en todo lo que no sea 'process'. */
  botOnly?: boolean
  /** Norma u organismo en que se apoya (obligatorio en 'risk'). Ej.: «Código Civil y Comercial, art. 470». */
  sources?: string[]
  confidence?: Confidence
  /** Con quién se confirma: escribano, abogado, agrimensor, arquitecto, contador, martillero… */
  confirmWith?: string[]
  /** Última revisión (AAAA-MM-DD). */
  reviewed?: string

  // Solo 'product'
  /** Situaciones en que conviene ofrecerla. */
  offerWhen?: string[]
  /** Qué gana la persona. */
  benefit?: string
  /** Cómo se usa, con los nombres exactos de las secciones y botones. */
  howTo?: string
  /** Pantalla de VARA (ruta interna que existe). */
  href?: string
}
