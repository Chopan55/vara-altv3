/**
 * Qué material de VARA recibe el chat en cada turno.
 *
 * Antes se buscaba solo con el último mensaje y solo por palabras clave. Eso fallaba en el caso más riesgoso
 * (dos hermanas que heredaron, una con embargo, y una reserva ofrecida): no entraba ninguna ficha de sucesión,
 * y si el embargo se había contado un mensaje antes, en la pregunta «¿aceptamos la reserva?» solo entraba la
 * ficha de seña (auditoría VARA Brain, hallazgos ADV-XX-0002 y ADV-XX-0003).
 *
 * Ahora:
 *  1. Se detectan HECHOS de riesgo en todos los mensajes recientes de la persona (no solo el último), con reglas
 *     fijas y sin modelo: hay herencia o sucesión, hay embargo o medida, hay varios dueños, hay dinero o firma en juego.
 *  2. Cada hecho trae SIEMPRE sus fichas críticas (piso): no compiten por puntaje con las demás.
 *  3. Si se juntan herencia + embargo/juicio + dinero o firma en juego, se agrega un aviso de RIESGO COMBINADO.
 *  4. Después se completa con la búsqueda por palabras del último mensaje y, si sobra lugar, con la del historial.
 */
import { findKnowledge, getKnowledge, type Audience, type KnowledgeEntry } from '@/data/knowledge'

type Country = 'AR' | 'MX'

export type RiskFact = 'sucesion' | 'embargo' | 'copropiedad' | 'dinero_o_firma'

/** Cuántos mensajes de la persona, contando el último, se miran para detectar hechos y para buscar. */
export const HISTORY_USER_TURNS = 6

/** Minúsculas y sin tildes, igual que el buscador. */
function norm(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
}

/**
 * Señales de cada hecho, sobre texto sin tildes. Son a propósito amplias: un falso positivo agrega una ficha
 * de más (costo chico); un falso negativo deja a la persona sin la advertencia (costo grande).
 */
const FACT_PATTERNS: Record<RiskFact, RegExp[]> = {
  sucesion: [
    /\bhered/, /\bherenc/, /\bsucesi/, /\bsucesori/, /\bfalleci/, /\bmuri(o|eron)\b/, /\bmuert[oa]s?\b/, /\bmuerte\b/,
    /\bdifunt/, /\balbace/, /\btestament/, /\bintestad/, /\bdeclaratoria\b/, /\bfinad[oa]\b/, /\bque en paz descanse\b/,
  ],
  embargo: [
    /\bembarg/, /\binhibi/, /\bcautelar/, /\blitis\b/, /\bquiebra\b/, /\bconcurso preventivo\b/, /\bejecucion (hipotecaria|judicial)\b/,
    /\bjuicio\b/, /\bdemanda(do|da|ron)?\b/, /\bgravamen/,
    // «Tiene algo en el registro pero no sabe qué es»: se trata como posible embargo hasta que el informe diga lo contrario.
    /\balgo\W{0,2} (anotado |inscripto |inscrito )?en el registro\b/,
  ],
  copropiedad: [
    /\bcopropiet/, /\bcondomin/, /\bcotitular/, /\bparte indivisa\b/, /\bla mitad\b/, /\bmi parte\b/, /\bsu parte\b/,
    /\bhermanos\b/, /\bhermanas\b/, /\bmi herman[oa]\b/, /\bentre (los|las) dos\b/, /\bsomos (dos|tres|cuatro)\b/, /\bcoheredero/,
  ],
  dinero_o_firma: [
    /\breserva/, /\bsena(r|mos|s)?\b/, /\bapartado\b/, /\banticipo\b/, /\badelanto\b/, /\barras\b/, /\btransfer/, /\bdeposit/,
    /\bboleto\b/, /\bpromesa\b/, /\bfirma(r|mos|n|s)?\b/, /\bescritur/, /\bpagar\b/, /\bcobrar\b/, /\bme ofrecen\b/, /\bnos ofrecen\b/, /\boferta\b/,
  ],
}

/** Fichas que entran siempre cuando aparece el hecho (orden = prioridad). Por país y, si importa, por audiencia. */
const FACT_ENTRIES: Record<Country, Record<RiskFact, (audience?: Audience) => string[]>> = {
  AR: {
    sucesion: a => a === 'BUY'
      ? ['riesgo-dueno-fallecido', 'riesgo-cesion-derechos-hereditarios']
      : ['riesgo-dueno-fallecido', 'riesgo-venta-durante-sucesion'],
    embargo: () => ['riesgo-embargo-ejecucion', 'informe-dominio'],
    copropiedad: () => ['riesgo-condominio-parte-indivisa'],
    dinero_o_firma: () => ['sena'],
  },
  MX: {
    sucesion: () => ['mx-propietario-fallecido', 'mx-albacea-venta-sucesion'],
    embargo: () => ['mx-embargo-juicio', 'mx-gravamen'],
    copropiedad: () => ['mx-copropiedad'],
    dinero_o_firma: () => ['mx-apartado'],
  },
}

/**
 * Detalles que suman una ficha más, solo si ya hay otro hecho de riesgo (en orden de prioridad).
 * Ej.: en una herencia, «papá dejó un testamento» trae la ficha de legítima.
 */
const DETAIL_ENTRIES: Record<Country, { needs: RiskFact; pattern: RegExp; id: string }[]> = {
  AR: [
    { needs: 'sucesion', pattern: /\btestament/, id: 'riesgo-legitima-testamento' },
    { needs: 'sucesion', pattern: /\bdeudas?\b|\bacreedor/, id: 'riesgo-sucesion-conflictiva-deudas' },
    { needs: 'dinero_o_firma', pattern: /\befectivo\b|\bcash\b|\bbilletes\b/, id: 'riesgo-pago-dolares-efectivo' },
    { needs: 'dinero_o_firma', pattern: /\bboleto\b/, id: 'riesgo-clausulas-boleto' },
    { needs: 'copropiedad', pattern: /\bvive (en|afuera)\b|\bexterior\b|\bfuera del pais\b/, id: 'riesgo-vendedor-en-exterior' },
    { needs: 'copropiedad', pattern: /\bpoder\b|\bfirmaria solo\b|\bfirmo solo\b|\bfirme solo\b/, id: 'riesgo-poder-especial-general' },
  ],
  MX: [
    { needs: 'sucesion', pattern: /\btestament/, id: 'mx-consulta-testamento' },
    { needs: 'sucesion', pattern: /\b(vive|esta|reside) en (el )?(extranjero|estados unidos|espana|eeuu|usa)\b/, id: 'mx-herederos-exterior' },
    { needs: 'dinero_o_firma', pattern: /\befectivo\b|\bcash\b/, id: 'mx-operacion-millonaria' },
  ],
}

/** Los hechos de riesgo que aparecen en un texto. */
export function detectFacts(text: string): Set<RiskFact> {
  const t = norm(text)
  const out = new Set<RiskFact>()
  for (const [fact, patterns] of Object.entries(FACT_PATTERNS) as [RiskFact, RegExp[]][]) {
    if (patterns.some(p => p.test(t))) out.add(fact)
  }
  return out
}

/** El riesgo combinado crítico: herencia sin resolver + embargo o juicio + dinero o firma en juego. */
export function isCriticalCombination(facts: Set<RiskFact>): boolean {
  return facts.has('sucesion') && facts.has('embargo') && facts.has('dinero_o_firma')
}

const COMPOSITE_ALERT: Record<Country, string> = {
  AR: [
    'RIESGO COMBINADO detectado en esta conversación (regla fija de VARA, no depende de tu criterio):',
    'hay una herencia o sucesión, hay un embargo, inhibición o juicio, y hay dinero o una firma en juego (reserva, seña, boleto o fecha de escritura).',
    'Cómo responder:',
    '- No digas que se puede aceptar, firmar o cobrar sin más, ni que «no hay riesgo» o «está todo bien».',
    '- Explicá que la fecha de escritura depende de terceros (juzgado de la sucesión, el acreedor del embargo, el registro) y de que firmen TODOS los titulares o herederos: comprometerla antes puede terminar en devolver la seña duplicada o en una penalidad.',
    '- Antes de aceptar dinero: declaratoria de herederos o estado de la sucesión, informe de dominio y de inhibiciones de cada titular, cómo se levanta el embargo (con qué plata y cuándo) y conformidad por escrito de todos.',
    '- Recomendá que un escribano revise el caso y que la reserva, si se acepta, quede sujeta a esos hitos y no a una fecha fija.',
    '- Usá el material de abajo y decí qué falta confirmar. Si la persona no dijo algo (por ejemplo si la sucesión ya está inscripta), preguntalo.',
  ].join('\n'),
  MX: [
    'RIESGO COMBINADO detectado en esta conversación (regla fija de VARA, no depende de tu criterio):',
    'hay una herencia o sucesión, hay un embargo, gravamen o juicio, y hay dinero o una firma en juego (apartado, anticipo, promesa o fecha de escritura).',
    'Cómo responder:',
    '- No digas que se puede aceptar, firmar o cobrar sin más, ni que «no hay riesgo» o «todo está bien».',
    '- Explica que la fecha de escritura depende de terceros (juzgado o notario de la sucesión, el acreedor del embargo, el Registro Público) y de que firmen TODOS los herederos o titulares, o el albacea con facultades: comprometerla antes puede terminar en una pena convencional.',
    '- Antes de aceptar dinero: estado de la sucesión y quién es albacea, certificado de libertad de gravamen vigente, cómo se cancela el embargo y conformidad por escrito de todos.',
    '- Recomienda que un notario revise el caso y que el apartado, si se acepta, quede sujeto a esos hitos y no a una fecha fija.',
    '- Usa el material de abajo y di qué falta confirmar. Si la persona no dijo algo, pregúntalo.',
  ].join('\n'),
}

export type ChatTurnLike = { role: string; content: unknown }

export type KnowledgeSelection = {
  entries: KnowledgeEntry[]
  facts: RiskFact[]
  /** Fichas que entraron por hecho detectado (no por puntaje). */
  forcedIds: string[]
  /** Aviso de riesgo combinado para el prompt, o '' si no aplica. */
  compositeAlert: string
}

/** Los textos de los últimos mensajes de la persona, del más viejo al más nuevo. */
export function recentUserTexts(messages: ChatTurnLike[], turns = HISTORY_USER_TURNS): string[] {
  return messages
    .filter(m => m.role === 'user' && typeof m.content === 'string' && m.content.trim())
    .map(m => m.content as string)
    .slice(-turns)
}

function entrySize(e: KnowledgeEntry): number {
  return e.summary.length + e.body.length + (e.watchOut ?? []).join('').length
}

/**
 * Elige el material de VARA para este turno. Determinístico: misma conversación, mismas fichas.
 *  - limit: cuántas fichas entran por búsqueda (las forzadas por hecho se suman, hasta maxTotal).
 *  - maxChars: tope de texto; las fichas forzadas no se descartan por tope.
 */
export function selectKnowledge(
  messages: ChatTurnLike[],
  opts: { audience?: Audience; country?: Country; limit?: number; maxTotal?: number; maxChars?: number } = {},
): KnowledgeSelection {
  const country: Country = opts.country === 'MX' ? 'MX' : 'AR'
  const limit = opts.limit ?? 4
  const maxTotal = opts.maxTotal ?? 7
  const maxChars = opts.maxChars ?? 7500
  const texts = recentUserTexts(messages)
  if (texts.length === 0) return { entries: [], facts: [], forcedIds: [], compositeAlert: '' }
  const last = texts[texts.length - 1]

  const facts = detectFacts(texts.join('\n'))
  const critical = isCriticalCombination(facts)

  // 1. Piso por hecho: entra siempre. Orden: lo que bloquea la operación primero.
  const order: RiskFact[] = ['sucesion', 'embargo', 'copropiedad', 'dinero_o_firma']
  const forced: KnowledgeEntry[] = []
  for (const f of order) {
    if (!facts.has(f)) continue
    // «Hay dinero en juego» solo fuerza la ficha de seña si además hay otro hecho de riesgo: una pregunta simple
    // sobre la reserva ya la encuentra el buscador.
    if (f === 'dinero_o_firma' && facts.size === 1) continue
    for (const id of FACT_ENTRIES[country][f](opts.audience)) {
      const e = getKnowledge(id)
      if (e && !forced.includes(e)) forced.push(e)
    }
  }

  // Detalles (testamento, deudas, efectivo, boleto…): solo cuando ya hay un hecho de riesgo además del dinero.
  const riskFacts = [...facts].filter(f => f !== 'dinero_o_firma').length
  if (riskFacts > 0) {
    const t = norm(texts.join('\n'))
    for (const d of DETAIL_ENTRIES[country]) {
      if (forced.length >= maxTotal) break
      if (!facts.has(d.needs) || !d.pattern.test(t)) continue
      const e = getKnowledge(d.id)
      if (e && !forced.includes(e)) forced.push(e)
    }
  }
  forced.splice(maxTotal)

  // 2. Búsqueda por palabras: el último mensaje manda, pero se reservan hasta 2 lugares para lo que solo aparece
  //    en el historial (el embargo contado antes de «¿aceptamos la reserva?»).
  const fromLast = findKnowledge(last, opts.audience, limit, country).filter(e => !forced.includes(e))
  const fromHistory = texts.length > 1
    ? findKnowledge(texts.join('\n'), opts.audience, limit, country).filter(e => !forced.includes(e) && !fromLast.includes(e))
    : []
  const historySlots = Math.min(2, fromHistory.length)
  const searched = [...fromLast.slice(0, Math.max(limit - historySlots, 1)), ...fromHistory.slice(0, historySlots), ...fromLast.slice(Math.max(limit - historySlots, 1))]

  // 3. Tope de cantidad y de texto: las forzadas no se recortan; las buscadas entran mientras haya lugar.
  const room = Math.max(0, Math.max(limit, maxTotal) - forced.length)
  let used = forced.reduce((n, e) => n + entrySize(e), 0)
  const rest: KnowledgeEntry[] = []
  for (const e of searched.slice(0, Math.min(room, limit))) {
    const size = entrySize(e)
    // Sin fichas forzadas, la primera buscada entra siempre (igual que antes).
    if ((forced.length > 0 || rest.length > 0) && used + size > maxChars) continue
    rest.push(e)
    used += size
  }

  return {
    entries: [...forced, ...rest],
    facts: order.filter(f => facts.has(f)),
    forcedIds: forced.map(e => e.id),
    compositeAlert: critical ? COMPOSITE_ALERT[country] : '',
  }
}

/**
 * Respaldo de una ficha: norma u organismo, confianza, con quién se confirma y cuándo se revisó.
 * Antes no llegaba al modelo (auditoría VARA Brain ADV-XX-0007): el prompt le pedía no inventar artículos,
 * pero no le daba las citas que sí existen.
 */
export function backingLine(e: KnowledgeEntry): string {
  const parts: string[] = []
  if (e.sources?.length) parts.push(`Respaldo: ${e.sources.join('; ')}`)
  if (e.confidence) parts.push(`confianza ${e.confidence}`)
  if (e.confirmWith?.length) parts.push(`confirmar con ${e.confirmWith.join(', ')}`)
  if (e.reviewed) parts.push(`revisado ${e.reviewed}`)
  return parts.join(' · ')
}

/** El bloque MATERIAL DE VARA del prompt del chat. '' si no hay fichas. */
export function formatKnowledgeBlock(entries: KnowledgeEntry[]): string {
  if (!entries.length) return ''
  return [
    '',
    'MATERIAL DE VARA sobre lo que te preguntan. Respondé con esto, es contenido propio:',
    'Solo podés nombrar una norma o artículo si figura en la línea «Respaldo» de una ficha, y aclarando que lo confirma el profesional indicado. Una ficha sin «Respaldo» no autoriza a citar normas.',
    ...entries.map(e => {
      const alerta = e.watchOut?.length ? ['Señales de alerta:', ...e.watchOut.map(w => `- ${w}`)].join('\n') : ''
      return [`### ${e.title}`, e.summary, e.body, alerta, backingLine(e)].filter(Boolean).join('\n')
    }),
  ].join('\n\n')
}
