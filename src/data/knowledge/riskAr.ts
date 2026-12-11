import type { KnowledgeEntry } from '../knowledgeTypes'

/**
 * Riesgos legales y prácticos de operaciones inmobiliarias en Argentina (solo asistente).
 * Amplían las fichas del proceso (sena, boleto, escritura, estudio-titulos, informe-dominio,
 * inhibicion, uif, expensas, ph, apto-credito, posesion) sin repetirlas.
 * Artículos del Código Civil y Comercial verificados contra el texto actualizado de InfoLEG el
 * 2026-12-02. Donde no se pudo verificar el artículo, se cita la norma sin artículo y la confianza baja.
 */
const CCYC = 'Código Civil y Comercial de la Nación (Ley 26.994)'
const REV = '2026-12-02'

export const RISK_AR_KNOWLEDGE: KnowledgeEntry[] = [
  // ── Titularidad y dominio ───────────────────────────────────────────────────
  {
    id: 'riesgo-vendedor-no-titular',
    title: 'El que me vende no es el dueño que figura en el Registro',
    terms: ['no es el dueno', 'no es el titular', 'titular registral', 'vende por otro', 'vende el hijo', 'vende el sobrino', 'a nombre de otro', 'quien firma'],
    audience: 'BUY',
    kind: 'risk',
    botOnly: true,
    summary: 'Solo puede vender el titular registral, o alguien con poder suficiente o autorización. Si firma otro, la operación puede caerse o ser nula.',
    body: `Es de los problemas más comunes: quien muestra la casa, negocia y pide la seña no es la persona que figura como dueña en el Registro de la Propiedad. Puede ser un familiar, un ex, un heredero que todavía no hizo la sucesión o un intermediario.

Por qué importa: la propiedad la transmite el titular. Si firma otro sin poder suficiente, el acto puede ser nulo o inoponible, según el caso (por ejemplo, representación sin poder o falta de legitimación) y vos quedás reclamando la plata a una persona, no con el inmueble.

Cómo se detecta: el informe de dominio dice quién es el titular. Comparalo con el DNI de quien te vende. Si no coincide, preguntá por qué: ¿hay un poder?, ¿el titular murió y hay sucesión?, ¿es una sociedad?

Cómo se resuelve: según el caso, firma el titular en persona, o un apoderado con poder especial vigente, o los herederos con la sucesión en trámite y la autorización que corresponda. Cada camino tiene sus papeles y sus tiempos.

Qué hacer ahora: antes de entregar cualquier seña, pedí el informe de dominio o al menos copia del título, y que el escribano te confirme quién tiene que firmar. Sin eso, no entregues plata.`,
    watchOut: [
      'Depende de la provincia y del caso concreto: confirmalo con tu escribano o abogado antes de firmar.',
      'El nombre del título no coincide con el DNI de quien te vende.',
      'Te dicen «el papel está a nombre de mi papá pero yo decido».',
      'Te piden la seña a nombre de una persona distinta del titular.',
      'No te quieren mostrar el título ni dejar pedir el informe de dominio.',
    ],
    sources: [`${CCYC}, art. 1892 (título y modo)`, 'Ley 17.801, Registro de la Propiedad Inmueble, art. 23', 'Código Penal, art. 173 inc. 9 (vender como propios bienes ajenos)'],
    confidence: 'media',
    confirmWith: ['escribano'],
    reviewed: REV,
  },
  {
    id: 'riesgo-condominio-parte-indivisa',
    title: 'La propiedad es de varios dueños y uno no quiere firmar',
    terms: ['condominio', 'varios duenos', 'copropietario', 'parte indivisa', 'mitad indivisa', 'uno no quiere firmar', 'cotitular', 'hermanos duenos'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Para vender el inmueble entero tienen que firmar todos los condóminos. Cada uno puede vender solo su parte indivisa, que es otra cosa.',
    body: `Cuando un inmueble es de dos o más personas (hermanos, ex pareja, socios) hay condominio. Para vender la propiedad entera tienen que firmar todos. Si uno se niega, la venta completa no se puede hacer.

Lo que sí puede hacer cada condómino es vender su parte indivisa (por ejemplo, «la mitad indivisa») sin pedir permiso a los demás. Pero quien la compra no compra «el departamento del primer piso»: compra una cuota sobre todo el inmueble y pasa a ser condómino con los otros. En la práctica, eso suele traer conflictos de uso, de gastos y de venta futura, y el valor de mercado de una parte indivisa es menor.

Cómo se detecta: el informe de dominio muestra cuántos titulares hay y en qué proporción.

Cómo se resuelve: lo ideal es que firmen todos. Si uno no está disponible, puede firmar por poder especial. Si hay desacuerdo de fondo, el camino es negociar o pedir la división (partición) ante un juez con abogado, que lleva tiempo.

Qué hacer ahora: si comprás, confirmá que en la escritura van a firmar todos los titulares. Si te ofrecen solo una parte indivisa, consultá con un abogado antes de seguir: es una compra muy distinta.`,
    watchOut: [
      'Firma un solo hermano y dice que «los otros después firman».',
      'Te ofrecen comprar «la parte de uno» como si fuera una unidad separada.',
      'Uno de los titulares vive afuera y nadie tiene su poder.',
    ],
    sources: [`${CCYC}, art. 1989 (enajenación de la parte indivisa)`, `${CCYC}, art. 1990 (disposición de la cosa: conformidad de todos)`],
    confidence: 'alta',
    confirmWith: ['escribano', 'abogado'],
    reviewed: REV,
  },
  {
    id: 'riesgo-asentimiento-conyugal',
    title: 'El vendedor está casado: ¿tiene que firmar también la esposa o el esposo?',
    terms: ['asentimiento conyugal', 'firma la esposa', 'firma el marido', 'conyuge', 'ganancial', 'bien propio', 'casado', 'vivienda familiar'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Si el inmueble es ganancial o es la vivienda familiar, hace falta el asentimiento del cónyuge aunque no figure como titular. Sin eso, la venta puede anularse.',
    body: `Aunque la propiedad esté a nombre de una sola persona, si esa persona está casada puede necesitar el asentimiento de su cónyuge para venderla.

Dos situaciones: si el bien es ganancial (se compró durante el matrimonio, en el régimen de comunidad), el cónyuge que no figura tiene que dar su asentimiento para venderlo o hipotecarlo. Y si el inmueble es la vivienda familiar, el asentimiento hace falta siempre, aunque sea un bien propio (por ejemplo, heredado o comprado antes de casarse). Si falta, quien no firmó puede pedir la nulidad dentro del plazo que fija la ley.

Cómo se detecta: el título dice el estado civil del titular al comprar. El escribano pregunta el estado civil actual y analiza si el bien es propio o ganancial, y si allí vive la familia.

Cómo se resuelve: el cónyuge firma el asentimiento en la escritura o por poder que lo autorice para ese acto concreto. Si se niega sin motivo o no puede darlo, se puede pedir autorización a un juez.

Qué hacer ahora: si vendés y estás casado, contale al escribano tu situación desde el principio. Si comprás, preguntá el estado civil del vendedor y no aceptes la explicación de que «la casa es solo mía» sin que lo revise el escribano.`,
    watchOut: [
      'Depende de la provincia y del caso concreto: confirmalo con tu escribano o abogado antes de firmar.',
      'El vendedor dice que está separado de hecho pero sigue casado legalmente.',
      'El título dice «soltero» pero el vendedor se casó después.',
      'La familia vive en el inmueble y solo firma uno de los cónyuges.',
    ],
    sources: [`${CCYC}, art. 456 (vivienda familiar)`, `${CCYC}, art. 470 (bienes gananciales)`],
    confidence: 'media',
    confirmWith: ['escribano'],
    reviewed: REV,
  },
  {
    id: 'riesgo-union-convivencial',
    title: 'El vendedor convive en pareja sin casarse: ¿afecta la venta?',
    terms: ['union convivencial', 'concubino', 'concubina', 'pareja conviviente', 'convivencia inscripta', 'vivimos juntos', 'no estamos casados'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Si la unión convivencial está inscripta y el inmueble es la vivienda familiar, se necesita el asentimiento del conviviente para venderlo.',
    body: `Muchas parejas viven juntas sin casarse. La ley las llama uniones convivenciales y les da algunas protecciones.

La principal para una venta: si la unión está inscripta en el registro que corresponda y el inmueble es la vivienda familiar, el titular no puede venderla sin el asentimiento del conviviente. Si no está inscripta, esta protección no rige igual, pero puede haber otros reclamos (por ejemplo, si el conviviente aportó plata para comprar).

Cómo se detecta: el escribano pregunta si el vendedor vive en unión convivencial y si está inscripta. Si en la propiedad vive una pareja, conviene preguntarlo directo.

Cómo se resuelve: el conviviente firma su asentimiento. Si no lo da, un juez puede autorizar la venta cuando la vivienda es prescindible y el interés familiar no queda comprometido.

Qué hacer ahora: si vendés y vivís en pareja, decíselo al escribano. Si comprás y ves que vive una pareja, pedí que el escribano lo verifique antes del boleto. Cómo se inscribe la unión varía según la jurisdicción.`,
    watchOut: [
      'Depende de la provincia y del caso concreto: confirmalo con tu escribano o abogado antes de firmar.',
      'En la propiedad vive una pareja y solo uno aparece como vendedor.',
      'El conviviente no sabe que se está vendiendo la casa.',
      'Hay hijos menores viviendo allí.',
    ],
    sources: [`${CCYC}, art. 509 (unión convivencial)`, `${CCYC}, art. 522 (protección de la vivienda familiar)`],
    confidence: 'alta',
    confirmWith: ['escribano', 'abogado'],
    reviewed: REV,
  },
  {
    id: 'riesgo-afectacion-vivienda',
    title: 'La casa tiene «bien de familia» o afectación a vivienda: ¿se puede vender?',
    terms: ['bien de familia', 'afectacion a vivienda', 'proteccion vivienda', 'inembargable', 'desafectar', 'desafectacion'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Se puede vender, pero hay que desafectar o transmitir respetando las reglas. Protege a la familia frente a deudas posteriores; no frente a todas.',
    body: `La afectación a vivienda (lo que antes se llamaba «bien de familia») es una inscripción en el Registro que protege la casa de ciertas deudas del dueño. Las deudas posteriores a la inscripción, en general, no pueden ejecutarla; hay excepciones como expensas, impuestos y tasas del propio inmueble, y créditos por obras en la vivienda.

Para vender: el inmueble afectado se puede vender, pero hay que desafectarlo o seguir el procedimiento que corresponda, y si el titular está casado o en unión convivencial inscripta hace falta el asentimiento del cónyuge o conviviente.

Riesgo para el comprador: casi ninguno si el escribano lo resuelve en la escritura. Riesgo para el vendedor: perder la protección al desafectar; si después compra otra vivienda, puede volver a afectarla.

Una aclaración: la afectación no sirve contra deudas anteriores a la inscripción. Si alguien la usa para «blindar» la casa frente a acreedores que ya existían, no funciona.

Qué hacer ahora: pedí el informe de dominio; si figura la afectación, consultá con el escribano cómo se desafecta en tu jurisdicción y quién tiene que firmar.`,
    watchOut: [
      'Depende de la provincia y del caso concreto: confirmalo con tu escribano o abogado antes de firmar.',
      'El informe de dominio muestra la afectación y nadie habló de desafectar.',
      'El vendedor está casado y el cónyuge no va a firmar.',
      'La afectación se inscribió hace poco y el vendedor tiene deudas viejas.',
    ],
    sources: [`${CCYC}, arts. 244 a 256 (vivienda)`, `${CCYC}, art. 249 (efecto principal)`, `${CCYC}, art. 255 (desafectación)`],
    confidence: 'alta',
    confirmWith: ['escribano'],
    reviewed: REV,
  },
  {
    id: 'riesgo-usufructo-habitacion',
    title: 'La propiedad tiene usufructo: ¿qué compro si el usufructuario sigue viviendo?',
    terms: ['usufructo', 'usufructuario', 'nuda propiedad', 'derecho de habitacion', 'derecho de uso', 'vive la abuela', 'derecho de superficie'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Si hay usufructo, uso o habitación inscriptos, comprás la propiedad pero otra persona tiene derecho a usarla. Hay que extinguirlo o comprar sabiéndolo.',
    body: `El usufructo es un derecho real que permite a una persona usar y aprovechar una propiedad ajena (vivir, alquilarla y cobrar el alquiler) sin alterarla. Es muy común cuando los padres donan la casa a los hijos y se reservan el usufructo de por vida. El uso y la habitación son variantes más acotadas: la habitación es el derecho de vivir en el inmueble.

Por qué importa: si comprás un inmueble con usufructo vigente, comprás la «nuda propiedad». Sos dueño, pero no podés usarlo hasta que el derecho se extinga, por ejemplo con la muerte del usufructuario o su renuncia.

Algo parecido pasa con el derecho de superficie: alguien distinto del dueño del terreno puede ser titular de lo construido o de lo que se construya, por un tiempo.

Cómo se detecta: el informe de dominio muestra estos derechos inscriptos. Si en la casa vive alguien que no es el vendedor, preguntá con qué derecho.

Cómo se resuelve: el usufructuario renuncia en la escritura o firma junto al vendedor, o se compra la nuda propiedad con un precio que lo refleje.

Qué hacer ahora: si el informe muestra un usufructo, pedí al escribano que te explique cómo se extingue y quién tiene que firmar antes de comprometerte.`,
    watchOut: [
      'Vive un adulto mayor que no es el vendedor y nadie explica por qué.',
      'El título viene de una donación con reserva de usufructo.',
      'El precio es bajo y «la abuela se queda unos años».',
    ],
    sources: [`${CCYC}, art. 2129 (usufructo)`, `${CCYC}, art. 2154 (uso)`, `${CCYC}, art. 2158 (habitación)`, `${CCYC}, art. 2114 (derecho de superficie)`],
    confidence: 'alta',
    confirmWith: ['escribano'],
    reviewed: REV,
  },
  {
    id: 'riesgo-titulo-observable',
    title: 'El escribano dice que el título es «observable»: qué significa',
    terms: ['titulo observable', 'titulo imperfecto', 'titulo observado', 'defecto en el titulo', 'vicio en el titulo', 'titulo perfecto', 'no es apto'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Un título observable tiene un defecto en la cadena de antecedentes que puede generar reclamos. Muchos se pueden sanear; hay que saber cuál y cuánto tarda.',
    body: `Cuando el escribano hace el estudio de títulos y encuentra un problema en algún antecedente, dice que el título es «observable» o «imperfecto». Ejemplos: una sucesión donde faltó un heredero, una venta firmada por un apoderado sin facultades suficientes, una escritura con errores, un asentimiento conyugal que faltó, o una donación que puede ser atacada por herederos.

Por qué importa: alguien con derecho podría reclamar el inmueble o pedir una nulidad. Además, los bancos suelen rechazar títulos observables para dar crédito, y te va a costar revender.

Cómo se resuelve: depende del defecto. Algunos se sanean con una escritura complementaria, una ratificación de quien faltó, una rectificación, o dejando pasar el tiempo que la ley fija para que el reclamo ya no proceda. Otros necesitan un juicio. Lo importante es que el escribano diga qué defecto es, qué remedio tiene y cuánto puede demorar.

Quién interviene: el escribano del comprador (que analiza), el escribano o abogado del vendedor (que sanea).

Qué hacer ahora: pedí que la observación quede por escrito. No firmes boleto ni entregues más plata hasta saber si se puede sanear antes de la escritura. Si el vendedor quiere vender igual, que el boleto condicione la escritura al saneamiento.`,
    watchOut: [
      'Depende de la provincia y del caso concreto: confirmalo con tu escribano o abogado antes de firmar.',
      'El vendedor minimiza la observación: «siempre fue así y nunca pasó nada».',
      'Te piden firmar un boleto antes de terminar el estudio de títulos.',
      'El banco rechazó el título para un crédito anterior.',
    ],
    sources: ['Ley 17.801, Registro de la Propiedad Inmueble', `${CCYC}, art. 392 (efectos de la nulidad frente a terceros)`, 'Práctica notarial: estudio de títulos'],
    confidence: 'media',
    confirmWith: ['escribano', 'abogado'],
    reviewed: REV,
  },
  {
    id: 'riesgo-titulo-donacion',
    title: 'El vendedor recibió la propiedad por donación: ¿es riesgoso comprarla?',
    terms: ['donacion', 'donada', 'me la donaron', 'titulo por donacion', 'donacion a hijos', 'legitimarios', 'accion de reduccion'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Las donaciones pueden ser atacadas por herederos con derecho a la legítima. La reforma de 2020 redujo el riesgo para compradores de buena fe, pero conviene analizarlo.',
    body: `Cuando el vendedor recibió el inmueble por donación (típico: padres que donan a un hijo), puede aparecer un riesgo: los herederos forzosos del donante (otros hijos, el cónyuge) tienen derecho a una porción mínima de la herencia, la legítima. Si la donación la afectó, podrían reclamar.

Históricamente, esto hacía que muchos bancos y compradores evitaran los títulos por donación. En 2020 la Ley 27.587 cambió las reglas: limitó la acción contra quien compra de buena fe y a título oneroso, y fijó que no procede contra quien poseyó la cosa donada durante diez años desde que adquirió la posesión. El riesgo bajó, pero no desaparece en todos los casos, y la interpretación de casos anteriores a la reforma puede variar.

Cómo se detecta: el estudio de títulos muestra la donación, a quién se hizo, si el donante vive y si hay otros herederos.

Cómo se mitiga: según el caso, el escribano puede pedir que firmen los otros herederos, que se haga una distracto o revisar si ya pasaron los plazos. Las soluciones se analizan una por una.

Qué hacer ahora: si el título es por donación, preguntá al escribano qué riesgo concreto ve en este caso y si el banco aceptaría el título para un crédito.`,
    watchOut: [
      'El donante vive y tiene otros hijos que no recibieron nada.',
      'La donación es reciente y el vendedor quiere vender rápido.',
      'Te dicen que «las donaciones ya no tienen ningún problema» sin revisión del escribano.',
    ],
    sources: [`${CCYC}, art. 2445 (porciones legítimas)`, `${CCYC}, art. 2458 (acción reipersecutoria, texto según Ley 27.587)`, `${CCYC}, art. 2459 (prescripción adquisitiva, texto según Ley 27.587)`],
    confidence: 'media',
    confirmWith: ['escribano'],
    reviewed: REV,
  },
  {
    id: 'riesgo-usucapion-sin-escritura',
    title: 'Me ofrecen una casa «sin escritura» o «con posesión»: ¿la puedo comprar?',
    terms: ['sin escritura', 'solo posesion', 'usucapion', 'prescripcion adquisitiva', 'cesion de posesion', 'no tiene papeles', 'derechos posesorios', 'veinte anos'],
    audience: 'BUY',
    kind: 'risk',
    botOnly: true,
    summary: 'Comprar posesión no te hace dueño. Para llegar al dominio hace falta, en general, un juicio de usucapión con los plazos de la ley, o un régimen de regularización.',
    body: `Muchos inmuebles se ofrecen «con boleto», «con posesión» o «sin papeles». Lo que se vende ahí no es la propiedad, sino los derechos del poseedor: la ocupación y lo que eso pueda valer en el futuro.

Cómo se llega a ser dueño: por prescripción adquisitiva (usucapión). La ley pide posesión durante veinte años si no hay justo título o buena fe, o diez años con justo título y buena fe. Y en general hay que hacer un juicio, con planos de mensura y pruebas, que lleva tiempo. Existen también regímenes de regularización dominial para ciertos casos de vivienda única, que varían por provincia.

Riesgos: el titular registral o sus herederos pueden reclamar; puede haber otro poseedor; no vas a poder escriturar, hipotecar ni pedir crédito; y revender es difícil.

Cómo se detecta: el informe de dominio dice quién es el titular registral. Si no es quien te vende y no hay sucesión ni poder, estás comprando posesión.

Qué hacer ahora: antes de pagar, consultá con un abogado cuánto tiempo de posesión acreditable hay, qué pruebas existen (impuestos pagados, servicios, testigos) y si hay un régimen de regularización aplicable. Compralo, si lo hacés, sabiendo que no es una compra con escritura y con precio acorde.`,
    watchOut: [
      'Depende de la provincia y del caso concreto: confirmalo con tu escribano o abogado antes de firmar.',
      'Te dicen que «la escritura sale en un par de meses» y no hay sucesión ni juicio iniciado.',
      'No hay recibos de impuestos ni servicios a nombre del poseedor.',
      'El titular registral es una persona que nadie conoce.',
    ],
    sources: [`${CCYC}, art. 1898 (prescripción adquisitiva breve)`, `${CCYC}, art. 1899 (prescripción adquisitiva larga)`, 'Ley 24.374, régimen de regularización dominial'],
    confidence: 'media',
    confirmWith: ['abogado', 'escribano', 'agrimensor'],
    reviewed: REV,
  },
  {
    id: 'riesgo-boleto-sin-escritura',
    title: 'Compré con boleto hace tiempo y nunca escrituré: ¿estoy protegido?',
    terms: ['boleto sin escritura', 'nunca escriture', 'solo tengo boleto', 'boleto viejo', 'fecha cierta', 'escrituracion pendiente', 'comprador de buena fe'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'El boleto no te hace dueño. Te da derechos, y en ciertas condiciones prioridad frente a embargos, pero mientras no escritures el inmueble sigue a nombre del vendedor.',
    body: `Con el boleto firmado y la posesión entregada tenés derechos, pero no el dominio. Mientras no haya escritura e inscripción, el inmueble sigue a nombre del vendedor y le pueden llegar embargos, inhibiciones, un concurso o su muerte.

La ley da cierta protección al comprador de buena fe con boleto: tiene prioridad sobre embargos posteriores si contrató con el titular registral (o con un encadenamiento perfecto de boletos), pagó la parte mínima del precio que fija la ley antes del embargo, el boleto tiene fecha cierta y la compra es pública por posesión o registro. También hay una regla especial si el vendedor entra en concurso o quiebra.

Qué es fecha cierta: que el boleto tenga una fecha que no se pueda discutir, por ejemplo con firmas certificadas por escribano o pago de sellos.

Cómo se resuelve: escriturar cuanto antes. Si el vendedor no aparece o se niega, se puede iniciar juicio de escrituración con abogado; el juez puede firmar en su lugar. Si el vendedor murió, la escritura la otorgan sus herederos dentro de la sucesión.

Qué hacer ahora: si tenés un boleto viejo, pedí un informe de dominio para ver si apareció algo y consultá con el escribano cómo escriturar. Si estás por firmar uno, certificá las firmas.`,
    watchOut: [
      'Tu boleto no tiene firmas certificadas ni nada que pruebe la fecha.',
      'El vendedor dejó de responder y no fija fecha de escritura.',
      'El informe de dominio muestra un embargo nuevo sobre el inmueble.',
    ],
    sources: [`${CCYC}, art. 1170 (boleto de compraventa de inmuebles)`, `${CCYC}, art. 1893 (inoponibilidad sin publicidad)`, `${CCYC}, art. 1018 (otorgamiento pendiente del instrumento)`],
    confidence: 'alta',
    confirmWith: ['escribano', 'abogado'],
    reviewed: REV,
  },
  {
    id: 'riesgo-cesion-boleto',
    title: 'Me ofrecen comprar «cediendo el boleto»: qué riesgo tiene',
    terms: ['cesion de boleto', 'ceder el boleto', 'boleto cedido', 'cesion de derechos', 'cedente', 'cesionario', 'compra en cadena'],
    audience: 'BUY',
    kind: 'risk',
    botOnly: true,
    summary: 'Con la cesión de boleto ocupás el lugar del comprador original. Heredás sus derechos y también sus problemas. La cadena tiene que llegar sin cortes al titular.',
    body: `La cesión de boleto es cuando alguien que compró con boleto (y todavía no escrituró) te pasa su posición: vos pasás a ser el comprador frente al vendedor original. Es común en compras en pozo y en operaciones viejas que nunca se escrituraron.

Qué riesgos tiene: heredás lo que tenía el cedente, ni más ni menos. Si el boleto original tenía problemas (el vendedor no era titular, quedó una deuda de cuotas, hay un juicio), los recibís. Además, en general la cesión de un contrato con obligaciones pendientes necesita la conformidad del vendedor original.

La cadena: si hubo varias cesiones, cada eslabón tiene que estar documentado y llegar sin cortes hasta el titular registral. Un eslabón perdido puede trabar la escritura.

Cómo se verifica: pidiendo el boleto original, todas las cesiones, los recibos de pago, la conformidad del vendedor y el informe de dominio.

Qué hacer ahora: antes de pagar, que el escribano revise la cadena completa y confirme que el vendedor original va a escriturar a tu nombre. Certificá las firmas de la cesión.`,
    watchOut: [
      'Falta alguna cesión intermedia o no tiene firma certificada.',
      'El vendedor original (o el desarrollador) no sabe nada de la cesión.',
      'Quedan cuotas impagas del boleto original.',
    ],
    sources: [`${CCYC}, art. 1636 (cesión de la posición contractual)`, `${CCYC}, art. 1170 (perfecto eslabonamiento)`],
    confidence: 'alta',
    confirmWith: ['escribano', 'abogado'],
    reviewed: REV,
  },

  // ── Sucesiones y muerte ─────────────────────────────────────────────────────
  {
    id: 'riesgo-dueno-fallecido',
    title: 'Murió el dueño de la propiedad: ¿quién puede vender y cómo?',
    terms: ['murio el dueno', 'fallecio el dueno', 'dueno fallecido', 'esta muerto el dueno', 'sucesion', 'heredero', 'declaratoria de herederos', 'herencia',
      // Cómo lo dice la gente (auditoría VARA Brain ADV-XX-0002: «heredamos de nuestro padre» no encontraba esta ficha).
      'heredamos', 'herede', 'heredaron', 'heredo', 'fallecio', 'murio', 'fallecimiento', 'propiedad heredada', 'casa heredada', 'departamento heredado'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Si el titular murió, venden los herederos a través de la sucesión. Primero hay que abrirla y obtener la declaratoria de herederos o el auto que apruebe el testamento.',
    body: `Cuando muere el titular, el inmueble pasa a sus herederos, pero para disponer de él hay que hacer el juicio sucesorio. Ahí un juez declara quiénes son los herederos (declaratoria de herederos) o aprueba el testamento si lo hay.

Cómo se puede vender: (1) inscribir primero la declaratoria a nombre de los herederos y después vender; (2) vender dentro de la sucesión con el «tracto abreviado», donde el escribano hace en una sola escritura la transmisión de los herederos al comprador, con los recaudos del caso; o (3) que los herederos cedan sus derechos hereditarios, que es otra figura con más riesgo para quien compra.

Quiénes firman: todos los herederos declarados, y el cónyuge si el bien era ganancial (por su mitad). Si hay menores o personas con capacidad restringida, hace falta autorización judicial.

Cómo se detecta: el informe de dominio sigue a nombre del fallecido. Pedí el expediente sucesorio y la declaratoria.

Qué hacer ahora: si comprás, no firmes boleto hasta que el escribano vea el expediente y confirme que están todos los herederos. Si vendés, iniciá la sucesión con un abogado cuanto antes: es lo que más demora la operación.`,
    watchOut: [
      'Depende de la provincia y del caso concreto: confirmalo con tu escribano o abogado antes de firmar.',
      'Te dicen que «la sucesión está por salir» pero no hay expediente iniciado.',
      'Firma un solo heredero «en nombre de todos» sin poder.',
      'Hay un heredero que nadie encuentra o que está peleado con el resto.',
      'Hay herederos menores de edad.',
    ],
    sources: [`${CCYC}, art. 2337 (investidura de pleno derecho)`, `${CCYC}, art. 2340 (sucesión intestada)`, `${CCYC}, art. 2325 (actos de disposición: consentimiento de todos los coherederos)`],
    confidence: 'media',
    confirmWith: ['escribano', 'abogado'],
    reviewed: REV,
  },
  {
    id: 'riesgo-venta-durante-sucesion',
    title: 'Vender una propiedad con la sucesión en trámite: qué se necesita',
    terms: ['sucesion en tramite', 'sucesion abierta', 'vender durante la sucesion', 'tracto abreviado', 'autorizacion judicial', 'administrador de la herencia', 'juicio sucesorio',
      'vender lo que heredamos', 'vender la herencia', 'vender lo heredado', 'propiedad heredada', 'heredamos', 'heredaron'],
    audience: 'SELL',
    kind: 'risk',
    botOnly: true,
    summary: 'Se puede vender sin esperar a terminar la sucesión, pero con el acuerdo de todos los herederos o autorización del juez, y con el escribano siguiendo el expediente.',
    body: `No hace falta terminar toda la sucesión para vender el inmueble. Lo que sí hace falta es que estén claros los herederos y que todos estén de acuerdo.

Las reglas: los actos de disposición sobre bienes de la herencia requieren el consentimiento de todos los coherederos. Si hay un administrador designado, para vender inmuebles necesita el acuerdo unánime de los herederos o, si no lo hay, autorización judicial.

En la práctica, el escribano suele pedir la declaratoria de herederos (o el testamento aprobado), el certificado de que no hay inhibiciones sobre los herederos, la conformidad de todos y, según el caso y la jurisdicción, autorización del juez de la sucesión o la inscripción previa. Con el tracto abreviado se puede hacer en una sola escritura.

Impuestos y deudas: la sucesión puede tener deudas del fallecido que se pagan con los bienes; los acreedores pueden presentarse en el expediente.

Qué hacer ahora: pedile al abogado de la sucesión el estado del expediente y llevale al escribano la declaratoria. Si hay herederos menores, en el exterior o en desacuerdo, contalo desde el principio: cambia los tiempos.`,
    watchOut: [
      'Depende de la provincia y del caso concreto: confirmalo con tu escribano o abogado antes de firmar.',
      'El expediente está paralizado hace años.',
      'Un heredero no fue incluido en la declaratoria.',
      'El administrador quiere vender sin acuerdo de todos ni autorización judicial.',
    ],
    sources: [`${CCYC}, art. 2325 (actos de administración y disposición)`, `${CCYC}, art. 2353 (administración de los bienes de la herencia)`, 'Ley 17.801, Registro de la Propiedad Inmueble (tracto sucesivo y abreviado)'],
    confidence: 'media',
    confirmWith: ['escribano', 'abogado'],
    reviewed: REV,
  },
  {
    id: 'riesgo-cesion-derechos-hereditarios',
    title: 'Me ofrecen comprar «derechos hereditarios» en vez de la propiedad',
    terms: ['derechos hereditarios', 'cesion de herencia', 'cesion de derechos hereditarios', 'comprar herencia', 'cedo mi parte de la herencia', 'compra de acciones y derechos'],
    audience: 'BUY',
    kind: 'risk',
    botOnly: true,
    summary: 'La cesión de derechos hereditarios no es una compra de la casa: comprás la parte de la herencia del heredero, con sus deudas y sus incertidumbres.',
    body: `A veces, en lugar de vender el inmueble, un heredero ofrece «cederte sus derechos hereditarios». Parece lo mismo, pero no lo es.

Qué comprás: la posición del heredero en la herencia, o una parte de ella. No un inmueble determinado. Si la herencia tiene deudas, pueden afectar lo que recibís. Si al final de la partición ese inmueble no le toca al cedente, tu compra puede quedar sin el bien que buscabas. Y si se ceden derechos sobre un bien determinado de la herencia, su eficacia depende de que ese bien le sea atribuido al cedente en la partición.

Forma: tiene que hacerse por escritura pública. Frente a los otros herederos y a los acreedores del cedente produce efectos recién desde que la escritura se incorpora al expediente sucesorio.

Cuándo tiene sentido: cuando cede la totalidad de los herederos, la herencia es simple y el comprador entiende el riesgo. Aun así, es más riesgosa que comprar con la sucesión terminada o con tracto abreviado.

Qué hacer ahora: preguntá por qué no se vende directamente el inmueble. Pedí al escribano y a un abogado que revisen el expediente, quiénes son todos los herederos y si hay deudas, antes de pagar.`,
    watchOut: [
      'Depende de la provincia y del caso concreto: confirmalo con tu escribano o abogado antes de firmar.',
      'Cede solo uno de varios herederos.',
      'La sucesión no tiene declaratoria todavía.',
      'Te piden el pago completo antes de que la escritura se presente en el expediente.',
    ],
    sources: [`${CCYC}, art. 2302 (momento en que produce efectos la cesión de herencia)`, `${CCYC}, art. 2309 (cesión de bienes determinados)`, `${CCYC}, art. 1618 (forma: escritura pública)`],
    confidence: 'alta',
    confirmWith: ['escribano', 'abogado'],
    reviewed: REV,
  },
  {
    id: 'riesgo-legitima-testamento',
    title: 'Hay testamento o herederos que reclaman su parte: cómo afecta la venta',
    terms: ['testamento', 'legitima', 'heredero forzoso', 'herederos forzosos', 'albacea', 'me desheredaron', 'legado', 'testamento olografo'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Los hijos, el cónyuge y en su caso los padres tienen una porción mínima de la herencia. Un testamento no puede afectarla, y eso puede trabar una venta.',
    body: `En Argentina hay herederos forzosos (descendientes, ascendientes y cónyuge) que tienen derecho a una porción mínima de la herencia, llamada legítima. Una persona puede hacer testamento, pero solo puede disponer libremente de la parte que no es legítima.

Por qué importa en una venta: si el inmueble se vende con un testamento que dejó afuera a un heredero forzoso, o con una donación que afectó su legítima, ese heredero puede reclamar. Por eso el escribano revisa quiénes son todos los herederos, no solo los que figuran en el testamento.

Testamento: puede ser ológrafo (escrito, fechado y firmado de puño y letra por el testador) o por acto público ante escribano. En los dos casos, tiene que aprobarse en el juicio sucesorio. Si el testamento designa un albacea, sus facultades son las que le dio el testador o las necesarias para cumplir su voluntad; para vender un inmueble suele requerirse además el acuerdo de herederos o autorización judicial.

Qué hacer ahora: si comprás algo que viene de un testamento, pedí que el escribano confirme que el testamento está aprobado y que no hay herederos forzosos omitidos. Si sos heredero y no te incluyeron, consultá con un abogado.`,
    watchOut: [
      'El testamento deja todo a una sola persona y hay hijos.',
      'Hay un testamento ológrafo que todavía no se presentó en la sucesión.',
      'Aparece un hijo no reconocido o de otra relación.',
    ],
    sources: [`${CCYC}, art. 2445 (porciones legítimas)`, `${CCYC}, art. 2477 (testamento ológrafo)`, `${CCYC}, art. 2523 (atribuciones del albacea)`],
    confidence: 'alta',
    confirmWith: ['escribano', 'abogado'],
    reviewed: REV,
  },
  {
    id: 'riesgo-herederos-menores',
    title: 'Entre los herederos hay menores o personas con capacidad restringida',
    terms: ['heredero menor', 'herederos menores', 'hijo menor heredero', 'autorizacion judicial', 'particion judicial', 'heredero incapaz', 'curador'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Si un heredero es menor o tiene capacidad restringida, la venta necesita autorización judicial y la partición tiene que ser judicial. Suma tiempo, no la impide.',
    body: `Es frecuente: muere uno de los padres y los hijos menores pasan a ser herederos junto al otro progenitor. En ese caso no alcanza con que firme el padre o la madre en nombre de los chicos.

Las reglas: para disponer de bienes de un hijo menor, los padres necesitan autorización judicial; si se hace sin ella, el acto puede anularse si perjudica al menor. Y cuando hay copartícipes menores, con capacidad restringida o ausentes, la partición de la herencia tiene que ser judicial.

Cómo se hace en la práctica: dentro de la sucesión se pide autorización al juez para vender, explicando por qué conviene (por ejemplo, comprar otra vivienda para la familia). Suele intervenir el Ministerio Público en defensa del menor y el juez puede ordenar una tasación y fijar condiciones, como qué hacer con la parte del dinero que le corresponde al menor.

Tiempos: depende del juzgado. Conviene planificarlo y que el boleto prevea plazos realistas y qué pasa si la autorización no llega.

Qué hacer ahora: si vendés, pedile a tu abogado que solicite la autorización cuanto antes. Si comprás, no aceptes que firme solo el progenitor «por los chicos»: pedí ver la autorización judicial.`,
    watchOut: [
      'Depende de la provincia y del caso concreto: confirmalo con tu escribano o abogado antes de firmar.',
      'El progenitor firma por los hijos menores sin autorización del juez.',
      'El boleto fija una fecha de escritura sin contemplar la autorización judicial.',
      'El precio es muy bajo y hay menores entre los vendedores.',
    ],
    sources: [`${CCYC}, art. 692 (actos que necesitan autorización judicial)`, `${CCYC}, art. 2371 (partición judicial)`, `${CCYC}, art. 121 (actos del tutor que requieren autorización)`],
    confidence: 'media',
    confirmWith: ['abogado', 'escribano'],
    reviewed: REV,
  },
  {
    id: 'riesgo-muerte-entre-boleto-escritura',
    title: 'Murió el vendedor (o el comprador) después del boleto y antes de escriturar',
    terms: ['murio el vendedor', 'murio el comprador', 'fallecio antes de escriturar', 'muerte despues del boleto', 'boleto y fallecimiento', 'herederos del vendedor'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'El boleto no se cae por la muerte: lo tienen que cumplir los herederos. Pero la escritura se demora hasta que haya sucesión y, si hay menores, autorización.',
    body: `Si una de las partes muere entre el boleto y la escritura, el contrato no se extingue: las obligaciones pasan a sus herederos. Si murió el vendedor, sus herederos tienen que escriturar; si murió el comprador, sus herederos pueden pagar el saldo y recibir la escritura.

El problema práctico es el tiempo. Hasta que haya declaratoria de herederos no se sabe con certeza quién firma, y si hay herederos menores hace falta autorización judicial. Mientras tanto, la fecha de escritura del boleto suele vencer.

Qué se puede hacer: los herederos pueden pedir en la sucesión que el juez ordene escriturar el boleto; el comprador puede presentarse en el expediente con el boleto y pedir lo mismo. Si los herederos se niegan, queda el juicio de escrituración.

Qué conviene dejar previsto: boletos con fecha cierta, firmas certificadas y la posesión documentada. Eso protege al comprador frente a terceros.

Qué hacer ahora: si te pasó, no dejes pasar el tiempo. Avisá por escrito a los herederos, juntá boleto, recibos y comprobantes, y consultá al escribano o a un abogado para presentarte en la sucesión.`,
    watchOut: [
      'Los herederos no reconocen el boleto o dicen no conocerlo.',
      'El boleto no tiene fecha cierta ni firmas certificadas.',
      'Pagaste parte del precio en efectivo sin recibo.',
    ],
    sources: [`${CCYC}, art. 1024 (efectos del contrato sobre sucesores universales)`, `${CCYC}, art. 1018 (otorgamiento pendiente del instrumento)`],
    confidence: 'alta',
    confirmWith: ['escribano', 'abogado'],
    reviewed: REV,
  },
  {
    id: 'riesgo-sucesion-conflictiva-deudas',
    title: 'Sucesión con muchos herederos que no se ponen de acuerdo, o con deudas',
    terms: ['herederos peleados', 'no se ponen de acuerdo', 'muchos herederos', 'heredero no firma', 'deudas de la herencia', 'herencia con deudas', 'division de herencia'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Para vender hace falta el acuerdo de todos. Sin acuerdo, se va a partición judicial. Las deudas del fallecido se pagan con los bienes de la herencia.',
    body: `Las sucesiones con muchos herederos (hermanos, sobrinos, varias generaciones) son de las que más traban operaciones. Para vender un inmueble de la herencia hace falta el consentimiento de todos los coherederos. Basta que uno no firme, no aparezca o esté peleado para que la venta se frene.

Qué opciones hay: negociar (por ejemplo, que uno compre la parte de los otros), que el que no quiere vender ceda sus derechos a otro heredero, o pedir la partición judicial. Si los herederos no acuerdan, la partición es judicial y el juez puede ordenar la venta. Es un camino más largo y más caro.

Deudas: los acreedores del fallecido se presentan en la sucesión y cobran con los bienes de la herencia. Pueden aparecer deudas de impuestos, expensas, préstamos o una hipoteca. Eso puede hacer que parte del precio vaya a pagarlas.

Para el comprador: no firmes con una parte de los herederos esperando que los demás «se sumen después». Y pedí el detalle de deudas que surgen del expediente y de los certificados.

Qué hacer ahora: si sos heredero, hablá con un abogado para ordenar el expediente y medir si conviene negociar o ir a partición. Si comprás, esperá a que estén todos.`,
    watchOut: [
      'Uno de los herederos no contesta o vive en otro país sin poder.',
      'Hay acreedores presentados en el expediente.',
      'Te ofrecen firmar con la mayoría de los herederos «porque alcanza».',
    ],
    sources: [`${CCYC}, art. 2325 (consentimiento de todos los coherederos)`, `${CCYC}, art. 2356 (presentación de los acreedores)`, `${CCYC}, art. 2371 (partición judicial)`],
    confidence: 'alta',
    confirmWith: ['abogado', 'escribano'],
    reviewed: REV,
  },

  // ── Familia ──────────────────────────────────────────────────────────────────
  {
    id: 'riesgo-divorcio-sin-liquidar',
    title: 'El vendedor está divorciado pero no dividió los bienes con su ex',
    terms: ['divorcio', 'divorciado', 'ex esposa', 'ex marido', 'liquidacion de bienes', 'particion de bienes', 'indivision postcomunitaria', 'separados'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Divorciarse no reparte los bienes. Si el inmueble era ganancial y no se liquidó la comunidad, el ex cónyuge sigue teniendo derechos y tiene que intervenir.',
    body: `Mucha gente cree que con la sentencia de divorcio la casa ya «quedó» para uno. No es así. El divorcio extingue la comunidad de bienes, pero los bienes gananciales quedan en una situación de indivisión (indivisión postcomunitaria) hasta que se haga la partición, judicial o por acuerdo.

Mientras tanto, para vender un inmueble ganancial hace falta, en general, que intervengan los dos ex cónyuges. Además, la extinción de la comunidad tiene efecto retroactivo al día de la notificación de la demanda o de la petición conjunta, lo que importa para saber qué es ganancial.

Cómo se detecta: el título dice si el vendedor estaba casado al comprar. Si hoy está divorciado, el escribano pide la sentencia y el convenio o la partición, y verifica si se inscribió.

Cómo se resuelve: firman los dos ex cónyuges, o primero se hace la partición (que adjudica el inmueble a uno) y se inscribe, o se vende y se reparte el precio por acuerdo. Si hay conflicto, interviene el juzgado de familia.

Qué hacer ahora: si comprás, pedí que el escribano revise la sentencia y la partición antes del boleto. Si vendés, llevá esos papeles desde el principio.`,
    watchOut: [
      'El vendedor dice «la casa me quedó a mí» pero no hay partición inscripta.',
      'El ex cónyuge no sabe que se está vendiendo.',
      'El divorcio está en trámite y la casa se compró durante el matrimonio.',
    ],
    sources: [`${CCYC}, art. 475 (extinción de la comunidad)`, `${CCYC}, art. 480 (momento de la extinción)`, `${CCYC}, art. 482 (indivisión postcomunitaria)`],
    confidence: 'alta',
    confirmWith: ['escribano', 'abogado'],
    reviewed: REV,
  },
  {
    id: 'riesgo-menor-titular',
    title: 'La propiedad está a nombre de un menor de edad',
    terms: ['menor de edad', 'a nombre de mi hijo', 'titular menor', 'propiedad del nene', 'hijo menor', 'menores vendiendo'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Para vender un inmueble de un menor, los padres necesitan autorización judicial. Sin ella, la venta puede anularse si perjudica al chico.',
    body: `A veces un inmueble está a nombre de un hijo menor: lo heredó, se lo donaron los abuelos o los padres lo compraron a su nombre. Venderlo no es tan simple como que firmen los padres.

La regla: los padres necesitan autorización judicial para disponer de bienes del hijo menor. Si venden sin autorización, el acto puede declararse nulo si perjudica al hijo. Eso pone en riesgo al comprador, que podría perder la propiedad.

Cómo se pide: con abogado, ante el juzgado que corresponda, explicando por qué la venta conviene al menor y qué se hará con el dinero. Suele intervenir el Ministerio Público y puede pedirse una tasación. El juez puede ordenar que el dinero se deposite o se invierta de una forma determinada.

Para el comprador: no hay forma segura de comprar sin la autorización judicial. Que el escribano la vea antes del boleto, o que el boleto quede condicionado a obtenerla con plazos realistas.

Qué hacer ahora: si vendés algo de tu hijo, iniciá la autorización antes de salir a vender o en paralelo. Si comprás, pedí que te muestren la resolución del juez.`,
    watchOut: [
      'Los padres te dicen que «al ser los padres, firman ellos y listo».',
      'No hay expediente iniciado para la autorización.',
      'El menor cumple dieciocho pronto y quieren esperar sin dejarlo escrito.',
    ],
    sources: [`${CCYC}, art. 692 (actos que necesitan autorización judicial)`],
    confidence: 'alta',
    confirmWith: ['abogado', 'escribano'],
    reviewed: REV,
  },
  {
    id: 'riesgo-capacidad-restringida-apoyos',
    title: 'El vendedor tiene capacidad restringida, demencia o un apoyo designado',
    terms: ['capacidad restringida', 'incapaz', 'demencia', 'alzheimer', 'apoyo judicial', 'curatela', 'no esta lucido', 'insania'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Si el vendedor tiene una sentencia que restringe su capacidad, o no comprende lo que firma, la venta puede ser anulada. Hay que ver la sentencia y, en general, pedir autorización judicial.',
    body: `Un juez puede restringir la capacidad de una persona para ciertos actos (por ejemplo, vender inmuebles) y designarle apoyos o, excepcionalmente, un curador. Los apoyos ayudan a la persona a decidir; no son un simple «firmante en su nombre».

Por qué importa: los actos que la persona realiza en contra de lo que dice la sentencia pueden anularse. Y aunque no haya sentencia, si quien vende no comprende lo que firma (por ejemplo, demencia avanzada), la venta puede ser atacada después por los familiares.

Cómo se detecta: la sentencia de restricción se inscribe en el registro de las personas y el escribano puede verificarla. Además, el escribano evalúa el discernimiento de quien firma en el momento del acto.

Cómo se resuelve: hay que leer la sentencia para saber qué actos requieren apoyo o autorización. En general, vender un inmueble de una persona con capacidad restringida necesita autorización judicial.

Qué hacer ahora: si el vendedor es una persona mayor o enferma y notás que no entiende lo que pasa, frená y hablá con el escribano. Si vendés en nombre de un familiar con sentencia, consultá con un abogado qué permite y qué no.`,
    watchOut: [
      'Depende de la provincia y del caso concreto: confirmalo con tu escribano o abogado antes de firmar.',
      'El vendedor no reconoce a las personas o no sabe qué está firmando.',
      'Un familiar maneja todo «porque el abuelo ya no está bien».',
      'Existe un juicio de capacidad en trámite.',
    ],
    sources: [`${CCYC}, art. 32 (persona con capacidad restringida)`, `${CCYC}, art. 43 (sistemas de apoyo)`],
    confidence: 'media',
    confirmWith: ['abogado', 'escribano'],
    reviewed: REV,
  },
  {
    id: 'riesgo-adulto-mayor-presion',
    title: 'Un adulto mayor vende presionado o muy por debajo del valor',
    terms: ['adulto mayor', 'abuelo vende', 'jubilado vende', 'lo presionan', 'abuso', 'precio vil', 'lesion', 'aprovechamiento'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Una venta hecha aprovechando la necesidad, la debilidad o la inexperiencia de alguien, con un precio muy desproporcionado, puede anularse o modificarse.',
    body: `Las personas mayores son blanco frecuente de presiones: familiares que apuran la venta, compradores que ofrecen un precio muy bajo aprovechando una urgencia, o terceros que se ganan su confianza.

La ley prevé la figura de la lesión: si una parte obtiene una ventaja patrimonial evidentemente desproporcionada explotando la necesidad, la debilidad psíquica o la inexperiencia de la otra, se puede pedir la nulidad o el reajuste del acto. Si la desproporción es notable, la ley presume la explotación salvo prueba en contrario. Además, Argentina adhirió a la convención interamericana que protege los derechos de las personas mayores.

Para el comprador: comprar muy barato a una persona mayor en situación vulnerable puede terminar en un juicio y en perder la operación.

Para la familia: si ves que alguien mayor está por vender en condiciones raras, hablá con él, con el escribano y, si hace falta, con un abogado. El escribano puede negarse a autorizar si duda del discernimiento o de la libertad de quien firma.

Qué hacer ahora: pedí una tasación independiente, que la persona mayor tenga tiempo y asesoramiento propio, y que el dinero vaya a una cuenta a su nombre.`,
    watchOut: [
      'El precio está muy por debajo del mercado y hay apuro inexplicable.',
      'Un tercero habla y decide por la persona mayor.',
      'El dinero no va a una cuenta a nombre del vendedor.',
    ],
    sources: [`${CCYC}, art. 332 (lesión)`, 'Ley 27.360, Convención Interamericana sobre la Protección de los Derechos Humanos de las Personas Mayores'],
    confidence: 'alta',
    confirmWith: ['abogado', 'escribano'],
    reviewed: REV,
  },

  // ── Poderes y representación ────────────────────────────────────────────────
  {
    id: 'riesgo-poder-especial-general',
    title: 'Vende un apoderado: ¿alcanza con un poder general?',
    terms: ['poder', 'apoderado', 'poder general', 'poder especial', 'firma por poder', 'facultades', 'representante'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Para vender un inmueble el poder tiene que ser por escritura pública y dar facultades expresas. Un poder general de administración no alcanza.',
    body: `Cuando el dueño no puede firmar (vive lejos, está enfermo, viaja), puede dar un poder. Pero no cualquier poder sirve para vender una propiedad.

Las reglas: el poder tiene que otorgarse con la misma forma que el acto a realizar; como la venta de un inmueble se hace por escritura pública, el poder también. Y las facultades se interpretan de forma restrictiva: un poder conferido en términos generales solo sirve para administración ordinaria. Para vender o hipotecar hacen falta facultades expresas, y lo prudente es que el poder identifique el inmueble.

Qué revisa el escribano: que el poder sea auténtico, que dé facultades suficientes para ese acto, que esté vigente (no revocado ni extinguido por muerte del poderdante) y que el apoderado sea quien dice ser. Si el poder se otorgó en otra jurisdicción o en el exterior, revisa además su legalización o apostilla.

Para el comprador: el riesgo está en poderes viejos, generales o de dudosa vigencia.

Qué hacer ahora: pedí copia del poder antes del boleto y que el escribano confirme su suficiencia y vigencia. Si sos vendedor y vas a dar poder, que sea especial para esta operación.`,
    watchOut: [
      'El poder es «general amplio de administración» y no menciona vender.',
      'El poder tiene muchos años y nadie sabe si el poderdante vive.',
      'El apoderado se niega a que el escribano consulte al poderdante.',
    ],
    sources: [`${CCYC}, art. 363 (forma del apoderamiento)`, `${CCYC}, art. 375 (poder general y facultades expresas)`, `${CCYC}, art. 1017 (escritura pública)`],
    confidence: 'alta',
    confirmWith: ['escribano'],
    reviewed: REV,
  },
  {
    id: 'riesgo-poder-falso-revocado',
    title: 'Poder falso, vencido o revocado: cómo se detecta',
    terms: ['poder falso', 'poder revocado', 'poder vencido', 'poder trucho', 'revocacion de poder', 'vigencia del poder', 'el dueno no sabe'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Un poder puede ser falsificado, haber sido revocado o haberse extinguido por la muerte del poderdante. El escribano tiene que verificarlo antes de la firma.',
    body: `Una de las maniobras de fraude más usadas es vender con un poder falso o revocado. El comprador ve un papel que parece en regla, pero el dueño real nunca dio ese poder o lo revocó.

Cómo se extingue un poder: por cumplirse el acto, por revocación, por renuncia del apoderado, o por la muerte del poderdante o del apoderado (salvo excepciones). Las revocaciones tienen que comunicarse a los terceros por medios idóneos; si no, no les son oponibles salvo que las conocieran.

Cómo se verifica: el escribano pide la copia auténtica del poder (no una fotocopia), consulta con la escribanía que lo otorgó sobre su vigencia, y en algunas jurisdicciones puede consultar registros de revocaciones que llevan los colegios de escribanos (por ejemplo, el de la Ciudad de Buenos Aires). También puede pedir certificado de que el poderdante vive o comunicarse con él.

Si hay dudas: lo más seguro es que el titular ratifique o firme en persona, o que se le consulte directamente por un medio verificable.

Qué hacer ahora: nunca aceptes un poder en fotocopia ni que el apoderado reciba el dinero sin que el escribano haya verificado el poder. Si no podés hablar con el dueño real de ningún modo, es una señal de alerta seria.`,
    watchOut: [
      'Solo te muestran una fotocopia o una foto del poder.',
      'El apoderado no permite ningún contacto con el titular.',
      'El poder se otorgó en otra provincia y nadie verificó la escribanía de origen.',
      'El apoderado pide el pago a una cuenta suya, no del titular.',
    ],
    sources: [`${CCYC}, art. 380 (extinción del poder)`, `${CCYC}, art. 381 (oponibilidad de la revocación)`, 'Colegio de Escribanos de la Ciudad de Buenos Aires, Registro de Revocaciones de Poderes'],
    confidence: 'media',
    confirmWith: ['escribano'],
    reviewed: REV,
  },
  {
    id: 'riesgo-poder-irrevocable',
    title: 'Me ofrecen comprar con un «poder irrevocable» o que sigue después de la muerte',
    terms: ['poder irrevocable', 'poder post mortem', 'mandato irrevocable', 'sigue despues de la muerte', 'poder despues de fallecer'],
    audience: 'BUY',
    kind: 'risk',
    botOnly: true,
    summary: 'El poder irrevocable solo existe en casos puntuales que fija la ley. No reemplaza la escritura ni la sucesión, y suele usarse en maniobras dudosas.',
    body: `A veces se ofrece una operación donde, en vez de escriturar, te dan un «poder irrevocable» para que «después escritures cuando quieras», o un poder que supuestamente sigue valiendo aunque el dueño muera.

Qué dice la ley: un poder se extingue con la muerte del representado, salvo que se haya conferido para actos especialmente determinados y en razón de un interés legítimo del representante, de un tercero o común. Un mandato puede pactarse como irrevocable solo en esos supuestos. Y el mandato destinado a ejecutarse después de la muerte del mandante es nulo si no puede valer como testamento.

El problema práctico: mientras no escritures, el inmueble sigue a nombre del vendedor. Le pueden llegar embargos, inhibiciones o problemas de sucesión, y si el poder no encaja en los casos de la ley, podés quedarte sin nada.

Cuándo tiene sentido: en casos limitados, con un escribano que lo diseñe para una operación concreta y por un plazo breve.

Qué hacer ahora: si te ofrecen comprar «con poder» en lugar de escritura, preguntá por qué no se escritura directamente. Hacé revisar el poder por el escribano antes de pagar.`,
    watchOut: [
      'Te dicen que con el poder irrevocable «ya sos dueño».',
      'El vendedor no quiere escriturar y propone el poder como solución.',
      'El poder se otorgó hace años y el poderdante es una persona mayor o enferma.',
    ],
    sources: [`${CCYC}, art. 380 (extinción del poder; excepción por interés legítimo)`, `${CCYC}, art. 1330 (mandato irrevocable)`],
    confidence: 'alta',
    confirmWith: ['escribano', 'abogado'],
    reviewed: REV,
  },
  {
    id: 'riesgo-vendedor-en-exterior',
    title: 'El vendedor o un heredero vive en el exterior: poder y apostilla',
    terms: ['vive afuera', 'vive en el exterior', 'apostilla', 'poder desde el exterior', 'consulado', 'heredero en el exterior', 'vendedor en espana'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Quien vive afuera puede vender con un poder otorgado en el exterior, que necesita apostilla o legalización consular y, a veces, traducción. Lleva tiempo y hay que planificarlo.',
    body: `Es muy común que un titular o un heredero viva en otro país. Puede vender sin viajar, pero hay que hacer bien el poder.

Opciones: otorgar el poder ante el consulado argentino, o ante un notario del país donde vive. En el segundo caso, si ese país es parte de la Convención de La Haya sobre apostilla (Argentina lo es), el documento se apostilla; si no, se legaliza por vía consular. Si está en otro idioma, se traduce con traductor público y suele legalizarse esa traducción. En algunas jurisdicciones, además, se protocoliza en una escribanía local.

Qué cuidar: que el poder tenga facultades expresas para vender ese inmueble y, si corresponde, para dar el asentimiento conyugal; que mencione cobrar el precio y cómo; y que no haya vencido ni se haya revocado.

Tiempos: entre turnos consulares, envíos y apostillas, puede llevar semanas. Conviene empezarlo antes de firmar el boleto.

Qué hacer ahora: pedile al escribano que te mande el texto del poder para que la persona en el exterior lo firme tal cual. Si comprás, que el escribano revise el poder antes de fijar fecha de escritura.`,
    watchOut: [
      'El poder se firmó afuera sin apostilla ni legalización.',
      'El poder no menciona el inmueble ni la facultad de cobrar.',
      'El titular en el exterior no responde mensajes de nadie salvo del apoderado.',
    ],
    sources: ['Ley 23.458 (aprobación de la Convención de La Haya sobre supresión de la legalización, apostilla)', `${CCYC}, art. 363 (forma del apoderamiento)`],
    confidence: 'media',
    confirmWith: ['escribano'],
    reviewed: REV,
  },
  {
    id: 'riesgo-vende-sociedad',
    title: 'La propiedad es de una empresa o sociedad: quién firma y qué pedir',
    terms: ['sociedad', 'empresa vende', 'a nombre de una sociedad', 'srl', 'sociedad anonima', 'acta de directorio', 'estatuto', 'persona juridica'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Cuando vende o compra una sociedad, el escribano verifica estatuto, autoridades vigentes y la decisión interna que autoriza la operación. Si falla algo, la venta puede ser atacada.',
    body: `Muchos inmuebles (oficinas, locales, depósitos, a veces casas) están a nombre de sociedades. La sociedad vende a través de su representante legal, pero eso no alcanza por sí solo.

Qué revisa el escribano: que la sociedad exista y esté inscripta, el estatuto o contrato social, quiénes son las autoridades vigentes y si su mandato no venció, y si para vender un inmueble hace falta una decisión del directorio, la gerencia o la asamblea de socios, según el tipo de sociedad y lo que diga el estatuto. También pide los certificados de inhibición de la sociedad.

Riesgos frecuentes: autoridades con mandato vencido, actas que faltan, socios en conflicto, sociedades con deudas fiscales o en concurso, o el inmueble como único activo de una sociedad con problemas.

Para compras grandes: a veces se ofrece comprar las acciones de la sociedad en lugar del inmueble. Eso significa comprar también todas sus deudas y contingencias, y requiere un análisis más profundo con contador y abogado.

Qué hacer ahora: pedí desde el principio estatuto, última designación de autoridades inscripta y el acta que aprueba la venta. El escribano te dirá qué falta.`,
    watchOut: [
      'El que firma dice ser socio pero no figura como representante.',
      'No hay acta que apruebe la venta.',
      'Te proponen comprar las acciones de la sociedad para «ahorrar impuestos».',
    ],
    sources: ['Ley 19.550, General de Sociedades', `${CCYC}, personas jurídicas privadas (Libro I, Título II)`],
    confidence: 'media',
    confirmWith: ['escribano', 'contador', 'abogado'],
    reviewed: REV,
  },
  {
    id: 'riesgo-vende-fideicomiso',
    title: 'Vende un fideicomiso: quién es el dueño y qué revisar',
    terms: ['fideicomiso', 'fiduciario', 'fiduciante', 'beneficiario', 'contrato de fideicomiso', 'vende el fideicomiso'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'En un fideicomiso el inmueble está a nombre del fiduciario, que vende según lo que diga el contrato. Hay que revisar el contrato, las facultades y las deudas del fideicomiso.',
    body: `En un fideicomiso, una persona (fiduciante) transmite bienes a otra (fiduciario), que los administra en beneficio de otros (beneficiarios) y los transmite al final del plazo o condición. Es muy usado en desarrollos inmobiliarios y también en planificación familiar.

Quién vende: el fiduciario, que es el titular registral del inmueble mientras dura el fideicomiso. Pero solo puede hacerlo dentro de lo que el contrato permite y con las conformidades que el contrato exija.

Qué se revisa: el contrato de fideicomiso y sus modificaciones, quién es hoy el fiduciario y si su designación está vigente, si el contrato exige el acuerdo de fiduciantes o beneficiarios, y si el fideicomiso tiene deudas. Las deudas del fideicomiso se pagan solo con sus bienes; si esos bienes no alcanzan, se liquida.

Riesgos: fideicomisos con conflictos entre inversores, con obra sin terminar o insolventes; fiduciarios reemplazados; contratos que no se inscribieron.

Qué hacer ahora: pedí copia del contrato y de las actas relevantes, y que el escribano verifique las facultades del fiduciario. Si es un desarrollo, mirá también la ficha de compra en pozo.`,
    watchOut: [
      'Nadie te muestra el contrato de fideicomiso.',
      'Hay reclamos de inversores o la obra está parada.',
      'El fiduciario cambió hace poco.',
    ],
    sources: [`${CCYC}, art. 1666 (contrato de fideicomiso)`, `${CCYC}, art. 1687 (deudas y liquidación)`, `${CCYC}, art. 1675 (rendición de cuentas)`],
    confidence: 'alta',
    confirmWith: ['escribano', 'abogado'],
    reviewed: REV,
  },

  // ── Fraudes y falsificaciones ──────────────────────────────────────────────
  {
    id: 'riesgo-doble-venta',
    title: 'El vendedor le vendió la misma propiedad a otra persona',
    terms: ['vendio dos veces', 'doble venta', 'vendio a otro', 'otro comprador', 'misma propiedad dos veces', 'dos boletos'],
    audience: 'BUY',
    kind: 'risk',
    botOnly: true,
    summary: 'Puede pasar entre el boleto y la escritura. En general prevalece quien escritura e inscribe primero, con matices para el comprador de buena fe con posesión. Es delito.',
    body: `La doble venta ocurre cuando el vendedor firma boleto con dos compradores, o firma boleto con uno y escritura con otro. Suele aparecer cuando pasa mucho tiempo entre boleto y escritura.

Quién gana: en general, quien obtiene primero la escritura, la tradición (la entrega de la posesión) y la inscripción en el Registro. Entre dos compradores con boleto, pesan la buena fe, la fecha cierta y quién tiene la posesión. Cada caso se analiza; no hay una regla única.

Cómo se reduce el riesgo: (1) acortar el tiempo entre boleto y escritura; (2) certificar las firmas del boleto para que tenga fecha cierta; (3) en lo posible, recibir la posesión; (4) que el escribano pida los certificados registrales, que reservan la prioridad mientras están vigentes.

Es delito: vender como propio un bien que ya se comprometió con otro puede encuadrar como defraudación.

Qué hacer ahora: si sospechás que te vendieron algo que ya habían vendido, pedí un informe de dominio actualizado, juntá boleto y recibos, y consultá con un abogado. Si el vendedor desaparece, hacé la denuncia penal.`,
    watchOut: [
      'Pasan meses desde el boleto y el vendedor demora la escritura con excusas.',
      'Ves visitas o carteles en la propiedad después de firmar.',
      'El boleto no tiene firmas certificadas.',
    ],
    sources: ['Código Penal, art. 173 incs. 9 y 11 (defraudaciones)', `${CCYC}, art. 1170 (boleto de compraventa)`, 'Ley 17.801, arts. 23 a 25 (certificados y reserva de prioridad)'],
    confidence: 'media',
    confirmWith: ['escribano', 'abogado'],
    reviewed: REV,
  },
  {
    id: 'riesgo-falso-propietario',
    title: 'Alguien se hace pasar por el dueño (suplantación de identidad)',
    terms: ['falso dueno', 'falso propietario', 'suplantacion de identidad', 'dni falso', 'se hizo pasar', 'me quieren estafar', 'documento falso'],
    audience: 'BUY',
    kind: 'risk',
    botOnly: true,
    summary: 'Hay estafas donde un impostor con DNI falso «vende» la propiedad de otro, a menudo de alguien mayor, ausente o fallecido. La verificación de identidad del escribano es clave.',
    body: `La maniobra: alguien consigue los datos del titular real (por ejemplo, una persona mayor, alguien que vive afuera o que murió) y con un DNI falso o adulterado se presenta como dueño. Suele elegir inmuebles desocupados o terrenos.

Qué puede pasar: si el verdadero dueño no intervino, el acto es nulo. La ley protege al subadquirente de buena fe y a título oneroso en ciertos casos, pero no cuando el acto se hizo sin intervención del titular del derecho. Es decir: el comprador del impostor puede perder el inmueble y quedar reclamando la plata.

Cómo se detecta: el escribano verifica la identidad de quien firma (documento, controles disponibles, consultas), compara firmas con el título y pregunta datos que solo el dueño sabría. Señales: urgencia, precio bajo, inmueble desocupado, vendedor que no conoce detalles de la propiedad.

Qué hacer ahora: elegí vos al escribano. Pedí ver el título original. Si podés, hablá con vecinos o con el encargado. No pagues nada fuera de la escribanía. Si sospechás, frená y avisá al escribano; si ya pagaste, hacé la denuncia penal de inmediato.`,
    watchOut: [
      'Depende de la provincia y del caso concreto: confirmalo con tu escribano o abogado antes de firmar.',
      'El vendedor no sabe detalles básicos de la propiedad o del barrio.',
      'Inmueble desocupado o terreno, y el titular sería una persona mayor o que vive afuera.',
      'Precio muy bajo con urgencia por cobrar en efectivo.',
      'Insisten en usar «su» escribano y no aceptan el tuyo.',
    ],
    sources: [`${CCYC}, art. 392 (efectos de la nulidad frente a subadquirentes)`, 'Código Penal, art. 172 (estafa) y art. 292 (falsificación de documentos)'],
    confidence: 'alta',
    confirmWith: ['escribano', 'abogado'],
    reviewed: REV,
  },
  {
    id: 'riesgo-falso-escribano-cbu',
    title: '«El escribano me pidió transferir a otra cuenta»: estafa por mail o WhatsApp',
    terms: ['transferir a otra cuenta', 'cambio de cbu', 'cambio de alias', 'falso escribano', 'escribania falsa', 'el escribano me pidio transferir', 'mail falso', 'whatsapp escribano'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Una estafa frecuente: alguien se hace pasar por el escribano, la inmobiliaria o el vendedor y manda una cuenta nueva para la seña o el saldo. Siempre confirmá por un canal que ya conocías.',
    body: `Cómo funciona: los estafadores hackean o imitan un mail, crean un perfil de WhatsApp con la foto del escribano o de la inmobiliaria, o arman una escribanía falsa con web y oficina temporaria. Justo antes de un pago, avisan que «cambió la cuenta», que «el banco tuvo un problema» o que hay que transferir a nombre de un tercero.

Por qué funciona: el mensaje llega en el momento esperado, con datos reales de la operación y presión de tiempo.

Cómo protegerte: (1) acordá desde el principio, por escrito y en persona, a qué cuenta y a nombre de quién se paga; (2) desconfiá de cualquier cambio de cuenta, aunque venga del mismo mail; (3) confirmá llamando a un teléfono que ya tenías, no al que viene en el mensaje; (4) verificá que el escribano esté matriculado en el colegio de escribanos de la jurisdicción; (5) la plata va al titular del inmueble o a donde el escribano indique en persona.

Si ya transferiste: llamá ya a tu banco para pedir que intente frenar o recuperar la transferencia, avisale al banco receptor, hacé la denuncia penal y avisale al escribano real. Las primeras horas importan.

Qué hacer ahora: definí hoy con el escribano real el protocolo de pagos.`,
    watchOut: [
      'Te piden transferir a una cuenta a nombre de alguien que no es el vendedor ni el escribano.',
      'El mail viene de una dirección apenas distinta de la habitual.',
      'Un WhatsApp nuevo con la foto del escribano te apura para pagar hoy.',
      'La escribanía no aparece en el colegio de escribanos o tiene otra dirección.',
    ],
    sources: ['Código Penal, art. 172 (estafa)', 'Colegios de Escribanos provinciales y de la Ciudad de Buenos Aires: verificación de matrícula'],
    confidence: 'media',
    confirmWith: ['escribano', 'abogado'],
    reviewed: REV,
  },
  {
    id: 'riesgo-documentos-apocrifos',
    title: 'Escritura, plano o certificado que podría ser falso',
    terms: ['escritura falsa', 'plano falso', 'certificado falso', 'documento trucho', 'apocrifo', 'adulterado', 'papeles truchos', 'libre deuda falso'],
    audience: 'BUY',
    kind: 'risk',
    botOnly: true,
    summary: 'Se falsifican escrituras, planos aprobados, libre deudas y certificados. La defensa es que el escribano pida todo directamente a los organismos, no aceptar copias que trae el vendedor.',
    body: `Las falsificaciones más comunes en operaciones son: copias de escrituras adulteradas (otro titular, otra superficie), planos con un sello de aprobación falso, libre deudas de expensas o impuestos inventados, certificados registrales viejos o alterados y poderes truchos.

Por qué importa: si comprás en base a un documento falso, podés quedarte sin el inmueble, con deudas ocultas o con una construcción que no se puede regularizar. Falsificar y usar documentos falsos es delito.

Cómo se reduce el riesgo: el escribano pide los certificados directamente al Registro de la Propiedad, al catastro y a los organismos de recaudación; no usa los que trae el vendedor. Los libre deudas de expensas se piden por escrito a la administración y se puede confirmar llamando. Los planos se verifican en el municipio. Las escrituras anteriores se cotejan con el protocolo o con el Registro.

Señales: papeles con errores de tipeo, sellos borrosos, fechas que no coinciden, documentos que el vendedor no quiere que se verifiquen.

Qué hacer ahora: que el escribano obtenga por su cuenta todos los certificados. Si algo no coincide, no sigas sin una explicación verificable.`,
    watchOut: [
      'El vendedor insiste en que uses los certificados que él ya sacó.',
      'El plano tiene sello de aprobación pero el municipio no lo encuentra.',
      'La superficie o el titular difieren entre la escritura y el informe de dominio.',
    ],
    sources: ['Código Penal, arts. 292 y 296 (falsificación y uso de documentos falsos)', 'Ley 17.801, art. 23 (certificados registrales)'],
    confidence: 'alta',
    confirmWith: ['escribano'],
    reviewed: REV,
  },
  {
    id: 'riesgo-aviso-enganoso',
    title: 'Aviso con precio demasiado bueno, falsa inmobiliaria o «alquiler» que se vende',
    terms: ['precio muy bajo', 'aviso falso', 'falsa inmobiliaria', 'publicacion enganosa', 'demasiado barato', 'piden sena sin ver', 'estafa aviso', 'corredor trucho'],
    audience: 'BUY',
    kind: 'risk',
    botOnly: true,
    summary: 'Avisos con precios imposibles, fotos copiadas o «inmobiliarias» sin matrícula suelen buscar una seña rápida. Nunca pagues sin ver, sin verificar al titular y sin escribano.',
    body: `Las estafas con avisos tienen un patrón: un precio muy por debajo del mercado, fotos lindas (muchas veces copiadas de otra publicación), un «dueño que está afuera» o una «inmobiliaria» que pide una reserva por transferencia para «no perder la oportunidad».

Variantes: el inquilino que publica como si fuera el dueño la casa que alquila; personas que muestran una propiedad ajena; falsos corredores sin matrícula; avisos que ocultan que se vende solo posesión, una parte indivisa o algo con ocupantes.

Cómo verificar: pedí la dirección exacta y el nombre del titular, y que el escribano pida el informe de dominio antes de pagar; comprobá que el corredor esté matriculado en el colegio de la jurisdicción; visitá la propiedad y hablá con vecinos o encargado; compará el precio con otros similares en VARA.

Regla simple: no se paga ninguna reserva sin haber visto la propiedad, sin saber quién es el titular y sin un recibo firmado por quien corresponde.

Qué hacer ahora: si ya pagaste una reserva a alguien que desapareció, guardá todos los mensajes, hacé la denuncia penal y avisá a tu banco.`,
    watchOut: [
      'El precio está muy por debajo de propiedades similares.',
      'Te piden reservar por transferencia antes de visitar.',
      'El «corredor» no tiene matrícula o no la quiere informar.',
      'Quien muestra la casa no puede explicar por qué no está el dueño.',
    ],
    sources: ['Código Penal, art. 172 (estafa)', 'Ley 24.240, Defensa del Consumidor (información y publicidad)', 'Leyes de corretaje inmobiliario de cada jurisdicción (matrícula obligatoria)'],
    confidence: 'media',
    confirmWith: ['escribano', 'abogado'],
    reviewed: REV,
  },
  {
    id: 'riesgo-ya-pague-estafa',
    title: 'Ya pagé y creo que me estafaron: qué hacer ahora',
    terms: ['me estafaron', 'ya pague', 'me robaron la sena', 'denuncia penal', 'no aparece el vendedor', 'perdi la plata', 'fraude', 'estafa'],
    audience: 'BUY',
    kind: 'risk',
    botOnly: true,
    summary: 'Actuá rápido: banco, denuncia penal, pruebas y abogado. Las primeras horas pueden permitir frenar una transferencia o identificar a los responsables.',
    body: `Si pagaste y sospechás una estafa, el tiempo juega en contra. Este es el orden práctico:

1) Banco: llamá a tu banco para informar la transferencia y pedir que intente frenarla o recuperarla, y que avise al banco receptor. Pedí constancia del reclamo.

2) Pruebas: guardá todo sin borrar nada: chats, mails (con sus encabezados), audios, comprobantes de transferencia, recibos, el aviso publicado, nombres, teléfonos y la dirección de la propiedad.

3) Denuncia penal: en la fiscalía o comisaría que corresponda, o por los canales de denuncia de delitos informáticos si fue por mail o redes. Llevá las pruebas. La denuncia permite pedir medidas sobre las cuentas receptoras.

4) Escribano: si había uno real, avisale. Si te hicieron firmar algo en una supuesta escribanía, consultá con el colegio de escribanos de la jurisdicción si existe.

5) Abogado: para impulsar la causa penal y evaluar reclamos civiles contra los responsables.

Lo que no conviene: pagar «un poco más para destrabar», negociar a solas con el estafador o borrar conversaciones.

Recuperar el dinero no siempre es posible; actuar rápido mejora las chances.`,
    watchOut: [
      'Te piden más plata para «liberar» la operación.',
      'El supuesto vendedor bloqueó tu número o cambió el aviso.',
      'La cuenta receptora es de una persona sin relación con la operación.',
    ],
    sources: ['Código Penal, art. 172 (estafa) y art. 173 (defraudaciones)', 'Códigos procesales penales de cada jurisdicción (denuncia)'],
    confidence: 'media',
    confirmWith: ['abogado', 'escribano'],
    reviewed: REV,
  },

  // ── Gravámenes y juicios ────────────────────────────────────────────────────
  {
    id: 'riesgo-hipoteca-vigente',
    title: 'La propiedad tiene una hipoteca: ¿se puede comprar igual?',
    terms: ['hipoteca vigente', 'tiene hipoteca', 'cancelar hipoteca', 'hipotecada', 'deuda con el banco', 'levantar hipoteca'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Sí, si se cancela en la misma escritura con parte del precio y con intervención del acreedor. El riesgo está en no saber el saldo real o en hipotecas privadas.',
    body: `Una hipoteca es una garantía sobre el inmueble a favor de un acreedor (un banco o un particular). Sigue al inmueble: si se compra sin cancelarla, el acreedor puede ejecutarlo aunque ahora sea tuyo.

Cómo se resuelve: lo habitual es cancelarla en el mismo acto de la escritura. El escribano pide al acreedor el saldo exacto a la fecha, una parte del precio se usa para pagarlo, y el acreedor firma la cancelación (o entrega la documentación para inscribirla). El resto va al vendedor.

Situaciones más delicadas: hipotecas a favor de particulares que no aparecen; acreedores que demoran la carta de saldo; hipotecas con varias cuotas atrasadas o en ejecución; o hipotecas viejas ya pagadas que nunca se cancelaron en el Registro. En el último caso, la inscripción caduca a los treinta y cinco años si no se renueva, pero antes de eso hay que tramitar la cancelación.

Qué hacer ahora: si el informe de dominio muestra una hipoteca, pedí al vendedor que solicite al acreedor la constancia de saldo. Que el boleto diga que se cancela en la escritura y quién paga los gastos de cancelación.`,
    watchOut: [
      'El vendedor dice que «ya está pagada» pero no tiene la cancelación.',
      'El acreedor es un particular con quien nadie se pudo comunicar.',
      'Hay una ejecución hipotecaria en trámite.',
    ],
    sources: [`${CCYC}, art. 2205 (hipoteca)`, `${CCYC}, art. 2210 (duración de la inscripción, texto según Ley 27.271)`],
    confidence: 'alta',
    confirmWith: ['escribano'],
    reviewed: REV,
  },
  {
    id: 'riesgo-embargo-ejecucion',
    title: 'La propiedad tiene un embargo o está en ejecución judicial',
    terms: ['embargo', 'embargada', 'ejecucion', 'subasta', 'remate', 'juicio contra el vendedor', 'levantar embargo'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Un embargo asegura una deuda en juicio. Para escriturar libre hay que levantarlo, en general pagando y con orden del juez. Comprar en subasta es otro mundo.',
    body: `Un embargo es una medida que un juez ordena sobre el inmueble para asegurar el cobro de una deuda del dueño. Se anota en el Registro. Mientras está vigente, si el inmueble se vende, el acreedor puede igual cobrarse con él.

Cómo se resuelve: el vendedor paga o llega a un acuerdo con el acreedor, se pide al juez el levantamiento y se inscribe. A veces se hace en la misma escritura: el escribano retiene parte del precio para pagar la deuda y obtener el levantamiento. Hay que coordinarlo con el juzgado y el abogado del acreedor.

Plazos: la anotación del embargo caduca a los cinco años si no se reinscribe, salvo que otra ley diga otra cosa. Que esté caduca no significa que la deuda desapareció.

Ejecución y subasta: si el inmueble ya está en ejecución, el vendedor puede quedarse sin poder venderlo libremente. Comprar en subasta judicial tiene reglas propias (no hace falta escritura en ese caso, pero sí revisar ocupación y deudas) y conviene hacerlo con abogado.

Qué hacer ahora: si el informe de dominio muestra un embargo, pedí el número de expediente y el monto reclamado. Que el boleto diga que se levanta antes o en la escritura.`,
    watchOut: [
      'Hay varios embargos de distintos acreedores.',
      'El vendedor no sabe o no dice cuánto debe.',
      'El inmueble ya tiene fecha de subasta.',
    ],
    sources: ['Ley 17.801, art. 37 (caducidad de anotaciones)', `${CCYC}, art. 1017 (excepción de escritura en subasta judicial)`, 'Códigos procesales civiles de cada jurisdicción (embargo y subasta)'],
    confidence: 'alta',
    confirmWith: ['escribano', 'abogado'],
    reviewed: REV,
  },
  {
    id: 'riesgo-anotacion-litis',
    title: 'El informe dice «anotación de litis» o hay un juicio sobre la propiedad',
    terms: ['anotacion de litis', 'litis', 'litigio', 'juicio sobre la propiedad', 'litigioso', 'medida cautelar', 'prohibicion de innovar', 'anotacion preventiva'],
    audience: 'BUY',
    kind: 'risk',
    botOnly: true,
    summary: 'La anotación de litis avisa que hay un juicio que puede afectar la titularidad. Quien compra queda sujeto a lo que resuelva ese juicio.',
    body: `A diferencia del embargo (que asegura una deuda), la anotación de litis se pide cuando hay un juicio que discute un derecho sobre el inmueble: una nulidad de escritura, una escrituración reclamada por otro comprador, una partición de herencia, una simulación. Se anota para que cualquiera que compre sepa que existe ese conflicto.

Por qué importa: si comprás con una litis anotada, no podés alegar que no sabías. Lo que resuelva el juez te puede alcanzar: por ejemplo, si se declara la nulidad del título del vendedor.

Otras anotaciones: también pueden aparecer prohibiciones de innovar o de contratar, u otras medidas cautelares. Cada una tiene efectos distintos.

Cómo se resuelve: hay que ver el expediente, entender qué se reclama y en qué estado está. A veces el vendedor llega a un acuerdo con quien demandó y se levanta la medida. Otras veces conviene esperar o no comprar.

Qué hacer ahora: pedí el número de expediente y que un abogado lo revise. No firmes boleto con una litis anotada sin entender el juicio.`,
    watchOut: [
      'El vendedor dice que «es un juicio viejo que no va a ningún lado».',
      'La litis la pidió un heredero o un ex cónyuge.',
      'Hay más de una medida cautelar anotada.',
    ],
    sources: ['Ley 17.801, Registro de la Propiedad Inmueble (anotaciones de medidas cautelares)', 'Códigos procesales civiles de cada jurisdicción (anotación de litis)', 'Código Penal, art. 173 inc. 9 (vender como libres bienes litigiosos)'],
    confidence: 'media',
    confirmWith: ['abogado', 'escribano'],
    reviewed: REV,
  },
  {
    id: 'riesgo-concurso-quiebra-vendedor',
    title: 'El vendedor está en concurso o quiebra, o le compré justo antes',
    terms: ['concurso preventivo', 'quiebra', 'vendedor quebrado', 'periodo de sospecha', 'ineficacia', 'sindico', 'concursado'],
    audience: 'BUY',
    kind: 'risk',
    botOnly: true,
    summary: 'Si el vendedor quiebra, ciertas ventas hechas antes pueden declararse ineficaces. El comprador de buena fe con boleto en regla tiene protecciones específicas.',
    body: `Si el vendedor (persona o empresa) está en concurso o quiebra, conserva la administración con límites, y para actos que exceden la administración ordinaria necesita autorización judicial de sus bienes: hay un juez y un síndico controlando. Vender requiere autorización judicial.

El riesgo también existe hacia atrás: la ley llama período de sospecha al tiempo entre que la persona dejó de pagar sus deudas y la quiebra. Algunos actos de ese período son ineficaces frente a los acreedores de pleno derecho (por ejemplo, los gratuitos), y otros pueden declararse ineficaces si quien contrató con el fallido conocía su cesación de pagos. Ese período puede retrotraerse hasta dos años antes de la quiebra o del concurso.

Protección del comprador: los boletos de compraventa de fecha cierta a favor de compradores de buena fe que pagaron la parte mínima del precio que fija la ley son oponibles al concurso o quiebra; el juez debe ordenar la escritura.

Cómo se detecta: el certificado de inhibiciones suele mostrar la quiebra; también hay registros judiciales de concursos.

Qué hacer ahora: si el vendedor es una empresa o un comerciante con deudas, pedí que el escribano revise inhibiciones y concursos. Si ya firmaste boleto y el vendedor quebró, presentate con abogado en el expediente.`,
    watchOut: [
      'Depende de la provincia y del caso concreto: confirmalo con tu escribano o abogado antes de firmar.',
      'El vendedor tiene muchos embargos o juicios laborales o comerciales.',
      'Precio muy bajo y apuro por cobrar en efectivo.',
      'El boleto no tiene fecha cierta.',
    ],
    sources: ['Ley 24.522, Concursos y Quiebras, arts. 116, 118 y 119 (período de sospecha e ineficacia)', 'Ley 24.522, art. 146 (boletos de compraventa)', `${CCYC}, art. 1171 (oponibilidad del boleto en el concurso o quiebra)`],
    confidence: 'media',
    confirmWith: ['abogado', 'escribano'],
    reviewed: REV,
  },
  {
    id: 'riesgo-fraude-acreedores-simulacion',
    title: 'Venta a un familiar para escapar de deudas: fraude y simulación',
    terms: ['fraude a los acreedores', 'simulacion', 'testaferro', 'venta simulada', 'vender para no pagar', 'poner a nombre de otro', 'accion revocatoria'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Si alguien vende o pone a nombre de otro para perjudicar a sus acreedores, la venta puede declararse inoponible o simulada. El comprador puede verse afectado.',
    body: `Una maniobra frecuente: una persona con deudas o juicios «vende» la casa a un familiar o a un amigo, o la pone a nombre de otro, para que sus acreedores no la puedan embargar.

Qué dice la ley: los acreedores pueden pedir que se declare inoponible frente a ellos un acto hecho en fraude de sus derechos, si se cumplen los requisitos legales. Y si la venta es simulada (no hubo precio real, o el verdadero dueño es otro), se puede pedir que se declare la simulación.

Por qué te importa si comprás: si comprás a alguien que recibió el inmueble por una de estas maniobras, podés quedar envuelto en el juicio. La protección del tercero depende de su buena fe y de si pagó un precio real, entre otras cosas.

Cómo se detecta: en el estudio de títulos, transmisiones recientes entre familiares, precios bajos o ventas hechas justo antes de un juicio. También certificados de inhibición y juicios contra el titular anterior.

Qué hacer ahora: si ves que el vendedor compró hace poco a un familiar o a precio bajo, preguntá el motivo y pedí que el escribano revise los antecedentes. Si sos acreedor y te pasó, consultá con un abogado.`,
    watchOut: [
      'La propiedad pasó entre familiares poco antes de que la vendan.',
      'El titular anterior tenía juicios o deudas importantes.',
      'El precio de la venta anterior es muy bajo.',
    ],
    sources: [`${CCYC}, arts. 338 a 342 (acción de inoponibilidad por fraude)`, `${CCYC}, arts. 333 a 337 (simulación)`],
    confidence: 'alta',
    confirmWith: ['abogado', 'escribano'],
    reviewed: REV,
  },

  // ── Deudas y estado del inmueble ────────────────────────────────────────────
  {
    id: 'riesgo-expensas-adeudadas',
    title: 'El vendedor debe expensas: ¿las termino pagando yo?',
    terms: ['expensas adeudadas', 'deuda de expensas', 'debe expensas', 'expensas atrasadas', 'juicio de expensas', 'expensas extraordinarias'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'En propiedad horizontal, el nuevo dueño puede tener que responder por expensas anteriores a su compra. Por eso se exige libre deuda y se retiene si hace falta.',
    body: `Las expensas en un edificio o conjunto son una de las deudas que más sorprenden. La ley dice que los propietarios no se liberan del pago de expensas, aun las devengadas antes de su adquisición, por haber vendido. En la práctica, el consorcio puede reclamar las deudas de la unidad al nuevo propietario, además del anterior.

Además, también están obligados los poseedores por cualquier título (por ejemplo, quien ya entró con boleto).

Cómo se protege el comprador: el escribano pide a la administración del consorcio un certificado de deuda de expensas a la fecha de la escritura. Si hay deuda, se cancela con parte del precio o se retiene. Conviene pedir también las actas recientes: pueden mostrar expensas extraordinarias aprobadas pero no facturadas, o juicios del consorcio.

Juicios del consorcio: si el edificio tiene juicios (laborales, por daños), las condenas pueden terminar en expensas extraordinarias que va a pagar quien sea dueño en ese momento.

Qué hacer ahora: pedí el certificado de deuda de la administración, las últimas expensas y las actas del último año. Que el boleto diga que las expensas hasta la posesión son del vendedor.`,
    watchOut: [
      'La administración demora o se niega a dar el certificado de deuda.',
      'Las actas mencionan obras grandes, juicios o deudas del consorcio.',
      'El vendedor ofrece pagar «después de la escritura».',
    ],
    sources: [`${CCYC}, art. 2049 (defensas: no liberación por enajenación)`, `${CCYC}, art. 2050 (obligados al pago de expensas)`, `${CCYC}`],
    confidence: 'alta',
    confirmWith: ['escribano'],
    reviewed: REV,
  },
  {
    id: 'riesgo-impuestos-tasas-servicios',
    title: 'Deudas de impuestos, tasas municipales y servicios del inmueble',
    terms: ['impuesto inmobiliario', 'abl', 'tasas municipales', 'deuda de impuestos', 'libre deuda municipal', 'deuda de luz', 'deuda de agua', 'arba'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'El escribano pide certificados de deuda de impuesto inmobiliario, tasas municipales y, según el caso, agua y otros. Lo adeudado se cancela o retiene en la escritura.',
    body: `Además de expensas, el inmueble puede tener deudas de impuesto inmobiliario (provincial o, en la Ciudad de Buenos Aires, el ABL), tasas municipales (alumbrado, barrido, limpieza, servicios generales), agua y cloacas, y a veces contribuciones de mejoras (pavimento, red de gas, cloacas hechas por el municipio).

Por qué importan: varias de estas deudas se reclaman sobre el inmueble y el nuevo dueño puede terminar enfrentándolas. Las contribuciones por obras pueden figurar como deuda aunque el vendedor no lo sepa.

Cómo se maneja: el escribano pide los certificados o informes de deuda a cada organismo antes de escriturar. Lo que se deba se paga con parte del precio o se retiene. Para los servicios de luz, gas e internet, lo habitual es pedir la última factura paga y hacer el cambio de titularidad; las deudas de estos servicios suelen ser personales del titular del servicio, pero pueden demorar la conexión.

Varía por provincia y municipio: qué certificados se piden y qué organismo los da cambia según la jurisdicción.

Qué hacer ahora: si vendés, juntá las últimas boletas pagas de todo. Si comprás, pedí que el escribano te muestre los certificados de deuda antes de firmar.`,
    watchOut: [
      'Depende de la provincia y del caso concreto: confirmalo con tu escribano o abogado antes de firmar.',
      'Hay planes de pago vigentes por deudas viejas.',
      'El municipio hizo obras en la cuadra y nadie sabe si se cobraron.',
      'El inmueble figura con otra superficie o categoría en el impuesto que en la realidad.',
    ],
    sources: ['Ley 17.801, Registro de la Propiedad Inmueble (certificados previos)', 'Códigos fiscales provinciales y ordenanzas municipales de cada jurisdicción'],
    confidence: 'media',
    confirmWith: ['escribano'],
    reviewed: REV,
  },
  {
    id: 'riesgo-barrio-cerrado',
    title: 'Comprar en barrio cerrado o club de campo: deudas, reglamento y aprobación',
    terms: ['barrio cerrado', 'country', 'club de campo', 'barrio privado', 'conjunto inmobiliario', 'expensas del barrio', 'aprobacion del comprador', 'derecho de preferencia'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'En barrios cerrados hay que revisar expensas, reglamento interno, si el barrio está adecuado a la ley, aprobaciones de ingreso y obras que deben respetar normas propias.',
    body: `Los barrios cerrados y clubes de campo tienen su propio mundo de reglas. La ley los llama conjuntos inmobiliarios y prevé que se sometan al régimen de propiedad horizontal; muchos barrios viejos están organizados de otra manera (por ejemplo, con una asociación civil y lotes independientes) y su adecuación puede variar.

Qué revisar: (1) deuda de expensas del barrio, que suelen ser altas; (2) el reglamento: qué se puede construir, alquilar o modificar, y si exige aprobación del nuevo propietario; (3) si el reglamento prevé un derecho de preferencia a favor del consorcio o de otros propietarios: la ley permite establecerlo, aunque no impedir la venta; (4) si la casa respeta las normas constructivas del barrio y tiene planos aprobados por el barrio y por el municipio; (5) juicios o deudas de la entidad del barrio.

Para terrenos en barrios nuevos: si el barrio tiene aprobación definitiva del municipio y la provincia, si hay infraestructura terminada y si los lotes ya tienen matrícula propia.

Qué hacer ahora: pedí al vendedor el libre deuda del barrio, el reglamento vigente y las actas recientes. Preguntá a la administración qué trámite exige para el ingreso del comprador.`,
    watchOut: [
      'Depende de la provincia y del caso concreto: confirmalo con tu escribano o abogado antes de firmar.',
      'Antes de firmar, que tu escribano revise el reglamento, las deudas del barrio y el trámite de aprobación.',
      'El barrio no tiene aprobación definitiva o los lotes no tienen matrícula propia.',
      'La casa tiene ampliaciones que el barrio no aprobó.',
      'Expensas extraordinarias por obras aprobadas recientemente.',
    ],
    sources: [`${CCYC}, art. 2075 (conjuntos inmobiliarios: marco legal)`, `${CCYC}, art. 2085 (transmisión de unidades y derecho de preferencia)`, 'Normativa provincial y municipal sobre urbanizaciones cerradas'],
    confidence: 'media',
    confirmWith: ['escribano', 'arquitecto'],
    reviewed: REV,
  },
  {
    id: 'riesgo-obras-financiadas-pendientes',
    title: 'La casa tiene obras o reformas con deudas a contratistas o en cuotas',
    terms: ['obra sin pagar', 'deuda con el constructor', 'reforma en cuotas', 'contratista', 'paneles solares en cuotas', 'obra pendiente'],
    audience: 'BUY',
    kind: 'risk',
    botOnly: true,
    summary: 'Reformas o instalaciones financiadas pueden dejar deudas, reclamos de contratistas o equipos que no son del vendedor. Hay que preguntar y dejarlo escrito.',
    body: `A veces el vendedor hizo reformas o instaló equipos (calefacción, aire, paneles, ascensor en un PH chico, piscina) que todavía está pagando, o que tiene en reclamo con el contratista. Otras veces hay equipos en comodato o alquiler que no se incluyen en la venta.

Por qué importa: el contratista impago puede iniciar juicio y pedir medidas sobre el inmueble; los equipos con financiamiento pueden ser retirados; y si una obra quedó a medias, vas a heredar el problema y el costo.

Cómo detectarlo: preguntá qué obras se hicieron en los últimos años, quién las hizo, si están pagas, y pedí facturas o constancias. Mirá si hay obra en curso o materiales acopiados. En el informe de dominio pueden aparecer embargos si ya hay juicio.

Cómo se mitiga: el boleto debe detallar qué se incluye (equipos, artefactos, instalaciones) y que el vendedor declara que no hay deudas por obras ni reclamos de contratistas. Si hay deudas, se cancelan antes o en la escritura.

Qué hacer ahora: pedí al vendedor una lista escrita de obras recientes y de equipos incluidos. Si algo es reciente o importante, pedí que un arquitecto lo revise.`,
    watchOut: [
      'Confirmá con tu escribano el estado de cada obra y de su deuda antes de firmar.',
      'Obra recién terminada y el vendedor no tiene facturas.',
      'Equipos con etiqueta de una empresa de alquiler o financiamiento.',
      'El vendedor vende «porque no puede terminar la obra».',
    ],
    sources: [`${CCYC}, contrato de obra (Libro III, Título IV, Capítulo 6)`, 'Códigos procesales civiles de cada jurisdicción (medidas cautelares)'],
    confidence: 'baja',
    confirmWith: ['abogado', 'arquitecto', 'escribano'],
    reviewed: REV,
  },

  // ── Documentación física ────────────────────────────────────────────────────
  {
    id: 'riesgo-planos-no-coinciden',
    title: 'Lo construido no coincide con los planos aprobados (ampliaciones sin declarar)',
    terms: ['planos', 'plano aprobado', 'ampliacion sin declarar', 'construccion sin plano', 'no esta en planos', 'final de obra', 'empadronamiento', 'regularizar construccion'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Ampliaciones sin declarar son muy comunes. No impiden vender, pero pueden trabar un crédito, generar multas o deudas de tasas, y complicar una reventa.',
    body: `Es de lo más frecuente: un quincho, una habitación en planta alta, un garage cerrado o un local agregado que nunca se declararon en el municipio. El plano aprobado muestra una casa y la realidad es otra.

Por qué importa: los bancos suelen rechazar el crédito si lo construido no coincide con lo aprobado; el municipio puede intimar a regularizar, cobrar multas o derechos de construcción atrasados; y la diferencia puede afectar la valuación fiscal. Si la construcción no respeta normas (retiros, alturas, factor de ocupación), puede no ser regularizable y en casos extremos pedirse la demolición.

Cómo se detecta: pedí el último plano aprobado (o de empadronamiento o «conforme a obra») y compará en la visita. Mirá si hay certificado final de obra. Un arquitecto o maestro mayor de obras puede hacer el relevamiento.

Cómo se resuelve: regularizar con un plano de relevamiento o de ampliación ante el municipio, pagando los derechos que corresponda. Cada municipio tiene sus reglas y a veces regímenes de regularización.

Qué hacer ahora: si comprás, pedí el plano antes del boleto y acordá quién regulariza y quién paga. Si vendés, considerá regularizar antes de publicar: amplía tus compradores.`,
    watchOut: [
      'Depende de la provincia y del caso concreto: confirmalo con tu escribano o abogado antes de firmar.',
      'El vendedor no tiene ningún plano o tiene uno muy viejo.',
      'Hay plantas altas, quinchos o locales que no figuran en el plano.',
      'La construcción invade retiros o está pegada a medianeras sin permiso.',
    ],
    sources: ['Códigos de edificación y ordenanzas municipales de cada jurisdicción', 'Ley 26.209, Catastro Nacional (estado parcelario)'],
    confidence: 'media',
    confirmWith: ['arquitecto', 'escribano'],
    reviewed: REV,
  },
  {
    id: 'riesgo-superficie-mensura',
    title: 'La superficie del título no coincide con la real: mensura y diferencias',
    terms: ['superficie', 'metros no coinciden', 'mensura', 'diferencia de superficie', 'medidas del terreno', 'estado parcelario', 'agrimensor', 'linderos'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Diferencias entre título, plano de mensura y realidad pueden ocultar invasiones de linderos o errores. El agrimensor mide; el escribano define cómo se instrumenta.',
    body: `El título dice una superficie y unas medidas; el catastro puede decir otra; y en el terreno los alambrados o paredes pueden estar en otro lugar. Diferencias chicas son comunes. Las grandes pueden significar un problema serio.

Qué puede haber detrás: un vecino que construyó dentro de tu lote (o al revés), una mensura vieja con errores, una calle o vereda que tomó parte del terreno, o directamente que el lote que te muestran no es el del título.

Cómo se detecta: comparando título, plano de mensura y catastro. Para terrenos y casas, el agrimensor puede verificar medidas y amojonamiento. En muchas provincias existe el certificado o constitución del estado parcelario, que el catastro exige para ciertas operaciones.

Cómo se resuelve: según el caso, una nueva mensura, un acuerdo con el vecino, una rectificación de títulos o, si hay conflicto, un juicio de deslinde.

Qué hacer ahora: en terrenos, campos o casas con diferencias visibles, pedí una verificación de un agrimensor antes del boleto. Que el boleto diga qué pasa si aparecen diferencias de superficie relevantes.`,
    watchOut: [
      'El alambrado o la pared no coinciden con las medidas del plano.',
      'No existe plano de mensura o es muy antiguo.',
      'El vecino usa una parte del terreno desde hace años.',
    ],
    sources: ['Ley 26.209, Catastro Nacional', 'Leyes y disposiciones de catastro de cada provincia'],
    confidence: 'media',
    confirmWith: ['agrimensor', 'escribano'],
    reviewed: REV,
  },
  {
    id: 'riesgo-ph-cochera-unidad-complementaria',
    title: 'Comprar una cochera, baulera o local en un edificio: matrícula y reglamento',
    terms: ['cochera', 'baulera', 'unidad complementaria', 'cochera sin escritura', 'local en edificio', 'ph sin subdividir', 'sin reglamento', 'espacio guardacoche'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Una cochera puede ser unidad funcional, complementaria o solo un derecho de uso. Y hay PH que nunca se subdividieron. Cada caso cambia qué se puede escriturar.',
    body: `En edificios, no todo lo que se vende es una unidad independiente:

Unidad funcional: tiene matrícula propia y se puede vender sola.
Unidad complementaria (típico: cocheras, bauleras): en algunos reglamentos solo puede venderse a quien ya es dueño de una unidad funcional del edificio.
Derecho de uso: a veces la cochera es parte común y lo que se «vende» es un uso asignado, que no se escritura como propiedad.

Además existen los «PH sin subdividir»: casas o departamentos que funcionan como unidades separadas pero, legalmente, son un solo inmueble en condominio. Sin reglamento de propiedad horizontal inscripto y plano de subdivisión, no hay unidades para vender por separado.

Cómo se detecta: el reglamento de propiedad horizontal define unidades, partes comunes y restricciones. El informe de dominio muestra si la cochera o el local tiene matrícula propia.

Locales: revisá además el destino que permite el reglamento y la habilitación municipal para el rubro.

Qué hacer ahora: pedí el reglamento y el plano de subdivisión, y que el escribano confirme qué exactamente se compra. Si es un PH sin subdividir, consultá qué costo y tiempo tiene hacer la subdivisión.`,
    watchOut: [
      'La cochera no tiene matrícula propia y te la venden por boleto.',
      'El reglamento limita la venta de unidades complementarias a propietarios del edificio.',
      'Dos casas «en PH» que en realidad son un solo lote en condominio.',
    ],
    sources: [`${CCYC}, art. 2056 (contenido del reglamento de propiedad horizontal)`, `${CCYC}, Propiedad horizontal (arts. 2037 y siguientes)`],
    confidence: 'media',
    confirmWith: ['escribano', 'agrimensor'],
    reviewed: REV,
  },
  {
    id: 'riesgo-servidumbres-restricciones',
    title: 'Servidumbres, medianeras y restricciones del terreno (zonificación, inundación)',
    terms: ['servidumbre', 'medianera', 'zonificacion', 'zona inundable', 'restriccion', 'camino de sirga', 'se inunda', 'paso de cano'],
    audience: 'BUY',
    kind: 'risk',
    botOnly: true,
    summary: 'Un terreno puede tener servidumbres de paso o de cañerías, medianeras compartidas, restricciones urbanísticas o riesgo de inundación que limitan qué podés hacer.',
    body: `No todo lo que importa de un terreno está en el título. Algunas cosas sí: las servidumbres inscriptas (un vecino tiene derecho de paso, o pasa una cañería o un tendido eléctrico). Otras no aparecen en el informe de dominio.

Medianeras: las paredes divisorias pueden ser comunes con el vecino; hay reglas sobre quién paga y cómo se usan. Si el vecino quiere apoyarse en tu pared o vos en la suya, puede haber costos.

Normas urbanísticas: la zonificación municipal dice qué se puede construir (altura, superficie, usos). Un terreno barato puede ser barato porque no permite lo que vos querés hacer.

Inundabilidad y cursos de agua: hay zonas inundables y, junto a ríos navegables, el camino de sirga obliga a dejar una franja libre. Las provincias y municipios pueden tener restricciones adicionales.

Cómo se detecta: el informe de dominio (servidumbres inscriptas), el certificado de zonificación o uso del suelo del municipio, consultas a vecinos y, para inundación, información municipal o provincial.

Qué hacer ahora: antes de comprar un terreno o una casa para reformar, pedí la zonificación al municipio y consultá con un arquitecto qué se puede construir. Preguntá a vecinos si se inunda.`,
    watchOut: [
      'Hay marcas de agua en paredes o el terreno está más bajo que la calle.',
      'El precio es bajo para la zona sin explicación.',
      'Un vecino pasa por tu terreno o hay cañerías que cruzan.',
    ],
    sources: [`${CCYC}, art. 2162 (servidumbre)`, `${CCYC}, art. 1974 (camino de sirga)`, 'Códigos de planeamiento urbano municipales'],
    confidence: 'media',
    confirmWith: ['arquitecto', 'agrimensor', 'escribano'],
    reviewed: REV,
  },

  // ── Ocupación ───────────────────────────────────────────────────────────────
  {
    id: 'riesgo-inquilino-vigente',
    title: 'La propiedad está alquilada: ¿qué pasa con el inquilino si compro?',
    terms: ['alquilada', 'inquilino', 'contrato de alquiler', 'locatario', 'vender con inquilino', 'comprar con inquilino', 'renta'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'El alquiler sigue aunque se venda la propiedad: el comprador pasa a ser el locador hasta que termine el contrato, salvo pacto en contrario.',
    body: `Vender una propiedad alquilada no termina el contrato. Salvo pacto en contrario, la locación subsiste durante el tiempo convenido aunque la cosa sea vendida. El comprador pasa a ser el nuevo locador.

Qué significa para quien compra para vivir: no vas a poder mudarte hasta que termine el contrato, salvo que el inquilino acepte irse antes (por ejemplo, con un acuerdo de rescisión).

Qué significa para quien compra para invertir: puede ser una ventaja (ya tiene renta), pero hay que revisar el contrato, si el inquilino paga al día, quién tiene el depósito y qué estado tiene la propiedad.

Cómo se maneja: pedí copia del contrato vigente, recibos de pago, datos de garantías y del depósito. El boleto debe decir si se vende con inquilino o libre de ocupantes y, si es libre, cuándo se entrega desocupada y qué pasa si no.

Riesgo frecuente: comprar «libre de ocupantes» y que el inquilino no se vaya en la fecha. Por eso conviene no pagar el saldo hasta la desocupación efectiva o retener parte.

Qué hacer ahora: si vendés con inquilino, avisale y coordiná las visitas según el contrato. Si comprás, pedí el contrato antes de firmar el boleto.`,
    watchOut: [
      'Depende de la provincia y del caso concreto: confirmalo con tu escribano o abogado antes de firmar.',
      'Antes de firmar, que tu escribano o abogado revise el contrato de alquiler y sus plazos.',
      'El contrato tiene años por delante y vos querés mudarte pronto.',
      'El inquilino no paga hace meses.',
      'No hay contrato escrito: «es un conocido que vive ahí».',
    ],
    sources: [`${CCYC}, art. 1189 (enajenación de la cosa locada)`],
    confidence: 'alta',
    confirmWith: ['abogado', 'escribano'],
    reviewed: REV,
  },
  {
    id: 'riesgo-ocupantes-usurpacion',
    title: 'Hay ocupantes sin contrato, un comodato o una usurpación',
    terms: ['ocupantes', 'usurpacion', 'usurpada', 'intrusos', 'okupas', 'comodato', 'prestada', 'desalojo'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Un inmueble ocupado por personas sin contrato, prestado o usurpado necesita un desalojo, que lleva tiempo y costos. No se compra «libre» hasta que esté libre.',
    body: `Hay inmuebles ocupados por personas que no son inquilinas: familiares a los que se les prestó la casa (comodato), ex parejas, cuidadores, ocupantes que entraron sin permiso.

Comodato: es un préstamo gratuito. Se puede pedir la restitución según lo pactado, pero si el ocupante no se va hay que iniciar desalojo.

Usurpación: entrar o quedarse en un inmueble despojando al poseedor con violencia, amenazas, engaño, abuso de confianza o clandestinidad es delito. Se denuncia penalmente y existen procedimientos para pedir la restitución, que varían por jurisdicción.

Por qué importa al comprador: comprar un inmueble ocupado significa heredar el problema. El desalojo puede llevar meses o más, y tiene costos.

Cómo se detecta: visitando, preguntando a vecinos y encargado, y viendo quién vive. Un vendedor que no permite visitas o que muestra solo por fuera es una señal.

Qué hacer ahora: si comprás, que el boleto diga que se entrega libre de ocupantes y que el saldo se paga contra la entrega efectiva. Si sos dueño y te ocuparon, hacé la denuncia y consultá con un abogado cuanto antes.`,
    watchOut: [
      'No te dejan visitar por dentro.',
      'Vive alguien que «se va a ir cuando se venda».',
      'Hay signos de ocupación reciente en un inmueble que estaba vacío.',
    ],
    sources: ['Código Penal, art. 181 (usurpación)', `${CCYC}, art. 1533 (comodato)`, 'Códigos procesales civiles de cada jurisdicción (desalojo)'],
    confidence: 'alta',
    confirmWith: ['abogado', 'escribano'],
    reviewed: REV,
  },
  {
    id: 'riesgo-no-desocupa-a-tiempo',
    title: 'El vendedor no entrega la propiedad desocupada en la fecha acordada',
    terms: ['no se va', 'no desocupa', 'no entrega la posesion', 'demora en la entrega', 'retencion de saldo', 'multa por dia', 'entrega diferida'],
    audience: 'BUY',
    kind: 'risk',
    botOnly: true,
    summary: 'Si se pacta entrega posterior a la escritura, conviene retener parte del precio y fijar una penalidad diaria. Sin eso, quedás dependiendo de la buena voluntad.',
    body: `Pasa seguido: el vendedor necesita unos días o semanas más para mudarse y pide escriturar y quedarse. El problema aparece cuando no se va en la fecha.

Por qué es delicado: una vez escriturado y pagado, ya no tenés cómo presionar más que con un reclamo judicial. Si el vendedor se queda, puede terminar en un desalojo.

Cómo se protege el comprador: (1) pactar la entrega el mismo día de la escritura siempre que se pueda; (2) si hay entrega diferida, retener una parte del precio en manos del escribano hasta la entrega efectiva; (3) fijar en la escritura o en un convenio una cláusula penal por cada día de demora; (4) dejar escrito en qué estado se entrega y qué queda incluido.

Para el vendedor: es razonable pedir unos días para mudarse, pero conviene acordarlo por escrito con fecha cierta y no comprometerse a algo que no vas a poder cumplir.

Qué hacer ahora: definí con el escribano la fecha de entrega, el monto a retener (lo calculan entre las partes) y la penalidad. Si ya pasó la fecha, intimá por escrito y consultá con un abogado.`,
    watchOut: [
      'El vendedor no tiene adónde mudarse todavía.',
      'No hay nada retenido del precio para la entrega.',
      'La fecha de entrega quedó solo «de palabra».',
    ],
    sources: [`${CCYC}, art. 1924 (tradición)`, `${CCYC}, cláusula penal (arts. 790 y siguientes)`],
    confidence: 'media',
    confirmWith: ['escribano', 'abogado'],
    reviewed: REV,
  },

  // ── Boleto y escritura ──────────────────────────────────────────────────────
  {
    id: 'riesgo-clausulas-boleto',
    title: 'Cláusulas peligrosas del boleto: arrepentimiento, mora y resolución',
    terms: ['clausulas del boleto', 'arrepentimiento', 'pacto comisorio', 'clausula resolutoria', 'mora', 'incumplimiento', 'me quiero echar atras', 'sena doble'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'El boleto define qué pasa si alguien no cumple o se arrepiente. Leé con el escribano las cláusulas de seña, plazos, mora, resolución y penalidades antes de firmar.',
    body: `El boleto puede ser muy distinto según cómo se escriba. Estas son las cláusulas que más conflictos traen:

Seña o arras: la ley presume que la seña es confirmatoria (no permite arrepentirse), salvo que se pacte la facultad de arrepentirse. Si se pacta, quien la entregó la pierde y quien la recibió la devuelve doblada.

Plazo y fecha de escritura: tiene que ser concreto y realista, contemplando sucesiones, créditos, autorizaciones y certificados.

Mora y resolución: si una parte no cumple, la otra puede resolver el contrato. Si el boleto tiene cláusula resolutoria expresa (pacto comisorio), la resolución opera cuando se comunica fehacientemente. Si no la tiene, en general hay que intimar a cumplir en un plazo antes de resolver.

Penalidades: multas por día de demora, retención de pagos, intereses.

Cláusulas a mirar con lupa: renuncias amplias de derechos, plazos que solo obligan a una parte, entregas de posesión sin escritura, montos en moneda distinta sin decir cómo se paga, y «el escribano lo designa el vendedor» sin acuerdo.

Qué hacer ahora: pedí el borrador del boleto antes del día de la firma y revisalo con el escribano. Si algo no entendés, no firmes hasta entenderlo.`,
    watchOut: [
      'Te dan el boleto para firmar en el momento, sin borrador previo.',
      'El boleto no dice qué pasa si la escritura se demora por causa ajena.',
      'Solo el comprador tiene penalidades; el vendedor no.',
    ],
    sources: [`${CCYC}, art. 1059 (señal o arras)`, `${CCYC}, arts. 1083, 1086 a 1088 (resolución por incumplimiento)`],
    confidence: 'alta',
    confirmWith: ['escribano', 'abogado'],
    reviewed: REV,
  },
  {
    id: 'riesgo-pago-dolares-efectivo',
    title: 'Pagar en dólares billete o en efectivo: riesgos y cómo hacerlo',
    terms: ['dolares billete', 'pago en efectivo', 'dolares cash', 'contar billetes', 'billetes falsos', 'pago en dolares', 'moneda extranjera', 'escritura en dolares'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Pagar en efectivo trae riesgos de robo, billetes falsos y problemas para justificar fondos. La ley hoy permite exigir el pago en la moneda pactada.',
    body: `En Argentina muchas operaciones se pactan en dólares y se pagan en billetes. Eso tiene riesgos concretos:

Seguridad: trasladar efectivo expone a robos, sobre todo si muchas personas saben del día y lugar de la firma.

Billetes falsos o en mal estado: conviene contar y verificar en un lugar con equipo, como una entidad bancaria, y acordar antes qué billetes se aceptan.

Origen de fondos: el escribano tiene que documentar de dónde salió el dinero. El efectivo sin respaldo es lo más difícil de justificar. Además, la ley antievasión limita la validez de ciertos pagos en efectivo por encima de los montos que fija la norma.

Moneda: desde la reforma del Decreto 70/2023, el deudor se libera entregando la moneda pactada, y los jueces no pueden modificarla. Si se pactó en dólares, se paga en dólares.

Alternativas: transferencias bancarias, depósitos en cuentas a nombre del vendedor, o mecanismos que el banco y el escribano acuerden para que el dinero quede respaldado.

Qué hacer ahora: definí con el escribano cómo y dónde se paga, quién cuenta el dinero y qué comprobante queda. Evitá comentar públicamente el día de la firma.`,
    watchOut: [
      'Te piden llevar el efectivo a un lugar distinto de un banco o la escribanía.',
      'No sabés cómo vas a justificar el origen de los fondos.',
      'El vendedor quiere cobrar una parte «por fuera» de la escritura.',
    ],
    sources: [`${CCYC}, arts. 765 y 766 (obligaciones de dar dinero; texto según Decreto 70/2023)`, 'Ley 25.345, Prevención de la evasión fiscal (pagos en efectivo)', 'Ley 25.246 y modificatorias (Ley 27.739), prevención del lavado de activos'],
    confidence: 'media',
    confirmWith: ['escribano', 'contador'],
    reviewed: REV,
  },
  {
    id: 'riesgo-escritura-menor-valor',
    title: 'Me proponen escriturar por menos del valor real',
    terms: ['escriturar por menos', 'valor real', 'precio en negro', 'parte en negro', 'subvaluar', 'escritura por debajo', 'diferencia por fuera'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Escriturar por un precio menor al real para pagar menos impuestos tiene riesgos fiscales, de prueba y de simulación. Si algo sale mal, el comprador solo puede probar lo escriturado.',
    body: `Una práctica que todavía aparece: poner en la escritura un precio más bajo que el que realmente se paga, con la diferencia «por fuera», para pagar menos impuestos.

Riesgos para el comprador: si la operación se cae o hay un juicio (por ejemplo, evicción o nulidad), solo vas a poder reclamar lo que figura en la escritura. Cuando vendas, la ganancia gravada puede calcularse sobre un costo menor y pagarás más impuestos. Además, la diferencia sin respaldo complica justificar el origen de tus fondos.

Riesgos para el vendedor: problemas fiscales si la diferencia se detecta, y dificultad para justificar después el dinero cobrado.

Riesgos legales: un acto con cláusulas no sinceras puede encuadrar como simulación. Si la simulación es ilícita o perjudica a terceros, puede tener consecuencias. Los organismos fiscales también usan valores de referencia y pueden cuestionar precios bajos.

Qué hacer ahora: escriturá por el valor real. Si te lo proponen, consultá con el escribano y con un contador las consecuencias concretas en tu caso antes de aceptar.`,
    watchOut: [
      'Te piden pagar una parte del precio en efectivo sin recibo.',
      'El valor escriturado queda por debajo de la valuación fiscal o de referencia.',
      'No sabés cómo vas a justificar los fondos de la diferencia.',
    ],
    sources: [`${CCYC}, arts. 333 a 337 (simulación)`, 'Ley 25.246 y modificatorias, prevención del lavado de activos'],
    confidence: 'media',
    confirmWith: ['escribano', 'contador'],
    reviewed: REV,
  },

  // ── Créditos ────────────────────────────────────────────────────────────────
  {
    id: 'riesgo-credito-cae',
    title: 'El crédito hipotecario se cae o el banco tasa por debajo del precio',
    terms: ['credito rechazado', 'se cayo el credito', 'tasacion baja', 'banco no aprueba', 'credito uva', 'prestamo hipotecario', 'no me dan el credito'],
    audience: 'BUY',
    kind: 'risk',
    botOnly: true,
    summary: 'Si comprás con crédito, el boleto debe prever qué pasa si el banco no aprueba o tasa menos. Si no, podés perder la seña o tener que poner la diferencia.',
    body: `Comprar con crédito agrega un tercero con sus tiempos y requisitos: el banco. Los problemas más comunes:

El banco rechaza al comprador (ingresos, historial) o cambia las condiciones antes del desembolso.

El banco rechaza el inmueble: título observable, planos que no coinciden, ampliaciones sin declarar, falta de final de obra.

La tasación del banco sale por debajo del precio: el banco presta sobre su tasación, y la diferencia la tiene que poner el comprador.

Créditos ajustables (por ejemplo, UVA): la cuota se ajusta por un índice. Antes de tomarlo, conviene entender cómo puede evolucionar la cuota respecto de tus ingresos.

Cómo protegerte: (1) pedir la preaprobación antes de firmar el boleto; (2) que el boleto tenga una cláusula que condicione la operación a la aprobación del crédito, con plazo, y que diga qué pasa con la seña si no sale; (3) pedir que el banco revise el título y el plano antes de comprometerte.

Para el vendedor: aceptar un comprador con crédito implica plazos más largos; pactá con claridad hasta cuándo esperás.

Qué hacer ahora: hablá con el banco sobre plazos reales y requisitos del inmueble, y llevá esa información al escribano para redactar el boleto.`,
    watchOut: [
      'El boleto no dice nada sobre qué pasa si el crédito no sale.',
      'La propiedad tiene ampliaciones sin declarar.',
      'La fecha de escritura del boleto es más corta que los plazos del banco.',
    ],
    sources: ['Banco Central de la República Argentina, normativa sobre créditos hipotecarios y UVA', 'Ley 27.271 (Casa de Ahorro, unidades de vivienda)'],
    confidence: 'media',
    confirmWith: ['escribano', 'contador'],
    reviewed: REV,
  },

  // ── Desarrollos ─────────────────────────────────────────────────────────────
  {
    id: 'riesgo-compra-en-pozo',
    title: 'Comprar en pozo o en fideicomiso al costo: qué puede salir mal',
    terms: ['en pozo', 'compra en pozo', 'fideicomiso al costo', 'desarrollador', 'obra atrasada', 'quiebra del desarrollador', 'preventa', 'unidad a construir'],
    audience: 'BUY',
    kind: 'risk',
    botOnly: true,
    summary: 'En pozo comprás algo que todavía no existe. Los riesgos son atrasos, aumentos de costos, cambios de proyecto y que el desarrollador no termine. Hay que investigar mucho antes.',
    body: `Comprar en pozo puede ser más barato, pero pagás antes de que exista lo que comprás.

Riesgos típicos: atrasos de obra; en fideicomisos al costo, aumentos de las cuotas cuando sube el costo de construcción; cambios en el proyecto (superficie, terminaciones, amenities); falta de aprobación municipal; y, en el peor caso, que el desarrollador o el fideicomiso no termine o quiebre.

Qué revisar: (1) quién es el titular del terreno y si está libre de gravámenes; (2) el contrato de fideicomiso o el boleto: qué se compra, cómo se ajusta el precio, plazos, penalidades y qué pasa si la obra se frena; (3) planos aprobados y permiso de obra; (4) antecedentes del desarrollador y de sus obras anteriores; (5) si existe algún seguro u otro respaldo frente al fracaso de la operación: la ley lo prevé como opción, no como obligación.

Consumidor: si la oferta es pública y dirigida al público, puede aplicarse la ley de defensa del consumidor, lo que da derechos de información y contra cláusulas abusivas.

Qué hacer ahora: pedí toda la documentación antes de firmar y hacela revisar por un escribano y un abogado. Visitá obras terminadas del mismo desarrollador.`,
    watchOut: [
      'El terreno no está a nombre del desarrollador ni del fideicomiso.',
      'No hay permiso de obra ni planos aprobados.',
      'El contrato permite cambiar el proyecto o el precio sin límites.',
      'Obras anteriores del mismo desarrollador terminaron con atrasos o reclamos.',
    ],
    sources: [`${CCYC}, arts. 2070 a 2072 (contratos anteriores a la constitución de la propiedad horizontal; art. 2071 según Decreto 1017/2024)`, `${CCYC}, art. 1666 (fideicomiso)`, 'Ley 24.240, Defensa del Consumidor'],
    confidence: 'media',
    confirmWith: ['escribano', 'abogado'],
    reviewed: REV,
  },
  {
    id: 'riesgo-vicios-construccion',
    title: 'Edificio nuevo con fallas graves de construcción: quién responde y hasta cuándo',
    terms: ['vicios de construccion', 'fallas de construccion', 'rajaduras', 'filtraciones', 'ruina', 'constructor responde', 'obra nueva con problemas'],
    audience: 'BUY',
    kind: 'risk',
    botOnly: true,
    summary: 'El constructor responde por daños que comprometen la solidez o hacen la obra impropia para su destino, si se producen dentro de los diez años de aceptada la obra.',
    body: `En una obra nueva pueden aparecer problemas graves: rajaduras estructurales, filtraciones persistentes, fallas de instalaciones que hacen el inmueble inhabitable.

Qué dice la ley: el constructor de una obra destinada a larga duración responde ante el comitente y el adquirente por los daños que comprometen su solidez y por los que la hacen impropia para su destino. Solo se libera probando una causa ajena, y el vicio del suelo no es causa ajena. Esa responsabilidad se extiende, en ciertos casos, a otros que intervinieron (por ejemplo, quien vende la obra construida por él o profesionales). Para que se aplique, el daño tiene que producirse dentro de los diez años de aceptada la obra, y el reclamo prescribe al año de producido.

Las cláusulas que eximen o limitan esa responsabilidad son nulas.

Para defectos menores: rige el régimen general de vicios ocultos, con plazos más cortos.

Qué hacer ahora: si notás fallas en una obra nueva, documentalas con fotos y fechas, comunicalo por escrito al desarrollador o constructor cuanto antes, y pedí la evaluación de un arquitecto o ingeniero. Consultá con un abogado para no dejar vencer los plazos.`,
    watchOut: [
      'Depende de la provincia y del caso concreto: confirmalo con tu escribano o abogado antes de firmar.',
      'Rajaduras diagonales o que crecen con el tiempo.',
      'Humedad o filtraciones que vuelven después de cada arreglo.',
      'El desarrollador no responde los reclamos escritos.',
    ],
    sources: [`${CCYC}, art. 1273 (obra en ruina o impropia para su destino)`, `${CCYC}, art. 1275 (plazo de caducidad)`, `${CCYC}, art. 2564 (prescripción de un año)`],
    confidence: 'media',
    confirmWith: ['abogado', 'arquitecto', 'ingeniero'],
    reviewed: REV,
  },

  // ── Vicios y evicción ───────────────────────────────────────────────────────
  {
    id: 'riesgo-vicios-ocultos-eviccion',
    title: 'Aparecieron problemas ocultos después de comprar: ¿puedo reclamar?',
    terms: ['vicios ocultos', 'vicio redhibitorio', 'problema oculto', 'reclamar al vendedor', 'eviccion', 'despues de la escritura', 'humedad escondida', 'no me dijeron'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'El vendedor responde por defectos ocultos graves y por evicción. Hay plazos cortos: hay que denunciar el defecto al vendedor dentro de los sesenta días de que aparece.',
    body: `Después de comprar pueden aparecer problemas que no se veían: humedad tapada con pintura, cañerías rotas, instalaciones peligrosas. O peor: alguien reclama un derecho sobre el inmueble (evicción).

Vicios ocultos: el vendedor responde por defectos ocultos que existían al comprar y que hacen la cosa impropia para su destino o disminuyen tanto su utilidad que, de haberlos conocido, no la habrías comprado o habrías pagado menos. No responde por lo que se veía o podía detectarse con una revisión razonable.

Plazos: tenés que denunciar el defecto por escrito al vendedor dentro de los sesenta días de que se manifestó. La responsabilidad caduca a los tres años de recibido el inmueble (se puede pactar más). Y el reclamo judicial prescribe al año.

Evicción: el vendedor responde si un tercero reclama un derecho sobre el inmueble con causa anterior a la venta.

Cláusulas: muchos boletos dicen que se compra «en el estado en que se encuentra». Eso no siempre exime al vendedor de mala fe.

Qué hacer ahora: si apareció un problema, sacá fotos, conseguí una opinión técnica y mandá una comunicación fehaciente al vendedor. Consultá con un abogado.`,
    watchOut: [
      'Pintura fresca en un solo sector de pared o techo.',
      'El vendedor no permitió una inspección técnica antes de comprar.',
      'Pasaron más de sesenta días desde que viste el problema y no lo comunicaste.',
    ],
    sources: [`${CCYC}, art. 1033 (obligados al saneamiento)`, `${CCYC}, art. 1044 (evicción)`, `${CCYC}, arts. 1054 y 1055 (denuncia y caducidad por defectos ocultos)`, `${CCYC}, art. 2564 (prescripción de un año)`],
    confidence: 'alta',
    confirmWith: ['abogado', 'arquitecto'],
    reviewed: REV,
  },

  // ── Operaciones según tamaño y tipo ─────────────────────────────────────────
  {
    id: 'riesgo-terreno-loteo',
    title: 'Comprar un terreno o lote: servicios, factibilidades y loteos sin aprobar',
    terms: ['terreno', 'lote', 'loteo', 'factibilidad', 'lote en cuotas', 'sin servicios', 'loteo no aprobado', 'fraccionamiento'],
    audience: 'BUY',
    kind: 'risk',
    botOnly: true,
    summary: 'Un lote barato puede no tener servicios, no estar aprobado como loteo, no tener matrícula propia o no permitir construir lo que querés.',
    body: `Los terrenos parecen simples, pero traen sus propios riesgos.

Loteo no aprobado: si el fraccionamiento no tiene plano aprobado y matrículas propias por lote, lo que comprás es una parte de un inmueble mayor, sin escritura independiente.

Venta en cuotas: la venta de lotes a plazo tiene una ley específica que obliga al vendedor a anotar en el Registro su voluntad de vender por ese sistema, con certificado de escribano sobre el título y plano de subdivisión. Esa anotación protege al comprador; si falta, el riesgo crece.

Servicios y factibilidades: que haya luz, agua, cloacas o gas en la calle no significa que puedas conectarte. Pedí las factibilidades a cada prestador o al municipio.

Normas urbanísticas: qué se puede construir (superficie, altura, usos), retiros obligatorios, si es zona inundable o rural.

Ocupación y medidas: terrenos vacíos son blanco de usurpaciones y de falsos propietarios. Verificá medidas con un agrimensor.

Qué hacer ahora: pedí informe de dominio, plano de mensura, zonificación y factibilidades antes del boleto. Visitá el lote con un agrimensor si hay dudas sobre la ubicación o las medidas.`,
    watchOut: [
      'Depende de la provincia y del caso concreto: confirmalo con tu escribano o abogado antes de firmar.',
      'El lote no tiene matrícula propia: «se escritura cuando aprueben el loteo».',
      'Te venden en cuotas y no hay anotación en el Registro.',
      'Nadie puede mostrar el plano de mensura ni la ubicación exacta.',
    ],
    sources: ['Ley 14.005, venta de inmuebles fraccionados en lotes a plazos (modificada por Ley 23.266)', 'Ley 26.209, Catastro Nacional', 'Normativa provincial y municipal de loteos'],
    confidence: 'media',
    confirmWith: ['escribano', 'agrimensor', 'arquitecto'],
    reviewed: REV,
  },
  {
    id: 'riesgo-campo-rural',
    title: 'Comprar un campo o inmueble rural: lo que hay que revisar',
    terms: ['campo', 'chacra', 'inmueble rural', 'tierras rurales', 'zona de frontera', 'zona de seguridad', 'arrendamiento rural'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Un campo suma riesgos propios: mensura, caminos y servidumbres, arrendatarios, agua, zonas de seguridad de frontera y normas sobre extranjeros que están en discusión.',
    body: `Comprar un campo es otra escala de análisis.

Título y mensura: los campos suelen tener mensuras viejas, superficies que no coinciden y linderos difusos. El agrimensor es clave.

Ocupación: arrendatarios, aparceros, puesteros o ocupantes históricos. Los contratos rurales tienen reglas propias y pueden seguir vigentes después de la venta.

Accesos y servidumbres: caminos de paso, tendidos eléctricos, ductos, cursos de agua.

Agua y ambiente: permisos de uso de agua, restricciones ambientales, bosques nativos protegidos, inundabilidad. Varía mucho por provincia.

Zonas de seguridad de frontera: en ciertas zonas, la compra por extranjeros requiere autorización previa del organismo nacional competente.

Extranjeros y tierras rurales: el Decreto 70/2023 derogó la ley de tierras rurales que limitaba la compra por extranjeros. Esa derogación fue cuestionada judicialmente y el debate de fondo no está cerrado. Antes de una operación con compradores extranjeros, hay que confirmar con un abogado el estado vigente.

Qué hacer ahora: armá un equipo con escribano, agrimensor y, según el caso, abogado e ingeniero agrónomo. Pedí informe de dominio, mensura, contratos de arrendamiento vigentes y antecedentes ambientales.`,
    watchOut: [
      'La superficie real difiere bastante de la escriturada.',
      'Hay un arrendatario con contrato vigente que nadie mencionó.',
      'El comprador es extranjero y el campo está cerca de una frontera.',
    ],
    sources: ['Decreto-Ley 15.385/44 (zonas de seguridad de frontera)', 'Decreto 70/2023, art. 154 (derogación de la Ley 26.737 de tierras rurales; cuestionada judicialmente)', 'Normativa provincial ambiental y de aguas'],
    confidence: 'baja',
    confirmWith: ['abogado', 'escribano', 'agrimensor'],
    reviewed: REV,
  },
  {
    id: 'riesgo-operacion-millonaria',
    title: 'Operaciones grandes o con varias propiedades: cómo hacer una revisión a fondo',
    terms: ['operacion grande', 'operacion millonaria', 'due diligence', 'varias propiedades', 'edificio entero', 'inversion grande', 'retencion de fondos', 'escrow'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Cuanto más grande la operación, más importante es una revisión completa: títulos, sociedades, impuestos, origen de fondos, ocupación y estructura de pago con retenciones.',
    body: `En operaciones grandes (un edificio, varios departamentos, un campo, un local de valor alto, varias propiedades juntas) los errores cuestan mucho más. Conviene trabajar como lo haría un inversor profesional.

Revisión integral (due diligence): estudio de títulos de cada inmueble, informes de dominio e inhibiciones de todos los titulares, deudas de cada unidad, contratos de alquiler vigentes, planos y habilitaciones, estado edilicio con informe técnico, y juicios.

Estructura: según el caso, puede convenir comprar a nombre propio, de una sociedad o de un fideicomiso. Cada opción tiene efectos impositivos y de responsabilidad distintos que tiene que analizar un contador junto al escribano.

Tasación independiente: no depender solo del precio del vendedor.

Origen de fondos: en montos altos, el escribano y los bancos van a pedir documentación más completa. Preparala con anticipación.

Pagos: evitá pagos grandes adelantados. Se pueden pactar pagos contra escritura, retenciones en poder del escribano hasta que se cumplan condiciones (desocupación, cancelación de deudas, aprobaciones) o cronogramas por etapas.

Escribano con experiencia en operaciones complejas y, si hay varias propiedades, un cronograma por inmueble.

Qué hacer ahora: armá la lista de documentos por inmueble y definí con el escribano y el contador la estructura antes de ofertar.`,
    watchOut: [
      'Te apuran para cerrar sin tiempo para revisar.',
      'Se propone pagar mucho por adelantado contra un boleto.',
      'Una de las propiedades del paquete tiene un problema que «se arregla después».',
    ],
    sources: ['Ley 25.246 y modificatorias, prevención del lavado de activos (sujetos obligados)', 'Ley 17.801, Registro de la Propiedad Inmueble', 'Ley 19.550, General de Sociedades'],
    confidence: 'media',
    confirmWith: ['escribano', 'contador', 'abogado'],
    reviewed: REV,
  },
  {
    id: 'riesgo-extranjero-no-residente',
    title: 'Comprador o vendedor extranjero o no residente: qué cambia',
    terms: ['extranjero', 'no residente', 'comprador extranjero', 'vendedor extranjero', 'vive en el exterior', 'cuit para extranjeros', 'pasaporte'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Un extranjero puede comprar o vender en Argentina, pero necesita identificación fiscal, documentar el origen de los fondos y, en ciertas zonas, autorizaciones. El escribano coordina.',
    body: `Los extranjeros y los argentinos no residentes pueden comprar y vender inmuebles en el país. Lo que cambia son los trámites.

Identificación: además del pasaporte o documento, suele hacer falta una identificación fiscal argentina (CUIT o la clave que corresponda para extranjeros) para escriturar e inscribir.

Origen de fondos: si el dinero viene del exterior, conviene que ingrese por canales bancarios y documentados. El escribano, como sujeto obligado ante la UIF, va a pedir respaldo.

Impuestos: el vendedor no residente puede tener tratamiento distinto en impuestos sobre la venta y en retenciones. Hay que consultarlo con un contador, porque además pueden aplicar convenios para evitar la doble imposición.

Zonas especiales: en zonas de seguridad de frontera, la compra por extranjeros requiere autorización previa. Para tierras rurales, las reglas para extranjeros están en discusión judicial.

Firma desde el exterior: con poder otorgado afuera con apostilla o en el consulado.

Qué hacer ahora: contale al escribano desde el principio que interviene un extranjero o no residente, y consultá con un contador los efectos impositivos antes de fijar el precio.`,
    watchOut: [
      'El dinero llega por canales no bancarios o desde terceros.',
      'El vendedor no residente no tiene identificación fiscal argentina.',
      'El inmueble está en zona de frontera.',
    ],
    sources: ['Ley 25.246 y modificatorias (UIF, sujetos obligados)', 'Decreto-Ley 15.385/44 (zonas de seguridad de frontera)', 'Normativa de ARCA (ex AFIP) sobre identificación fiscal de no residentes'],
    confidence: 'baja',
    confirmWith: ['escribano', 'contador'],
    reviewed: REV,
  },
  {
    id: 'riesgo-local-comercial',
    title: 'Comprar un local comercial: habilitación, destino y contratos',
    terms: ['local comercial', 'habilitacion', 'fondo de comercio', 'destino comercial', 'local con inquilino', 'oficina', 'deposito'],
    audience: 'BUY',
    kind: 'risk',
    botOnly: true,
    summary: 'En un local importan el destino permitido por la zonificación y el reglamento, la habilitación del rubro, los contratos vigentes y no confundir el inmueble con el fondo de comercio.',
    body: `Un local puede ser una buena inversión o una fuente de problemas si no se revisan cosas que en una vivienda no importan tanto.

Destino: la zonificación municipal y, si está en un edificio, el reglamento de propiedad horizontal dicen qué actividades se permiten. Un rubro no permitido no se va a poder habilitar.

Habilitación: la habilitación municipal suele ser para un titular y un rubro. Si el local está habilitado, no significa que vos o tu inquilino puedan usarla automáticamente.

Inmueble vs fondo de comercio: comprar el local no es comprar el negocio que funciona ahí. Si además se compra el negocio (marca, clientes, mercadería, equipamiento), es una transferencia de fondo de comercio con un procedimiento propio, que protege a los acreedores del negocio.

Contratos vigentes: si hay un inquilino comercial, el contrato sigue aunque se venda.

Deudas e instalaciones: expensas, tasas comerciales, carteles, instalaciones contra incendio y accesibilidad.

Qué hacer ahora: pedí el reglamento, el plano aprobado, la habilitación vigente y los contratos. Consultá en el municipio si el rubro que te interesa está permitido en esa dirección.`,
    watchOut: [
      'Depende de la provincia y del caso concreto: confirmalo con tu escribano o abogado antes de firmar.',
      'Que tu escribano o abogado revise habilitaciones, destino del local y contratos vigentes antes de firmar.',
      'El rubro que querés no está permitido en la zona o en el edificio.',
      'Te venden «el local con el negocio» sin distinguir qué se compra.',
      'El local tiene ampliaciones o entrepisos sin aprobar.',
    ],
    sources: ['Ley 11.867, transmisión de establecimientos comerciales e industriales', `${CCYC}, art. 1189 (la locación subsiste si se enajena)`, 'Códigos de planeamiento y habilitaciones municipales'],
    confidence: 'media',
    confirmWith: ['escribano', 'abogado', 'arquitecto'],
    reviewed: REV,
  },
  {
    id: 'riesgo-certificados-reserva-prioridad',
    title: 'Por qué el escribano pide certificados y qué pasa si se vencen',
    terms: ['certificado de dominio', 'certificados vencidos', 'reserva de prioridad', 'bloqueo registral', 'certificado registral', 'inscripcion de la escritura'],
    audience: 'BOTH',
    kind: 'risk',
    botOnly: true,
    summary: 'Los certificados del Registro tienen una vigencia corta y reservan la prioridad para la escritura. Si se vencen o la escritura no se inscribe a tiempo, podés perder esa protección.',
    body: `Antes de escriturar, el escribano pide al Registro de la Propiedad un certificado sobre el inmueble y las inhibiciones de quienes venden. La ley prohíbe autorizar la escritura sin tener a la vista el título inscripto y esa certificación.

Para qué sirve: además de mostrar el estado del inmueble, el certificado produce una reserva de prioridad. Si la escritura se firma mientras está vigente y se presenta para inscribir dentro del plazo legal, prevalece sobre embargos u otros actos que se anoten en el medio.

Plazos: la vigencia del certificado depende de dónde tiene su oficina el escribano respecto del Registro (la ley fija quince, veinticinco o treinta días). Y la escritura presentada dentro de los cuarenta y cinco días de firmada se considera inscripta desde su fecha.

El riesgo: si la escritura se demora, los certificados vencen y hay que pedir nuevos, con la posibilidad de que aparezca algo nuevo. Si la escritura no se presenta a tiempo, se pierde la retroactividad.

Qué hacer ahora: pedí al escribano que te diga cuándo pidió los certificados y hasta cuándo valen, y que la fecha de escritura quede dentro de ese plazo. Después, pedí la constancia de inscripción.`,
    watchOut: [
      'Depende de la provincia y del caso concreto: confirmalo con tu escribano o abogado antes de firmar.',
      'La fecha de escritura se corre varias veces.',
      'El escribano no te informa cuándo presentó la escritura al Registro.',
      'Te dicen que el certificado «es un trámite» que se puede saltear.',
    ],
    sources: ['Ley 17.801, art. 5 (retroactividad de la inscripción)', 'Ley 17.801, arts. 22 a 25 (certificados, plazos y reserva de prioridad)'],
    confidence: 'alta',
    confirmWith: ['escribano'],
    reviewed: REV,
  },
]
