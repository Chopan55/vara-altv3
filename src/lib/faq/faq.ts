/**
 * Preguntas frecuentes del asistente público. Respuestas escritas a mano: el
 * asistente nunca inventa; si no encuentra una, lo dice y ofrece hablar con una persona.
 */
/** Temas de la página /preguntas-frecuentes. */
export type FaqTopic = 'que-es' | 'costos' | 'escribano' | 'plata' | 'paises' | 'visit'
export type Faq = { q: string; a: string; keys: string[]; topic: FaqTopic }

export const FAQ_TOPICS: { id: FaqTopic; title: string }[] = [
  { id: 'que-es', title: 'Qué es VARA' },
  { id: 'costos', title: 'Costos y planes' },
  { id: 'escribano', title: 'Escribano y documentos' },
  { id: 'plata', title: 'Seguridad y plata' },
  { id: 'paises', title: 'Países' },
  { id: 'visit', title: 'VARA Visit' },
]

/** Las preguntas clave que se muestran fuera de /preguntas-frecuentes (portada), con link a todas. */
export const KEY_QUESTIONS = ['¿Qué es VARA?', '¿VARA es una inmobiliaria?', '¿Cuánto cuesta?', '¿VARA reemplaza al escribano o al abogado?']

/** Escritas para que la primera oración de cada respuesta se entienda sola (así la citan bien buscadores e IA). */

export const FAQS: Faq[] = [
  { q: '¿Qué es VARA?', topic: 'que-es', keys: ['que es', 'vara', 'para que sirve', 'hace'],
    a: 'VARA es una plataforma que te ayuda a analizar, comparar, preparar, negociar y cerrar la compra o venta de una propiedad sin inmobiliaria, en Argentina y México. Empieza donde terminan los portales: vos decidís y VARA te da claridad y control.' },
  { q: '¿VARA es una inmobiliaria?', topic: 'que-es', keys: ['inmobiliaria', 'corredor', 'agente'],
    a: 'No, VARA no es una inmobiliaria: no vende ni intermedia tu propiedad. Te ayuda a organizar la información y coordinar los pasos de tu operación, y la podés usar aunque trabajes con una inmobiliaria.' },
  { q: '¿Puedo vender sin inmobiliaria?', topic: 'que-es', keys: ['vender', 'sin inmobiliaria', 'venta'],
    a: 'Sí, con VARA podés preparar y gestionar la venta de tu propiedad por tu cuenta, sin inmobiliaria y sin pagar comisión inmobiliaria. VARA te ayuda con costos, documentos, descripción, negociación y próximos pasos. Si en algún momento querés sumar a alguien, también se puede.' },
  { q: '¿Puedo usar VARA si ya trabajo con una inmobiliaria?', topic: 'que-es', keys: ['ya trabajo', 'con inmobiliaria', 'convivir'],
    a: 'Sí, podés usar VARA aunque trabajes con una inmobiliaria: no necesita reemplazarla para ayudarte a entender costos, riesgos y documentos.' },
  { q: '¿Cuánto cuesta?', topic: 'costos', keys: ['cuanto', 'cuesta', 'precio', 'plan', 'gratis', 'pagar'],
    a: 'Analizar un aviso es gratis y sin cuenta. Durante la beta privada no se cobran los planes de seguimiento. En la sección Planes podés consultar los precios mensuales de referencia en pesos argentinos o mexicanos; todavía no hay contratación de planes. VARA no cobra comisión inmobiliaria.' },
  { q: '¿Me ayudan a publicar mi propiedad?', topic: 'que-es', keys: ['publicar', 'publicacion', 'aviso', 'portal'],
    a: 'VARA te ayuda a preparar el material para publicar tu propiedad (descripción y datos), pero no la publica automáticamente en los portales: eso lo hacés vos o quien elijas.' },
  { q: '¿Qué es VARA Visit?', topic: 'visit', keys: ['visit', 'visita', 'acompañ', 'partner'],
    a: 'VARA Visit es el servicio en el que una persona verificada por VARA muestra tu propiedad o te acompaña a una visita. Es un servicio pago, en piloto por zonas. Para empezar le das el PIN de la visita; después sigue una lista de verificación y te entrega un informe.' },
  { q: '¿Puedo analizar una propiedad que ya encontré?', topic: 'que-es', keys: ['analizar', 'link', 'aviso', 'encontre'],
    a: 'Sí, podés analizar en VARA una propiedad que ya encontraste: pegás el link del aviso o cargás los datos, y VARA te muestra costos, riesgos y qué falta.' },
  { q: '¿VARA reemplaza al escribano o al abogado?', topic: 'escribano', keys: ['escribano', 'notario', 'abogado', 'reemplaza', 'profesional'],
    a: 'No, VARA no reemplaza al escribano, al notario ni al abogado. Te explica documentos y riesgos en lenguaje claro y te arma la consulta para el escribano o notario. Podés ir con el tuyo o pedirle a VARA que te recomiende uno.' },
  { q: '¿Qué pasa si la operación se cae?', topic: 'plata', keys: ['se cae', 'cancela', 'seña', 'reserva', 'garantia', 'pierdo'],
    a: 'Si la operación se cae, la plata no pasa por VARA: la seña o reserva se acuerda entre las partes, por escrito y con el escribano o notario. VARA te ayuda a saber qué pedir y qué revisar antes de dar plata, para que no se caiga por algo que se podía ver antes.' },
  { q: '¿En qué países funciona?', topic: 'paises', keys: ['pais', 'paises', 'argentina', 'mexico', 'donde funciona'],
    a: 'VARA funciona en Argentina y México. Los costos de escritura e impuestos se calculan según la provincia o el estado.' },
  { q: '¿Cómo empiezo?', topic: 'que-es', keys: ['empiezo', 'empezar', 'comenzar', 'registro', 'cuenta'],
    a: 'Para empezar con VARA, pegá el link del aviso en la portada o tocá «Ver un ejemplo real» para ver cómo es un análisis; no hace falta cuenta. Para seguir una operación, tocá «Entrar». La guía paso a paso está en «Cómo usar VARA», al pie de la portada.' },
  { q: '¿Cómo vendo mi casa sin pagar comisión inmobiliaria?', topic: 'costos', keys: ['vender sin comision', 'sin pagar comision', 'vendo mi casa', 'comision inmobiliaria'],
    a: 'Para vender tu casa sin pagar comisión inmobiliaria, podés publicarla y negociar vos, y usar VARA para preparar el aviso, conocer tus costos de venta y ordenar los documentos. VARA no cobra comisión inmobiliaria. La escritura la hace tu escribano o notario.' },
  { q: '¿Cuánto cuesta comprar una propiedad además del precio?', topic: 'costos', keys: ['ademas del precio', 'costo total', 'gastos de escrituracion', 'gastos de compra', 'impuestos de compra'],
    a: 'Además del precio, comprar una propiedad tiene gastos de escrituración, impuestos y honorarios que cambian según la provincia (Argentina) o el estado (México). VARA te muestra el costo total con cada gasto y su fuente; el número final lo confirma tu escribano o notario.' },
  { q: '¿Qué documentos tengo que pedir al comprar una casa?', topic: 'escribano', keys: ['que documentos', 'documentos pedir', 'papeles', 'informe de dominio', 'libre deuda'],
    a: 'Al comprar una casa en Argentina, lo básico es pedir el título de propiedad, los informes de dominio e inhibiciones y los libre deuda de impuestos, servicios y expensas. VARA te arma el checklist según tu operación y te dice qué preguntarle a tu escribano.' },
  { q: '¿Tienen un checklist para comprar casa?', topic: 'escribano', keys: ['checklist', 'lista', 'pasos para comprar'],
    a: 'Sí, VARA arma un checklist para comprar casa con cada paso de la operación, desde la visita hasta la escritura, y te explica cada documento en lenguaje claro.' },
  { q: '¿Puedo comprar un departamento sin inmobiliaria en CDMX?', topic: 'paises', keys: ['cdmx', 'ciudad de mexico', 'comprar en mexico', 'departamento en mexico'],
    a: 'Sí, puedes comprar un departamento sin inmobiliaria en la Ciudad de México: VARA te ayuda a analizar el aviso, conocer el costo total (incluido el ISAI y los gastos notariales) y preparar la consulta para tu notario.' },
  { q: '¿Cuáles son los gastos notariales al comprar en México?', topic: 'paises', keys: ['gastos notariales', 'isai', 'honorarios del notario', 'notario mexico'],
    a: 'Al comprar en México, los gastos notariales incluyen los honorarios del notario, el impuesto sobre adquisición de inmuebles (ISAI, que paga el comprador) y la inscripción en el registro público; cambian según el estado. VARA los estima con su fuente y el notario confirma el monto final.' },
  { q: '¿VARA tasa propiedades?', topic: 'costos', keys: ['tasar', 'tasacion', 'tasador', 'cuanto vale', 'avaluo'],
    a: 'No, VARA no hace tasaciones formales: te muestra cómo se ubica un precio frente a avisos parecidos de la zona, con el precio por metro cuadrado. Una tasación formal la hace un martillero, corredor o tasador, y un avalúo en México, un perito valuador.' },
  { q: '¿Qué diferencia hay entre VARA y una inmobiliaria?', topic: 'que-es', keys: ['diferencia', 'inmobiliaria', 'corredor', 'dueño directo'],
    a: 'La diferencia es que una inmobiliaria intermedia la operación y cobra comisión, y VARA no: VARA te da las herramientas para comprar o vender por tu cuenta (precio frente a avisos parecidos, costo total, documentos y negociación). La escritura la hace siempre un escribano o notario.' },
]

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

export function answer(question: string): Faq | null {
  const text = norm(question)
  if (text.trim().length < 3) return null
  let best: { faq: Faq; score: number } | null = null
  for (const faq of FAQS) {
    const score = faq.keys.reduce((s, k) => (text.includes(norm(k)) ? s + 1 : s), 0)
    if (score > 0 && (!best || score > best.score)) best = { faq, score }
  }
  return best?.faq ?? null
}
