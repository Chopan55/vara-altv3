/**
 * Guía de cada paso del recorrido: para qué sirve, qué vas a ver al terminar y qué hacer si algo falla.
 *
 * Es el formato de las guías de onboarding de Time CTRL (dónde está, para qué sirve, qué hacer,
 * resultado esperado, si algo falla) aplicado a los dos recorridos de VARA: quien compra o vende y el
 * alta de Visit Partner. Los textos del «qué hacer» salen de los propios pasos; acá van solo los demás.
 *
 * Reglas de contenido: sin promesas de garantía, sin plazos inventados, y el escribano o profesional
 * matriculado tiene la última palabra. VARA Visit es un servicio pago y elegirlo no lo contrata.
 */
import { MIN_REFERENCES_REQUIRED, QUIZ_PASSING_SCORE, MAX_QUIZ_ATTEMPTS, type PartnerOnboardingStep } from '@/types/varaVisit'

export interface StepGuide {
  /** Para qué sirve el paso, en una frase. */
  why: string
  /** Qué tenés que ver en pantalla cuando el paso quedó bien hecho. */
  result: string
  /** Qué hacer si algo no sale. */
  ifFails: string
}

/** Por id de paso del recorrido de clientes (ver `guidedJourney.ts`). */
export const CLIENT_STEP_GUIDE: Record<string, StepGuide> = {
  'buy-search': {
    why: 'Con tu zona y tu presupuesto, VARA te muestra y compara solo lo que te sirve.',
    result: 'Tu búsqueda queda guardada con zona, presupuesto y lo que no puede faltar.',
    ifFails: 'Si no sabés el presupuesto exacto, poné un rango: lo podés cambiar cuando quieras.',
  },
  'buy-analyze': {
    why: 'Saber si el precio pedido tiene sentido antes de enamorarte de una propiedad.',
    result: 'Ves el costo total estimado, cómo se compara con precios pedidos de la zona y qué documentos conviene pedir.',
    ifFails: 'Si un portal no deja leer el enlace, pegá el texto del aviso o ingresá el precio a mano.',
  },
  'buy-compare': {
    why: 'Mirar dos o tres opciones lado a lado evita decidir por la última que viste.',
    result: 'Una tabla con tus opciones juntas y lo que conviene revisar de cada una.',
    ifFails: 'Si no te deja comparar, revisá que hayas guardado al menos dos propiedades.',
  },
  'buy-visit': {
    why: 'En la visita se te escapan cosas: la lista te ayuda a no olvidarte de ninguna.',
    result: 'Tu checklist con lo que viste y lo que quedó para consultar.',
    ifFails: 'Si no tenés señal en la visita, anotá a mano y cargalo después: no se pierde nada.',
  },
  'buy-visit-vara': {
    why: 'Si no podés ir, una persona verificada recorre la propiedad por vos y te deja un reporte.',
    result: 'Conocés cómo funciona y cuánto cuesta. Mirarlo no lo contrata.',
    ifFails: 'Si todavía no hay Visit Partners en tu zona, VARA te lo dice antes de reservar y no cobra nada hasta entonces.',
  },
  'buy-money': {
    why: 'Además del precio hay gastos de la operación: conviene saber cuánto necesitás tener.',
    result: 'Un cálculo con el precio, los gastos que conviene prever y el total.',
    ifFails: 'Los montos finales los confirma tu escribano o notario; si algo no coincide, anotalo y consultalo con él.',
  },
  'buy-notary': {
    why: 'Llegar al escribano con los papeles ordenados y las preguntas listas ahorra idas y vueltas.',
    result: 'Tus documentos subidos y una lista de preguntas para tu escribano.',
    ifFails: 'Si te falta un documento, dejalo marcado como pendiente: tu escribano te dice si hace falta y cómo conseguirlo.',
  },
  'sell-property': {
    why: 'Con los datos básicos VARA arma tu aviso y te marca lo que falta revisar.',
    result: 'Ves cómo queda tu aviso y la lista de lo que falta revisar.',
    ifFails: 'Si no tenés un dato (por ejemplo, expensas), dejalo vacío y completalo después.',
  },
  'sell-price': {
    why: 'Un precio muy alto espanta consultas y uno muy bajo te hace perder plata.',
    result: 'Una banda de precios pedidos de propiedades parecidas y un valor tuyo para probar.',
    ifFails: 'Es una referencia, no una tasación. Si querés una valuación formal, consultá a un tasador.',
  },
  'sell-photos': {
    why: 'Las fotos y el texto son lo primero que ve quien busca: de eso depende que te consulten.',
    result: 'Tus fotos y tu texto listos, y los portales donde elegiste publicar.',
    ifFails: 'Si una foto no sube, probá con una más liviana o en otro formato (JPG o PNG).',
  },
  'sell-leads': {
    why: 'Cuando llegan varias consultas, anotar quién es quién evita que se te pierdan.',
    result: 'Una lista con cada persona que consultó y sus visitas coordinadas.',
    ifFails: 'Si una consulta llegó por fuera de VARA, cargala a mano para tenerla con las demás.',
  },
  'sell-visit-vara': {
    why: 'Si no podés mostrar la propiedad, una persona verificada puede hacerlo por vos.',
    result: 'Conocés cómo funciona y cuánto cuesta. Mirarlo no lo contrata.',
    ifFails: 'Si todavía no hay Visit Partners en tu zona, VARA te lo dice antes de reservar y no cobra nada hasta entonces.',
  },
  'sell-offers': {
    why: 'Comparar precio, condiciones y fechas juntas ayuda a decidir con calma.',
    result: 'Cada oferta cargada y comparada con las demás.',
    ifFails: 'Si una oferta cambia, volvé a cargarla con los nuevos datos: queda el historial.',
  },
  'sell-notary': {
    why: 'La escritura y la firma las hace el escribano: conviene elegirlo con tiempo.',
    result: 'Tu escribano elegido, o la opción de VARA que conociste.',
    ifFails: 'Si todavía no elegiste, no pasa nada: podés seguir con lo demás y volver a este paso.',
  },
}

export const CLIENT_GLOSSARY: { term: string; meaning: string }[] = [
  { term: 'Operación', meaning: 'Tu compra o tu venta de una propiedad, con todo lo que le va pasando: tareas, documentos, costos y ofertas.' },
  { term: 'Precio pedido', meaning: 'El precio que figura en el aviso. No es el precio al que se cerró una operación.' },
  { term: 'Escribano o notario', meaning: 'El profesional matriculado que revisa los papeles y hace la escritura. Tiene la última palabra antes de firmar.' },
  { term: 'Documentos', meaning: 'Los papeles de la propiedad y de las personas. Los subís a un espacio privado tuyo.' },
  { term: 'VARA Visit', meaning: 'Una persona verificada que recorre o muestra la propiedad por vos. Es un servicio pago y elegirlo no lo contrata.' },
  { term: 'Faro', meaning: 'El asistente de VARA: te responde por chat o por voz sobre tu operación.' },
]

export const CLIENT_FAQ: { q: string; a: string }[] = [
  { q: '¿Tengo que hacer los pasos en orden?', a: 'No. El orden sugerido es el que suele convenir, pero podés saltar a lo que necesites y volver después.' },
  { q: '¿VARA reemplaza a mi escribano?', a: 'No. VARA te ayuda a ordenar los papeles y a preparar preguntas. La revisión y la firma son de tu escribano o notario.' },
  { q: '¿Elegir VARA Visit lo contrata?', a: 'No. Primero ves cómo funciona y cuánto cuesta; recién cuando lo reservás se cobra.' },
  { q: '¿Mis documentos quedan a la vista de otras personas?', a: 'No. Van a un espacio privado tuyo y se abren con un enlace que vence a los pocos minutos.' },
  { q: '¿Puedo salirme y seguir después?', a: 'Sí. Tu avance queda guardado en este dispositivo y, si iniciaste sesión, también en tu cuenta.' },
]

export interface PartnerStepGuide extends StepGuide {
  /** Qué tenés que hacer vos, en pasos cortos. */
  what: string[]
}

/** Por paso del alta de Visit Partner (ver `onboardingProgress.ts`). */
export const PARTNER_STEP_GUIDE: Record<PartnerOnboardingStep, PartnerStepGuide> = {
  PERSONAL_DATA: {
    why: 'VARA necesita saber quién sos para poder confiar en tu trabajo y que los clientes confíen en vos.',
    what: ['Completá tus datos personales y de contacto.', 'Revisá que el mail y el teléfono sean los que usás todos los días.'],
    result: 'El paso queda aprobado y tu perfil aparece con tus datos.',
    ifFails: 'Si un dato no se guarda, revisalo y probá de nuevo. Si sigue, escribile a VARA.',
  },
  WORK_ZONE: {
    why: 'Tu zona de trabajo ayuda a VARA a ofrecerte visitas cercanas.',
    what: ['Elegí tu zona de trabajo.', 'Marcá los servicios que ofrecés.', 'Definí tu tarifa dentro de las bandas de VARA.'],
    result: 'Tu zona, tus servicios y tu tarifa quedan guardados.',
    ifFails: 'Si tu zona todavía no aparece en la lista, anotá la más cercana: VARA va sumando zonas.',
  },
  IDENTITY: {
    why: 'Entrás a la casa de otra persona: por eso verificamos quién sos antes de habilitarte.',
    what: ['Esperá el contacto de VARA.', 'Validá tu DNI y tu selfie por el canal seguro que te indiquen.'],
    result: 'Una persona de VARA revisa tu documento y el paso queda «Aprobado».',
    ifFails: 'Si no se pudo verificar, VARA te contacta para resolverlo. No mandes tu documento por otro canal.',
  },
  REFERENCES: {
    why: 'Alguien que te conoce y trabajó con vos respalda tu seriedad.',
    what: [`Cargá al menos ${MIN_REFERENCES_REQUIRED} referencias con nombre y forma de contacto.`, 'Avisales que VARA se va a comunicar con ellas.'],
    result: 'Cuando VARA confirme tus referencias, el paso pasa a «Aprobado».',
    ifFails: 'Si no se pudieron confirmar, cargá otras referencias.',
  },
  INTERVIEW: {
    why: 'Una conversación corta para conocernos y aclarar cómo es el trabajo.',
    what: ['Esperá el mensaje de VARA para agendarla.', 'Se agenda cuando tu identidad y tus referencias estén verificadas.'],
    result: 'Entrevista aprobada.',
    ifFails: 'Si no fue aprobada, VARA te explica por qué y qué se puede hacer.',
  },
  TRAINING: {
    why: 'Aprendés cómo se hace una visita, qué se registra y qué no podés hacer.',
    what: ['Hacé todos los módulos.', `Rendí el examen: se aprueba con ${Math.round(QUIZ_PASSING_SCORE * 100)}% y tenés ${MAX_QUIZ_ATTEMPTS} intentos.`],
    result: 'Capacitación certificada.',
    ifFails: `Si no aprobás, repasá los módulos y probá de nuevo. Si usás los ${MAX_QUIZ_ATTEMPTS} intentos, VARA te contacta.`,
  },
  SUPERVISED_VISITS: {
    why: 'Tus primeras visitas son acompañadas, para que arranques con respaldo.',
    what: ['VARA coordina tus primeras visitas acompañadas cuando el resto esté aprobado.', 'Seguí el checklist y registrá hechos, no opiniones.'],
    result: 'Cuando VARA revise tus visitas supervisadas, tu alta queda lista para operar.',
    ifFails: 'Si una visita se cae, VARA la reprograma con vos.',
  },
}

export const PARTNER_GLOSSARY: { term: string; meaning: string }[] = [
  { term: 'Visit Partner', meaning: 'Persona verificada que muestra propiedades o acompaña visitas. No es agente inmobiliario y no participa de la negociación.' },
  { term: 'PIN', meaning: 'Código de cuatro dígitos que te da el cliente para empezar la visita: así los dos saben con quién están.' },
  { term: 'Reporte', meaning: 'Lo que registrás al terminar la visita: hechos, fotos y lo que se vio. VARA lo suma a la operación del cliente.' },
  { term: 'Checklist', meaning: 'La lista que seguís en cada visita para no saltearte nada.' },
  { term: 'Visitas supervisadas', meaning: 'Tus primeras visitas, acompañadas por VARA.' },
  { term: 'Nivel', meaning: 'Tu categoría según las visitas que completás. Sube con tu historial.' },
]
