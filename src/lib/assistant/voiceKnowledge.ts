/**
 * Material de VARA para la voz (auditoría VARA Brain, ADV-XX-0009: la voz respondía sin la base de conocimiento).
 *
 * La voz habla directo con OpenAI por WebRTC: el servidor no ve cada pregunta, así que no puede buscar fichas
 * turno a turno como el chat. Por eso, al abrir la sesión, se le da una guía corta y fija con los riesgos que
 * no se pueden pasar por alto, armada desde las mismas fichas del chat (no es texto aparte que se desactualice).
 * Pura: se prueba sin red.
 */
import { getKnowledge, type KnowledgeEntry } from '@/data/knowledge'

type Country = 'AR' | 'MX'

/** Fichas críticas que la voz tiene que conocer siempre (orden = prioridad). */
export const VOICE_CRITICAL_IDS: Record<Country, string[]> = {
  AR: [
    'riesgo-dueno-fallecido',
    'riesgo-venta-durante-sucesion',
    'riesgo-embargo-ejecucion',
    'riesgo-condominio-parte-indivisa',
    'sena',
    'riesgo-falso-escribano-cbu',
    'riesgo-falso-propietario',
    'riesgo-poder-falso-revocado',
    'riesgo-pago-dolares-efectivo',
    'riesgo-ya-pague-estafa',
  ],
  MX: [
    'mx-propietario-fallecido',
    'mx-albacea-venta-sucesion',
    'mx-embargo-juicio',
    'mx-copropiedad',
    'mx-apartado',
    'mx-anticipo-cuenta-ajena',
    'mx-falso-notario',
    'mx-suplantacion-identidad',
    'mx-poder-falso-revocado',
    'mx-ya-pague-fraude',
  ],
}

/** Tope de texto de la guía: la voz paga estas instrucciones en cada respuesta. */
export const VOICE_KNOWLEDGE_MAX_CHARS = 4500

const RULES: Record<Country, string> = {
  AR: [
    '# Material de VARA (riesgos que no se pueden pasar por alto)',
    'Es contenido propio de VARA: usalo para responder, con tus palabras y en frases cortas; no lo leas de corrido.',
    'Si la persona cuenta a la vez una herencia o sucesión, un embargo, inhibición o juicio, y que le ofrecen o le piden plata o una firma (reserva, seña, boleto, fecha de escritura): es un RIESGO COMBINADO. No digas que puede aceptar o firmar, ni que no hay riesgo. Explicá que la fecha depende del juzgado, del acreedor y de que firmen todos, y que antes de aceptar plata un escribano tiene que revisar la sucesión, el informe de dominio y de inhibiciones y cómo se levanta el embargo.',
    'Lo que te cuenten en un momento de la charla sigue valiendo después: si antes dijeron «embargo» y ahora preguntan «¿aceptamos la reserva?», respondé teniendo en cuenta el embargo.',
    'No cites números de ley ni artículos. Si te preguntan una norma, alícuota o plazo que no está acá, decí que no lo tenés verificado y que lo confirma el escribano.',
  ].join('\n'),
  MX: [
    '# Material de VARA (riesgos que no se pueden pasar por alto)',
    'Es contenido propio de VARA: úsalo para responder, con tus palabras y en frases cortas; no lo leas de corrido.',
    'Si la persona cuenta a la vez una herencia o sucesión, un embargo, gravamen o juicio, y que le ofrecen o le piden dinero o una firma (apartado, anticipo, promesa, fecha de escritura): es un RIESGO COMBINADO. No digas que puede aceptar o firmar, ni que no hay riesgo. Explica que la fecha depende del juzgado o notario de la sucesión, del acreedor y de que firmen todos, y que antes de aceptar dinero un notario tiene que revisar la sucesión, el certificado de libertad de gravamen y cómo se cancela el embargo.',
    'Lo que te cuenten en un momento de la plática sigue valiendo después: si antes dijeron «embargo» y ahora preguntan «¿aceptamos el apartado?», responde teniendo en cuenta el embargo.',
    'No cites números de ley ni artículos. Si te preguntan una norma, impuesto o plazo que no está aquí, di que no lo tienes verificado y que lo confirma el notario.',
  ].join('\n'),
}

/** Sin país conocido: solo la regla del riesgo combinado, en un español neutro y sin fichas de un país. */
const RULES_UNKNOWN = [
  '# Material de VARA (riesgos que no se pueden pasar por alto)',
  'Si la persona cuenta a la vez una herencia o sucesión, un embargo o juicio, y que le ofrecen o le piden dinero o una firma: es un RIESGO COMBINADO. No digas que puede aceptar o firmar, ni que no hay riesgo: lo que corresponde es que el profesional de la operación (escribano o notario, según el país) revise todo antes de aceptar dinero.',
  'Lo que te cuenten en un momento de la charla sigue valiendo después.',
  'No cites números de ley ni artículos.',
].join('\n')

function digest(e: KnowledgeEntry): string {
  const alertas = (e.watchOut ?? []).slice(0, 2).map(w => w.replace(/\s+/g, ' ').trim())
  return [`- ${e.title}: ${e.summary.replace(/\s+/g, ' ').trim()}`, ...alertas.map(a => `  Alerta: ${a}`)].join('\n')
}

/**
 * La guía para la voz. Sin país conocido va solo la regla general: las fichas de un país tienen términos y
 * normas que no sirven para el otro, y la voz primero pregunta el país.
 */
export function voiceKnowledge(country: Country | null): string {
  if (country !== 'AR' && country !== 'MX') return RULES_UNKNOWN
  const c: Country = country
  const out: string[] = [RULES[c]]
  let used = out[0].length
  for (const id of VOICE_CRITICAL_IDS[c]) {
    const e = getKnowledge(id)
    if (!e) continue
    const d = digest(e)
    if (used + d.length + 1 > VOICE_KNOWLEDGE_MAX_CHARS) break
    out.push(d)
    used += d.length + 1
  }
  return out.join('\n')
}
