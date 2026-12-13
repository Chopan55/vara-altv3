import type { KnowledgeEntry } from '../knowledgeTypes'

/**
 * Riesgos legales y prácticos de una compraventa en México (solo asistente).
 *
 * México es federal: cada estado tiene su código civil, su Registro Público de la Propiedad, su ley
 * del notariado y sus impuestos locales. Los artículos del Código Civil Federal se citan como
 * referencia; en la operación rige el código civil del estado donde está el inmueble, que suele
 * tener reglas parecidas pero no idénticas. Sin montos ni porcentajes. Revisado 2026-12-02.
 */
const R = '2026-12-02'

export const RISK_MX_KNOWLEDGE: KnowledgeEntry[] = [
  // ── Titularidad y tipo de propiedad ─────────────────────────────────────────
  {
    id: 'mx-ejido-tierra-ejidal',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Me venden un terreno ejidal o comunal: ¿se puede comprar?',
    terms: ['ejido', 'ejidal', 'ejidatario', 'comunal', 'tierra comunal', 'certificado parcelario', 'dominio pleno', 'registro agrario', 'parcela', 'propiedad social'],
    audience: 'BOTH',
    summary: 'La tierra ejidal o comunal no es propiedad privada: no se vende con escritura como una casa. Es el riesgo más grave porque la compra puede no valer nada.',
    body: `En México hay propiedad privada y propiedad social (ejidos y comunidades). Una parcela ejidal tiene un certificado parcelario inscrito en el Registro Agrario Nacional (RAN), no una escritura en el Registro Público de la Propiedad. Ese certificado no es un título de propiedad privada.

Un ejidatario solo puede ceder sus derechos parcelarios a otro ejidatario o avecindado del mismo núcleo, con formalidades, aviso al comisariado y derecho del tanto para su cónyuge, concubina o concubinario e hijos. Para venderle a alguien de afuera, primero la asamblea tiene que autorizar el dominio pleno, la parcela se da de baja del RAN y el título que expide se inscribe en el Registro Público. En la primera venta con dominio pleno, familiares, quien trabajó la parcela, ejidatarios, avecindados y el propio núcleo tienen derecho del tanto: si no se les notifica, la venta puede anularse. Las tierras de uso común y la zona de asentamiento tienen reglas aún más estrictas.

Cómo detectarlo: te muestran «certificado parcelario», «constancia del comisariado» o «cesión de derechos ejidales»; el precio es muy bajo; la zona es periurbana o costera y no hay escritura con folio real.

Qué hacer: no entregues dinero. Pide la constancia del RAN sobre la situación de la parcela y, si dicen que tiene dominio pleno, el título y su inscripción en el Registro Público. Consulta con un notario y con un abogado agrario antes de cualquier pago. Si ya pagaste, la Procuraduría Agraria orienta a quien tiene conflictos con tierra ejidal.`,
    watchOut: [
      'Varía según el estado: confírmalo con un notario de tu estado antes de firmar.',
      'Te ofrecen «cesión de derechos ejidales» o «constancia de posesión» en lugar de escritura pública.',
      'El vendedor dice que «ya casi sale el dominio pleno» y pide anticipo para «el trámite».',
      'No hay folio real en el Registro Público: solo papeles del comisariado o del RAN.',
      'Lotificación nueva en zona rural o de playa con precios muy por debajo de la zona.',
      'Nadie puede mostrarte el acta de asamblea que autorizó el dominio pleno.',
    ],
    sources: ['Ley Agraria, arts. 80 a 86 (enajenación de derechos parcelarios, dominio pleno y derecho del tanto)', 'Registro Agrario Nacional', 'Procuraduría Agraria'],
    confidence: 'alta',
    confirmWith: ['notario', 'abogado agrario', 'Registro Agrario Nacional'],
    reviewed: R,
  },
  {
    id: 'mx-asentamiento-irregular',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Terreno en colonia irregular o asentamiento sin regularizar',
    terms: ['irregular', 'asentamiento', 'colonia irregular', 'regularizacion', 'lote sin escritura', 'invasion', 'fraccionamiento irregular', 'sin escrituras'],
    audience: 'BOTH',
    summary: 'Un lote en una colonia no regularizada puede no tener escritura, servicios ni permiso para construir, y el que vende puede no ser dueño.',
    body: `Muchas colonias crecieron sobre tierra ejidal, federal o privada sin lotificación autorizada. Ahí se compran «lotes» con recibos, contratos privados o constancias de una asociación, pero sin escritura pública ni folio real.

El problema: quien te vende puede no ser el dueño, el lote puede estar en una zona no urbanizable o de riesgo, y sin licencia de fraccionamiento no hay servicios formales ni permiso de construcción. Los programas de regularización existen (federales, estatales y municipales), pero tardan y no alcanzan a todas las colonias.

Cómo se detecta: no hay escritura inscrita; te dan una «constancia de posesión», un recibo de la asociación de colonos o un contrato privado; el municipio no tiene registrado el fraccionamiento; las calles no tienen nombre oficial.

Qué hacer: pide al vendedor la escritura con folio real y un certificado de libertad de gravamen. Pregunta en el municipio (desarrollo urbano) si la colonia está autorizada o en proceso de regularización y por quién. Si es tierra ejidal, ve la ficha de ejidos. Antes de pagar, consulta con un notario; si la colonia está en regularización, pregunta al organismo regularizador quién figura como poseedor del lote.`,
    watchOut: [
      'Te venden con «contrato privado» y prometen que «después se escritura».',
      'El lote no tiene número oficial ni aparece en el catastro municipal.',
      'La asociación de colonos cobra «cuotas de regularización» sin papeles oficiales.',
      'Varias personas dicen tener derechos sobre el mismo lote.',
    ],
    sources: ['Ley General de Asentamientos Humanos, Ordenamiento Territorial y Desarrollo Urbano', 'Leyes estatales de desarrollo urbano y fraccionamientos', 'Instituto Nacional del Suelo Sustentable'],
    confidence: 'media',
    confirmWith: ['notario', 'abogado', 'dirección de desarrollo urbano del municipio'],
    reviewed: R,
  },
  {
    id: 'mx-cesion-derechos-posesion',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: '«Cesión de derechos» o «constancia de posesión»: ¿eso es escritura?',
    terms: ['cesion de derechos', 'constancia de posesion', 'contrato privado', 'carta de posesion', 'traspaso', 'posesion', 'sin escritura', 'documento privado'],
    audience: 'BUY',
    summary: 'No. Una cesión de derechos o una constancia de posesión no te hacen dueño: la propiedad de un inmueble se transmite, según el estado, con escritura pública, y la inscripción en el registro suele ser lo que protege frente a terceros.',
    body: `En México la compraventa de un inmueble se formaliza en escritura pública ante notario y se inscribe en el Registro Público de la Propiedad (RPP) del estado. Solo así quedas como dueño frente a todos.

La «cesión de derechos» suele aparecer cuando el vendedor no tiene escritura: derechos de un crédito, de un ejido, de una herencia sin terminar o de un lote irregular. La «constancia de posesión» la expiden a veces autoridades locales o comisariados, pero acredita que alguien ocupa, no que es dueño. Con esos papeles no te dan crédito hipotecario, no puedes vender formalmente y quedas expuesto a que aparezca el verdadero propietario o los herederos.

Existen caminos para convertir una posesión en propiedad (por ejemplo, un juicio de prescripción positiva o usucapión, o programas de regularización), pero llevan tiempo, requisitos y un abogado; no son un trámite rápido.

Qué hacer: si te ofrecen una cesión, pregunta por qué no hay escritura. Pide el folio real del inmueble y el certificado de libertad de gravamen. Si el vendedor heredó y la sucesión no terminó, la venta se hace dentro de la sucesión (ve esa ficha). Revisa el caso con un notario antes de entregar dinero.`,
    watchOut: [
      'Varía según el estado: confírmalo con un notario de tu estado antes de firmar.',
      'Precio «de oportunidad» porque «solo falta escriturar».',
      'El documento lo firma un tercero «que tiene los derechos», no el titular registral.',
      'Te piden pagar todo y prometen «hacer las escrituras después».',
      'El inmueble está a nombre de una persona fallecida.',
    ],
    sources: ['Código Civil Federal (forma de la compraventa de inmuebles y efectos del registro) y códigos civiles estatales', 'Leyes estatales del Registro Público de la Propiedad'],
    confidence: 'alta',
    confirmWith: ['notario', 'abogado'],
    reviewed: R,
  },
  {
    id: 'mx-copropiedad',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'El inmueble tiene varios dueños (copropiedad)',
    terms: ['copropiedad', 'copropietario', 'varios duenos', 'condueno', 'mitad', 'parte alicuota', 'proindiviso', 'hermanos', 'socios'],
    audience: 'BOTH',
    summary: 'Si hay varios dueños, la venta completa necesita la firma de todos. Si uno vende solo su parte, los demás tienen derecho del tanto.',
    body: `Cuando un inmueble es de varias personas (hermanos, exparejas, socios, herederos ya adjudicados), cada una es dueña de una parte ideal, no de un cuarto o un piso concreto. Para vender el inmueble completo firman todos, en persona o con poder notarial suficiente.

Si uno de ellos quiere vender solo su parte a alguien de afuera, la ley da a los demás copropietarios el derecho del tanto: ser preferidos en igualdad de condiciones. Si no se les notifica, pueden impugnar la venta. Comprar solo una parte, además, te deja compartiendo el inmueble con desconocidos.

Si los copropietarios no se ponen de acuerdo, cualquiera puede pedir la división; si el inmueble no se puede dividir, se vende y se reparte el precio, normalmente por vía judicial y con tiempo.

Cómo se detecta: la escritura y el folio real dicen quiénes son los titulares y en qué proporción.

Qué hacer: confirma en el certificado del RPP quiénes son todos los titulares. Si alguno no puede firmar (vive lejos, está enfermo, falleció), resuélvelo antes de la promesa: poder notarial, sucesión o autorización judicial. Que el notario revise que firmen todos o que el derecho del tanto quedó cumplido.`,
    watchOut: [
      'Varía según el estado: confírmalo con un notario de tu estado antes de firmar.',
      'Solo uno de los dueños negocia y dice que «los otros están de acuerdo».',
      'Te ofrecen comprar «la mitad» de una casa.',
      'Uno de los copropietarios falleció o está fuera del país.',
      'Hay pleito familiar entre los titulares.',
    ],
    sources: ['Código Civil Federal, arts. 938 a 979 (copropiedad), art. 973 (derecho del tanto)', 'Códigos civiles estatales (reglas equivalentes)'],
    confidence: 'media',
    confirmWith: ['notario', 'abogado'],
    reviewed: R,
  },
  {
    id: 'mx-condominio-reglamento',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Departamento en condominio: escritura constitutiva, indiviso y reglamento',
    terms: ['condominio', 'regimen de condominio', 'reglamento', 'indiviso', 'areas comunes', 'cajon de estacionamiento', 'administrador', 'asamblea de condominos', 'departamento'],
    audience: 'BOTH',
    summary: 'En un condominio compras tu unidad más una parte de lo común. Revisa que el régimen esté constituido e inscrito y qué permite el reglamento.',
    body: `Un edificio o conjunto se divide legalmente con la escritura constitutiva del régimen de propiedad en condominio, inscrita en el Registro Público de la Propiedad. Ahí se describe cada unidad, su porcentaje de indiviso (su parte de las áreas comunes) y los cajones o bodegas asignados. Sin ese régimen, los departamentos no son unidades independientes y no se pueden escriturar por separado.

El reglamento del condominio fija reglas de uso (mascotas, rentas cortas, obras, uso comercial), cuotas y sanciones. La administración emite la constancia de no adeudo que el notario pide antes de la firma; en varios estados, si se vende con adeudos de cuotas, la deuda sigue a la unidad.

Problemas típicos: el cajón que te muestran no es el que dice la escritura; la terraza o la azotea es área común aunque la use el vendedor; el desarrollador nunca constituyó el régimen; hay obras o derramas aprobadas que todavía no se cobran.

Qué hacer: pide la escritura constitutiva y el reglamento, la constancia de no adeudo y las últimas actas de asamblea. Compara cajones y bodegas con la escritura. Pregunta al administrador por cuotas extraordinarias aprobadas. El notario revisa el régimen; en VARA puedes guardar estos documentos en la ficha del inmueble.`,
    watchOut: [
      'Varía según el estado: confírmalo con un notario de tu estado antes de firmar.',
      'El cajón de estacionamiento «es tuyo» pero no aparece en la escritura.',
      'No existe escritura constitutiva del condominio o no está inscrita.',
      'Hay una cuota extraordinaria aprobada en asamblea que todavía no se cobra.',
      'El reglamento prohíbe el uso que piensas darle (renta corta, oficina, mascotas).',
    ],
    sources: ['Ley de Propiedad en Condominio de Inmuebles para la Ciudad de México y leyes de condominio de cada estado', 'Código Civil Federal, régimen de copropiedad y condominio'],
    confidence: 'media',
    confirmWith: ['notario', 'administración del condominio'],
    reviewed: R,
  },
  {
    id: 'mx-derecho-del-tanto',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Derecho del tanto o de preferencia: quién puede «ganarte» la compra',
    terms: ['derecho del tanto', 'derecho de preferencia', 'preferencia', 'notificar', 'arrendatario preferencia', 'copropietario preferencia', 'tanto'],
    audience: 'BOTH',
    summary: 'Algunas personas tienen derecho a comprar antes que tú al mismo precio: copropietarios, en ciertos casos el inquilino y, en tierra ejidal, familiares y ejidatarios.',
    body: `El derecho del tanto (o de preferencia) obliga al vendedor a ofrecer primero el inmueble, al mismo precio y condiciones, a ciertas personas. Si no se les avisa como marca la ley, pueden pedir que se anule la venta o que se les sustituya como compradores.

Quiénes lo tienen, según el caso: los copropietarios cuando uno vende su parte; en la tierra ejidal, el cónyuge, la concubina o el concubinario y los hijos al ceder derechos parcelarios, y en la primera venta con dominio pleno, familiares, quien trabajó la parcela, ejidatarios, avecindados y el núcleo; y en vivienda rentada, varios códigos civiles dan preferencia al inquilino al corriente en sus pagos. Los plazos y la forma del aviso los fija cada ley y cada código estatal.

Cómo se detecta: la escritura y el folio real (copropiedad), el tipo de tierra (ejido) y si hay un inquilino con contrato vigente.

Qué hacer: si el inmueble tiene varios dueños, está rentado o viene de tierra ejidal, pide al notario que revise si alguien tiene preferencia y cómo dejar constancia del aviso o de la renuncia. No pagues más que un anticipo pequeño hasta resolverlo.`,
    watchOut: [
      'Varía según el estado: confírmalo con un notario de tu estado antes de firmar.',
      'El inmueble está rentado y nadie le avisó al inquilino de la venta.',
      'Un copropietario vende «su mitad» sin avisar a los demás.',
      'La parcela viene de un ejido y es la primera venta tras el dominio pleno.',
    ],
    sources: ['Código Civil Federal, art. 973 (copropiedad) y art. 2448-J (arrendamiento de vivienda)', 'Ley Agraria, arts. 80 y 84', 'Códigos civiles estatales'],
    confidence: 'media',
    confirmWith: ['notario', 'abogado'],
    reviewed: R,
  },
  {
    id: 'mx-usufructo',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'La casa tiene usufructo: alguien tiene derecho a vivir o cobrar la renta',
    terms: ['usufructo', 'usufructuario', 'nuda propiedad', 'derecho de uso', 'habitacion', 'vivir de por vida', 'reserva de usufructo'],
    audience: 'BOTH',
    summary: 'Si hay usufructo inscrito, quien compra recibe la nuda propiedad, pero otra persona puede seguir usando el inmueble o cobrando sus rentas.',
    body: `El usufructo es el derecho de usar un inmueble y quedarse con sus frutos (vivir o cobrar la renta) aunque el dueño sea otro. Es común en familias: los padres donan la casa a los hijos y se reservan el usufructo de por vida.

Si compras un inmueble con usufructo vigente, te vuelves dueño de la «nuda propiedad», pero no puedes ocuparlo ni rentarlo hasta que el usufructo termine (por muerte del usufructuario, por el plazo pactado o por renuncia). Algo parecido pasa con los derechos de uso y de habitación.

Cómo se detecta: aparece en la escritura y en el certificado de libertad de gravamen o en el folio real. También se descubre preguntando quién vive ahí y por qué.

Cómo se resuelve: que el usufructuario renuncie o consolide su derecho en la misma escritura de venta (firma ante el notario), o que vendan juntos usufructuario y nudo propietario. Si el usufructuario murió, se acredita con el acta de defunción para cancelar la inscripción.

Qué hacer: revisa el certificado del RPP buscando usufructo, uso o habitación. Si aparece, pide al notario que diga cómo se cancela antes de firmar la promesa.`,
    watchOut: [
      'Una persona mayor vive en la casa y «no es parte» de la venta.',
      'La escritura del vendedor dice que recibió la casa por donación con reserva de usufructo.',
      'El precio es bajo y nadie explica por qué.',
    ],
    sources: ['Código Civil Federal, título del usufructo, uso y habitación', 'Códigos civiles estatales'],
    confidence: 'media',
    confirmWith: ['notario'],
    reviewed: R,
  },
  {
    id: 'mx-antecedentes-folio-real',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Revisar la historia del inmueble: folio real y antecedentes de propiedad',
    terms: ['folio real', 'antecedentes', 'cadena de titulos', 'historial registral', 'titulo dudoso', 'inmatriculacion', 'antecedente de propiedad', 'escritura antigua'],
    audience: 'BUY',
    summary: 'Antes de comprar se revisa quién es el titular inscrito, cómo llegó a serlo y si hubo saltos o actos dudosos en la cadena de propiedad.',
    body: `Cada inmueble inscrito tiene un folio real en el Registro Público de la Propiedad (RPP) del estado, donde se anotan las compraventas, hipotecas, embargos y avisos. El notario revisa ese folio y la escritura del vendedor para confirmar que quien vende es el titular inscrito y que no hay nada pendiente.

Señales de un título dudoso: el vendedor compró hace muy poco y revende rápido y barato; la escritura anterior se otorgó con un poder; hay una sentencia de juicio que adjudicó el inmueble a alguien sin relación con el titular anterior; el inmueble se «inmatriculó» (entró por primera vez al registro) por resolución judicial o administrativa reciente; la superficie o las medidas cambian entre escrituras.

En la ley mexicana, la venta de cosa ajena es nula, y el registro protege al comprador de buena fe solo en ciertos supuestos. Por eso conviene revisar más que el último antecedente.

Qué hacer: pide copia de la escritura del vendedor con sus datos de inscripción y que el notario consulte el folio real. Si la cadena tiene saltos o actos recientes raros, pide al notario o a un abogado que revise los antecedentes anteriores. En VARA puedes cargar la escritura para una primera lectura y preparar preguntas para el notario.`,
    watchOut: [
      'El vendedor compró hace pocos meses y vende por debajo del mercado.',
      'La escritura anterior se firmó con poder de alguien que ya murió o vive en el extranjero.',
      'El inmueble entró al registro hace poco por una sentencia o resolución administrativa.',
      'La superficie cambia entre una escritura y la siguiente.',
    ],
    sources: ['Código Civil Federal, art. 2270 (venta de cosa ajena) y reglas del Registro Público', 'Leyes y reglamentos estatales del Registro Público de la Propiedad'],
    confidence: 'media',
    confirmWith: ['notario', 'abogado'],
    reviewed: R,
  },

  // ── Familia y sucesiones ────────────────────────────────────────────────────
  {
    id: 'mx-regimen-matrimonial',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'El vendedor está casado: ¿tiene que firmar su cónyuge?',
    terms: ['casado', 'sociedad conyugal', 'bienes mancomunados', 'separacion de bienes', 'esposa', 'esposo', 'conyuge', 'regimen matrimonial', 'acta de matrimonio'],
    audience: 'BOTH',
    summary: 'Depende del régimen matrimonial. En sociedad conyugal el inmueble puede ser de los dos, según las capitulaciones y el código del estado y firman ambos; en separación de bienes firma el titular.',
    body: `En México el matrimonio se celebra bajo sociedad conyugal (bienes mancomunados) o separación de bienes. El régimen consta en el acta de matrimonio y, si hubo capitulaciones, en ese documento.

Con sociedad conyugal, el inmueble comprado durante el matrimonio suele formar parte de la sociedad aunque la escritura esté a nombre de uno solo; por eso el notario pide la firma o el consentimiento del otro cónyuge. Con separación de bienes, el titular vende solo. Las reglas exactas (qué bienes entran, qué pasa con lo comprado antes del matrimonio o heredado) cambian según el código civil del estado y lo pactado.

Si compras sin la firma del cónyuge que debía consentir, la venta puede impugnarse. Al revés, si tú compras casado en sociedad conyugal, el inmueble puede entrar a la sociedad aunque solo firmes tú.

Qué hacer: pide al vendedor su acta de matrimonio y, si las hay, las capitulaciones. Si está en trámite de divorcio, ve la ficha de divorcio. Si el cónyuge no puede ir a la firma, que otorgue un poder notarial especial. El notario define quién firma.`,
    watchOut: [
      'Varía según el estado: confírmalo con un notario de tu estado antes de firmar.',
      'El vendedor dice que es soltero, pero la escritura indica que estaba casado al comprar.',
      'El cónyuge «no quiere enterarse» o «está de viaje» sin poder notarial.',
      'Se casó en el extranjero y no está claro el régimen.',
    ],
    sources: ['Código Civil Federal, títulos de sociedad conyugal y separación de bienes', 'Códigos civiles estatales (reglas propias)'],
    confidence: 'media',
    confirmWith: ['notario'],
    reviewed: R,
  },
  {
    id: 'mx-divorcio-liquidacion',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Vender o comprar cuando los dueños se están divorciando',
    terms: ['divorcio', 'divorciado', 'separados', 'liquidacion de sociedad conyugal', 'convenio de divorcio', 'ex esposa', 'ex esposo', 'expareja'],
    audience: 'BOTH',
    summary: 'Mientras no se liquide la sociedad conyugal, el inmueble sigue siendo de los dos. Hace falta el convenio o la sentencia que diga a quién quedó, o la firma de ambos.',
    body: `El divorcio no reparte por sí solo los bienes. Si estaban casados por sociedad conyugal, hay que liquidarla: en el convenio de divorcio aprobado por el juez o en un acto posterior ante notario se dice a quién se adjudica cada bien. Hasta que eso se formaliza e inscribe, el inmueble sigue a nombre de los dos o de la sociedad.

Riesgos típicos: uno de los ex vende sin el otro; el convenio dice que la casa queda para los hijos o para uno de ellos con una condición; hay una pensión alimenticia respaldada con el inmueble; un juez dictó medidas que impiden disponer de los bienes mientras dura el juicio.

Cómo se detecta: acta de matrimonio con anotación de divorcio, sentencia y convenio, y certificado del Registro Público (puede tener anotaciones del juicio).

Qué hacer: pide la sentencia de divorcio con el convenio y la constancia de que la adjudicación se inscribió. Si todavía no se liquidó, la venta la firman los dos, o se espera a que se formalice. Si hay hijos menores con derechos sobre el inmueble, ve la ficha de menores. El notario revisa los documentos y un abogado familiar resuelve los pendientes del juicio.`,
    watchOut: [
      'Solo uno de los ex negocia y no tiene la sentencia ni el convenio.',
      'El certificado del RPP muestra anotaciones de un juicio familiar.',
      'El convenio dice que la casa es «para los hijos» o queda como respaldo de los alimentos.',
    ],
    sources: ['Código Civil Federal, disolución y liquidación de la sociedad conyugal', 'Códigos civiles y familiares estatales'],
    confidence: 'media',
    confirmWith: ['notario', 'abogado familiar'],
    reviewed: R,
  },
  {
    id: 'mx-concubinato',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Pareja en unión libre (concubinato): ¿tiene derechos sobre la casa?',
    terms: ['concubinato', 'union libre', 'concubina', 'concubino', 'pareja', 'vivimos juntos', 'sociedad de convivencia'],
    audience: 'BOTH',
    summary: 'El concubinato da derechos, sobre todo hereditarios y familiares. Si el dueño fallece o hay conflicto de pareja, la pareja puede reclamar.',
    body: `El concubinato (unión libre que cumple los requisitos de la ley: tiempo de convivencia o hijos en común, sin impedimentos) genera derechos parecidos a los del matrimonio en varios aspectos: alimentos, herencia en la sucesión intestada y, en la tierra ejidal, derecho del tanto. Algunos estados regulan además sociedades de convivencia o figuras similares.

En una compraventa normal, si la escritura está solo a nombre del vendedor y no hay matrimonio, en principio firma él. Pero el concubinato importa cuando el dueño muere (la pareja puede ser heredera), cuando hay un juicio familiar o cuando el inmueble se compró con dinero de los dos aunque esté a nombre de uno.

Qué hacer: pregunta al vendedor su situación familiar y quién vive en el inmueble. Si el dueño falleció, el notario o el juez de la sucesión define quiénes son herederos, incluida la pareja. Si hay conflicto de pareja con el inmueble, consulta a un abogado familiar antes de pagar. Las reglas cambian por estado: confírmalo con el notario.`,
    watchOut: [
      'La pareja del vendedor vive en la casa y no participa de la venta.',
      'El titular falleció y su pareja dice tener derechos.',
      'El inmueble se pagó entre los dos pero está a nombre de uno.',
    ],
    sources: ['Código Civil Federal, concubinato y sucesión legítima', 'Ley Agraria, art. 80', 'Códigos civiles estatales'],
    confidence: 'media',
    confirmWith: ['notario', 'abogado familiar'],
    reviewed: R,
  },
  {
    id: 'mx-patrimonio-familia',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'La casa está constituida como patrimonio de familia',
    terms: ['patrimonio de familia', 'patrimonio familiar', 'inembargable', 'casa familiar', 'vivienda familiar', 'inalienable'],
    audience: 'BOTH',
    summary: 'Los bienes del patrimonio de familia no se pueden vender ni hipotecar mientras sigan afectados: primero hay que extinguir esa afectación.',
    body: `El patrimonio de familia es una figura que protege la casa de una familia: mientras está constituido, el inmueble no se puede vender, hipotecar ni embargar. Se constituye ante juez o, en algunos estados, ante notario, y se inscribe en el Registro Público de la Propiedad.

Para vender, primero hay que extinguir o disminuir el patrimonio de familia por las causas y con el procedimiento que marca el código civil del estado (por ejemplo, cuando se demuestra necesidad o utilidad de la venta), normalmente con intervención judicial y del Ministerio Público si hay menores. Sin eso, la venta puede ser nula.

Cómo se detecta: aparece como anotación en el folio real y en el certificado de libertad de gravamen. También puede figurar en la escritura del vendedor.

Qué hacer: pide al notario que revise el folio real. Si aparece patrimonio de familia, no firmes promesa con fecha corta: el trámite de cancelación puede tardar. Un abogado familiar lleva el procedimiento.`,
    watchOut: [
      'Varía según el estado: confírmalo con un notario de tu estado antes de firmar.',
      'El certificado del RPP menciona «patrimonio de familia».',
      'El vendedor no sabe explicar una anotación familiar en su escritura.',
      'Hay hijos menores que viven en la casa.',
    ],
    sources: ['Código Civil Federal, arts. 723 a 746 (patrimonio de la familia; art. 727 inalienabilidad)', 'Códigos civiles estatales'],
    confidence: 'media',
    confirmWith: ['notario', 'abogado familiar'],
    reviewed: R,
  },
  {
    id: 'mx-menores-incapaces',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Uno de los dueños es menor de edad o tiene una discapacidad que le impide firmar',
    terms: ['menor de edad', 'hijo menor', 'menores', 'tutor', 'interdiccion', 'incapaz', 'autorizacion judicial', 'patria potestad', 'tutela'],
    audience: 'BOTH',
    summary: 'Si un dueño es menor o no puede decidir por sí, sus padres o su tutor no pueden vender libremente: hace falta autorización de un juez.',
    body: `Pasa seguido en herencias: los hijos menores heredan una parte de la casa. Los padres que ejercen la patria potestad no pueden vender ni hipotecar inmuebles del hijo sino por absoluta necesidad o evidente beneficio y con autorización previa del juez. Lo mismo vale para el tutor de una persona que no puede decidir por sí misma.

En el procedimiento el juez revisa que la venta convenga al menor, puede pedir un avalúo y fija cómo se protege su parte del dinero. Interviene el Ministerio Público. Sin esa autorización, la venta puede anularse años después, cuando el menor sea mayor de edad.

Cómo se detecta: la escritura o la sucesión mencionan herederos menores; el certificado del Registro Público muestra copropietarios con fecha de nacimiento reciente; hay un tutor designado.

Qué hacer: si hay menores o personas con tutela entre los dueños, pide la resolución judicial que autoriza la venta antes de la promesa, o pon como condición que se obtenga. Calcula tiempos holgados. El notario no firma sin esa autorización; un abogado familiar lleva el trámite.`,
    watchOut: [
      'Varía según el estado: confírmalo con un notario de tu estado antes de firmar.',
      'Te dicen que la mamá o el papá «firma por los niños».',
      'La herencia incluye hijos menores y nadie habla de juez.',
      'Un copropietario tiene una enfermedad que le impide decidir y no hay tutor designado.',
    ],
    sources: ['Código Civil Federal, art. 436 (bienes del hijo bajo patria potestad) y reglas de tutela', 'Códigos civiles y procedimientos familiares estatales'],
    confidence: 'media',
    confirmWith: ['notario', 'abogado familiar'],
    reviewed: R,
  },
  {
    id: 'mx-propietario-fallecido',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'El dueño murió: cómo se vende una casa con sucesión',
    terms: ['fallecido', 'murio el dueno', 'sucesion', 'herencia', 'heredero', 'intestado', 'testamento', 'juicio sucesorio', 'adjudicacion', 'esta muerto el dueno',
      'heredamos', 'herede', 'heredaron', 'heredo', 'fallecio', 'murio', 'fallecimiento', 'casa heredada', 'departamento heredado'],
    audience: 'BOTH',
    summary: 'Nadie hereda «automáticamente» la escritura: hay que abrir la sucesión (con juez o ante notario), nombrar albacea y adjudicar o vender dentro de ella.',
    body: `Cuando el titular muere, el inmueble pasa a formar parte de su sucesión. Hay dos caminos: sucesión testamentaria (dejó testamento) o intestada (no lo dejó y la ley define los herederos: hijos, cónyuge, concubina o concubinario, padres, hermanos, en el orden que marca el código).

La sucesión se tramita ante un juez familiar o, en muchos estados, ante notario cuando todos los herederos están de acuerdo, son mayores de edad (o están representados) y no hay controversia. Si aparece un conflicto, el notario suspende y pasa al juez. Además, el nuevo Código Nacional de Procedimientos Civiles y Familiares se está aplicando de forma gradual, así que el trámite exacto depende del estado.

En la sucesión se nombra un albacea, se hace inventario y avalúo y al final se adjudica el inmueble a los herederos, lo que se inscribe en el Registro Público. Recién ahí los herederos pueden vender como dueños, o el albacea puede vender dentro de la sucesión con las autorizaciones que pida la ley.

Qué hacer: pide el acta de defunción, el testamento o la constancia de que no existe, y en qué etapa está la sucesión. No compres a «los hijos» sin sucesión. Si se vende dentro de la sucesión, el notario revisa que el albacea tenga facultades y que los herederos consientan.`,
    watchOut: [
      'Varía según el estado: confírmalo con un notario de tu estado antes de firmar.',
      'Los hijos venden «porque son los únicos herederos», sin sucesión abierta.',
      'Un heredero vive en el extranjero o no aparece.',
      'Hay hijos de otra relación o una pareja que no está en la negociación.',
      'Te piden firmar promesa con fecha de escritura sin saber en qué etapa está la sucesión.',
    ],
    sources: ['Código Civil Federal, libro de sucesiones', 'Código Nacional de Procedimientos Civiles y Familiares, juicios sucesorios', 'Códigos de procedimientos y leyes del notariado estatales (tramitación notarial)'],
    confidence: 'media',
    confirmWith: ['notario', 'abogado familiar'],
    reviewed: R,
  },
  {
    id: 'mx-albacea-venta-sucesion',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Comprar a un albacea o a herederos antes de terminar la sucesión',
    terms: ['albacea', 'vender durante la sucesion', 'cesion de derechos hereditarios', 'derechos hereditarios', 'adjudicacion', 'herederos venden', 'inventario'],
    audience: 'BUY',
    summary: 'Se puede comprar dentro de una sucesión, pero solo con el albacea facultado y el consentimiento que pide la ley; la «cesión de derechos hereditarios» tiene riesgos propios.',
    body: `Durante la sucesión hay dos formas comunes de «comprar» antes de la adjudicación:

1. Venta por el albacea: el albacea es quien representa la sucesión. Para vender inmuebles normalmente necesita el consentimiento de los herederos o autorización del juez, según el código del estado. La escritura la firma el albacea ante notario y se inscribe.

2. Cesión de derechos hereditarios: un heredero cede su parte de la herencia, no un inmueble concreto. Quien compra «entra» a la sucesión y queda sujeto a su resultado: si aparecen deudas, otros herederos o un testamento distinto, lo que recibe puede cambiar. Los otros coherederos pueden tener derecho del tanto.

Riesgos: un albacea sin facultades para vender, un heredero que cede más de lo que le toca, herederos que no firman, o una sucesión que se impugna.

Qué hacer: pide la resolución que reconoce herederos y nombra albacea, y pregunta al notario qué autorizaciones faltan. Prefiere esperar la adjudicación o que la venta del albacea tenga todas las firmas. Si te proponen una cesión de derechos hereditarios, revísala con un abogado: no es lo mismo que comprar una casa.`,
    watchOut: [
      'Varía según el estado: confírmalo con un notario de tu estado antes de firmar.',
      'El albacea vende sin que los herederos firmen ni haya autorización judicial.',
      'Te ofrecen «la parte de un hermano» en una casa heredada.',
      'La sucesión está impugnada o hay un testamento en discusión.',
    ],
    sources: ['Código Civil Federal, albaceas y partición de la herencia', 'Código Nacional de Procedimientos Civiles y Familiares y códigos procesales estatales'],
    confidence: 'media',
    confirmWith: ['notario', 'abogado familiar'],
    reviewed: R,
  },
  {
    id: 'mx-herederos-exterior',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Varios herederos, alguno en otro estado o en el extranjero',
    terms: ['herederos', 'heredero en el extranjero', 'vive en estados unidos', 'poder desde el extranjero', 'consulado', 'apostilla', 'hermanos herencia', 'no aparece un heredero'],
    audience: 'BOTH',
    summary: 'Cada heredero tiene que firmar o dar un poder válido. Desde el extranjero se hace ante consulado mexicano o con notario local y apostilla.',
    body: `Cuantos más herederos, más firmas. Si uno vive en otro estado, puede ir a la notaría o dar un poder notarial especial. Si vive en el extranjero, puede otorgar el poder en un consulado mexicano (los cónsules tienen funciones notariales) o ante un fedatario del país donde vive con apostilla y, si hace falta, traducción. El notario mexicano decide si el poder sirve para el acto.

Problemas típicos: un heredero no aparece o no quiere firmar; uno murió y ahora hay que abrir otra sucesión; hay hijos de otra relación que nadie mencionó; los poderes no tienen facultades suficientes para vender.

Cuando un heredero se niega o está ausente, el camino suele ser judicial (partición, venta judicial o declaración de ausencia), y eso lleva tiempo.

Qué hacer: haz una lista de todos los herederos y dónde viven antes de poner fecha. Pide al notario el texto del poder que necesita y que lo revise antes de que se firme en el extranjero. En VARA puedes anotar cada heredero y el estado de su firma en el seguimiento de la operación.`,
    watchOut: [
      'Un heredero «firma después» y la promesa ya tiene fecha de escritura.',
      'El poder del extranjero es general y no menciona actos de dominio sobre ese inmueble.',
      'Aparece un heredero nuevo a mitad del trámite.',
    ],
    sources: ['Ley del Servicio Exterior Mexicano (funciones notariales de los cónsules)', 'Convención de La Haya sobre la apostilla', 'Código Civil Federal, mandato y sucesiones'],
    confidence: 'media',
    confirmWith: ['notario', 'consulado de México'],
    reviewed: R,
  },
  {
    id: 'mx-consulta-testamento',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: '¿Cómo saber si el dueño fallecido dejó testamento?',
    terms: ['dejo testamento', 'buscar testamento', 'aviso de testamento', 'renat', 'testamento publico', 'testamento ologrado', 'hay testamento'],
    audience: 'BOTH',
    summary: 'Los testamentos ante notario se avisan a un registro nacional. Antes de tramitar la sucesión, el notario o el juez consultan si existe alguno.',
    body: `Cuando un notario otorga un testamento, da aviso al archivo de notarías del estado y al Registro Nacional de Avisos de Testamento, que administra la Secretaría de Gobernación junto con los estados. Por eso, al abrir una sucesión, el notario o el juez piden un informe de búsqueda: dice si la persona dejó testamento, ante qué notario y en qué fecha.

Esto importa porque una sucesión intestada puede caerse si después aparece un testamento, y una venta hecha sobre esa base queda en riesgo. También puede haber testamentos ológrafos (escritos de puño y letra) o en otros países, que no siempre aparecen en la búsqueda nacional.

Qué hacer si te venden un inmueble de una persona fallecida: pide la constancia de búsqueda de testamento que obtuvo el notario o el juez de la sucesión. Si la sucesión es intestada, pregunta si se consultó el registro nacional y el archivo del estado donde vivía. Si el difunto vivió en otro país, pregunta si se buscó allá. El notario confirma qué informes son suficientes.`,
    watchOut: [
      'La sucesión intestada se abrió sin informe de búsqueda de testamento.',
      'El difunto vivió años en otro estado o en el extranjero.',
      'Un familiar dice que «había un testamento» que nadie encuentra.',
    ],
    sources: ['Registro Nacional de Avisos de Testamento (Secretaría de Gobernación)', 'Leyes del notariado estatales', 'Código Nacional de Procedimientos Civiles y Familiares (informes de testamento en sucesiones)'],
    confidence: 'media',
    confirmWith: ['notario'],
    reviewed: R,
  },
  {
    id: 'mx-fallece-antes-escritura',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'El vendedor o el comprador murió entre la promesa y la escritura',
    terms: ['murio antes de firmar', 'fallecio el vendedor', 'fallecio el comprador', 'promesa y muerte', 'muerte antes de escriturar', 'herederos promesa'],
    audience: 'BOTH',
    summary: 'La promesa no se extingue con la muerte: pasa a los herederos. Pero la firma se retrasa hasta que la sucesión designe quién puede firmar.',
    body: `Si una de las partes muere después de firmar la promesa de compraventa y antes de la escritura, en general las obligaciones de la promesa pasan a sus herederos: los del vendedor deben vender y los del comprador pueden exigir la compra (o tienen que pagar el saldo). Hay excepciones según lo pactado y el código del estado.

El problema práctico es el tiempo: hasta que se abre la sucesión y se nombra albacea, nadie puede firmar la escritura en nombre del fallecido. Si el vendedor había dado un poder para firmar, ese poder termina con su muerte y ya no sirve.

Si el comprador usaba crédito, el banco o el instituto pueden cancelar la aprobación; el anticipo pasa a ser un derecho de la sucesión del comprador.

Qué hacer: guarda la promesa y los comprobantes de pago. Contacta a la familia y al notario para saber quién será albacea. No pagues saldos a familiares sin que el notario lo autorice. Si la promesa no prevé este caso, un abogado puede negociar con la sucesión plazos nuevos o la devolución.`,
    watchOut: [
      'Un familiar quiere cobrar el saldo «porque es el heredero».',
      'Te dicen que el poder del vendedor «sigue sirviendo».',
      'La promesa no dice nada sobre fallecimiento ni prórroga de plazos.',
    ],
    sources: ['Código Civil Federal, transmisión de obligaciones a herederos y art. 2595 (el mandato termina por muerte)', 'Códigos civiles estatales'],
    confidence: 'media',
    confirmWith: ['notario', 'abogado'],
    reviewed: R,
  },

  // ── Poderes y representación ────────────────────────────────────────────────
  {
    id: 'mx-poder-notarial',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Vende alguien con poder notarial: qué revisar',
    terms: ['poder notarial', 'apoderado', 'poder general', 'poder especial', 'actos de dominio', 'firma con poder', 'representante', 'mandato'],
    audience: 'BUY',
    summary: 'Un poder solo sirve para vender si da facultades de dominio, está vigente y no fue revocado. El notario lo verifica antes de firmar.',
    body: `Cuando el dueño no firma en persona, lo hace un apoderado. Los poderes pueden ser generales (para pleitos y cobranzas, actos de administración o actos de dominio) o especiales (para vender un inmueble concreto). Para vender hace falta, como mínimo, facultad de actos de dominio, y lo más seguro para el comprador es un poder especial que mencione el inmueble.

Qué puede fallar: el poder es solo de administración; tiene un plazo vencido; fue revocado; el dueño murió (el poder termina con la muerte); el apoderado cobra el precio y no se lo entrega al dueño; o el poder es falso.

Los notarios dan aviso de los poderes que otorgan y de sus revocaciones a registros de avisos de poderes, y el notario de la compraventa puede consultarlos y pedir informes a la notaría que otorgó el poder.

Qué hacer: pide copia del poder desde el inicio. Pide al notario que verifique con la notaría de origen que el poder existe y no fue revocado. Paga el precio a una cuenta a nombre del propietario, no del apoderado, salvo que el poder lo autorice y el notario lo confirme. Si puedes, habla directamente con el dueño.`,
    watchOut: [
      'Varía según el estado: confírmalo con un notario de tu estado antes de firmar.',
      'El apoderado pide que le deposites a su cuenta personal.',
      'El poder es antiguo o del extranjero y nadie lo ha verificado.',
      'No puedes hablar nunca con el dueño.',
      'El poder dice «administración», no «actos de dominio».',
    ],
    sources: ['Código Civil Federal, art. 2554 (poderes generales) y arts. 2595 y 2596 (terminación del mandato)', 'Leyes del notariado estatales y registro de avisos de poderes notariales'],
    confidence: 'media',
    confirmWith: ['notario'],
    reviewed: R,
  },
  {
    id: 'mx-poder-falso-revocado',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Poder falso, vencido, revocado o usado después de la muerte del dueño',
    terms: ['poder falso', 'poder revocado', 'poder vencido', 'dueno murio poder', 'poder post mortem', 'revocacion de poder', 'apoderado fraude'],
    audience: 'BUY',
    summary: 'Muchos fraudes usan poderes que ya no sirven o son falsos. Una venta con un poder inválido puede caerse aunque hayas pagado.',
    body: `Un esquema frecuente: alguien aparece con un poder notarial «para vender» la casa de una persona mayor, ausente o fallecida. El poder puede ser falso (notaría inexistente, sellos copiados), haber sido revocado, haber vencido o estar usándose después de la muerte del dueño, cuando ya no vale.

Lo que el apoderado hace sabiendo que el mandato terminó no obliga al dueño; la venta puede anularse y tú quedas reclamando contra quien cobró, que suele desaparecer.

Algunos códigos estatales regulan poderes irrevocables o que siguen surtiendo efecto en casos especiales, pero son excepciones con requisitos; nunca lo asumas sin que el notario lo confirme.

Cómo detectarlo: el poder es muy reciente y el dueño no aparece; el dueño es mayor o vive lejos; el precio es bajo y hay prisa; la notaría que emitió el poder está en otro estado y nadie la contactó.

Qué hacer: que el notario de la operación verifique directamente con la notaría de origen y en el registro de avisos de poderes. Pide el acta de nacimiento o fe de vida del dueño si hay dudas. No pagues fuera de la notaría. Si sospechas fraude, ve la ficha de qué hacer si ya pagaste.`,
    watchOut: [
      'Varía según el estado: confírmalo con un notario de tu estado antes de firmar.',
      'El poder se otorgó días antes de la venta.',
      'El dueño es una persona mayor que «no puede hablar por teléfono».',
      'Te piden pagar antes de que el notario verifique el poder.',
      'La notaría del poder no responde o no existe.',
    ],
    sources: ['Código Civil Federal, arts. 2595 y 2596 (terminación del mandato)', 'Código Penal Federal, fraude y falsificación de documentos', 'Leyes del notariado estatales'],
    confidence: 'media',
    confirmWith: ['notario', 'abogado'],
    reviewed: R,
  },
  {
    id: 'mx-persona-moral-vende',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Vende una empresa o sociedad: qué pedir',
    terms: ['empresa vende', 'sociedad', 'persona moral', 'acta constitutiva', 'representante legal', 'sa de cv', 'asamblea de accionistas', 'desarrolladora'],
    audience: 'BUY',
    summary: 'Si el dueño es una sociedad, hay que revisar su acta constitutiva, quién la representa, que tenga facultades para vender y si necesita aprobación de sus socios.',
    body: `Cuando el inmueble está a nombre de una persona moral (sociedad anónima, S. de R.L., asociación civil, etc.), no firma «el dueño», firma su representante legal con un poder o un nombramiento inscrito.

Qué se revisa: el acta constitutiva y sus reformas inscritas en el Registro Público de Comercio; que el objeto social y los estatutos permitan vender; que el representante tenga facultades de dominio vigentes; si los estatutos exigen aprobación de la asamblea o del consejo para vender inmuebles; y quién es el beneficiario real, porque la ley antilavado lo exige.

Riesgos: un representante destituido sigue firmando; la sociedad está en concurso mercantil o con embargos; el precio se paga a una cuenta de otra empresa; la operación es parte de una salida de socios en pleito.

Qué hacer: pide al vendedor el acta constitutiva, el poder del representante y, si aplica, el acta de asamblea que autoriza la venta. Que el notario revise todo y consulte los registros. El pago va a una cuenta a nombre de la sociedad vendedora.`,
    watchOut: [
      'Te piden depositar a nombre del socio o de otra empresa.',
      'El poder del representante es anterior a un cambio de administración.',
      'La empresa tiene juicios, embargos o está en concurso mercantil.',
    ],
    sources: ['Ley General de Sociedades Mercantiles', 'Ley Federal para la Prevención e Identificación de Operaciones con Recursos de Procedencia Ilícita (beneficiario controlador)', 'Registro Público de Comercio'],
    confidence: 'alta',
    confirmWith: ['notario', 'abogado corporativo'],
    reviewed: R,
  },
  {
    id: 'mx-fideicomiso-inmueble',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'El inmueble está en un fideicomiso: quién puede venderlo',
    terms: ['fideicomiso', 'fiduciaria', 'fideicomisario', 'fideicomitente', 'banco fiduciario', 'fideicomiso de garantia', 'derechos fideicomisarios'],
    audience: 'BOTH',
    summary: 'En un fideicomiso el titular es el banco fiduciario, no la persona. Vender exige instrucciones válidas al fiduciario y revisar para qué se creó el fideicomiso.',
    body: `Hay fideicomisos de varios tipos: de garantía (el inmueble respalda una deuda), de desarrollo inmobiliario (una constructora vende departamentos desde el fideicomiso), de administración o de zona restringida para extranjeros. En todos, la propiedad está a nombre de una institución fiduciaria, y los derechos de quienes participan (fideicomitentes y fideicomisarios) están en el contrato.

Para vender, el fiduciario firma la escritura siguiendo instrucciones de quien tiene derecho a darlas según el contrato. En los fideicomisos de garantía, el acreedor suele tener que liberar el inmueble antes. En desarrollos, el fideicomiso puede exigir que el comprador termine de pagar antes de escriturar.

Riesgos: alguien vende «sus derechos» sin que el contrato lo permita; el fideicomiso respalda una deuda impagada; el desarrollador quiebra y el fideicomiso tiene otros acreedores con prioridad.

Qué hacer: pide copia del contrato de fideicomiso y de sus modificaciones, y una carta del fiduciario que confirme quién puede instruir la venta y si hay adeudos o gravámenes. El notario coordina con el fiduciario; un abogado revisa contratos complejos.`,
    watchOut: [
      'Te venden «derechos de fideicomiso» sin carta del banco fiduciario.',
      'El fideicomiso es de garantía y la deuda sigue viva.',
      'El desarrollador no muestra el contrato de fideicomiso del proyecto.',
    ],
    sources: ['Ley General de Títulos y Operaciones de Crédito, capítulo del fideicomiso', 'Ley de Inversión Extranjera (fideicomisos en zona restringida)'],
    confidence: 'media',
    confirmWith: ['notario', 'institución fiduciaria', 'abogado'],
    reviewed: R,
  },

  // ── Fraudes ─────────────────────────────────────────────────────────────────
  {
    id: 'mx-doble-venta',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Me vendieron la misma casa que a otra persona (doble venta)',
    terms: ['doble venta', 'vendio dos veces', 'vendido a otro', 'otro comprador', 'misma casa dos compradores', 'estafa venta'],
    audience: 'BUY',
    summary: 'Si un inmueble se vende a dos personas, en general gana quien inscribe primero en el Registro Público. Por eso importan el aviso preventivo y la inscripción rápida.',
    body: `La doble venta ocurre cuando el vendedor firma promesas o escrituras con dos compradores distintos. La regla del Código Civil Federal, que repiten muchos códigos estatales, es que para inmuebles prevalece la venta que primero se registró. Quien llegó segundo al Registro Público, aunque haya pagado antes, puede quedarse sin el inmueble y solo con la acción contra el vendedor, que además puede ser un delito de fraude.

Cómo se previene: el notario presenta un aviso preventivo al Registro Público antes de la firma y otro después, que protege tu operación mientras se inscribe; la escritura se presenta a inscripción en el menor tiempo posible; y no entregas dinero importante con una simple promesa privada sin revisión.

Cómo se detecta: el certificado de libertad de gravamen muestra un aviso preventivo de otra notaría; el vendedor apura la firma; aparecen otras personas visitando la casa con «contrato».

Qué hacer: pide al notario que revise el folio real justo antes de la firma y confirme que su aviso preventivo está inscrito. Después de firmar, pregunta cuándo se presenta la escritura al Registro. Si ya te pasó, ve con un abogado: hay acciones civiles y penales.`,
    watchOut: [
      'Varía según el estado: confírmalo con un notario de tu estado antes de firmar.',
      'El certificado muestra un aviso preventivo de otro notario.',
      'El vendedor quiere cobrar todo con una promesa privada.',
      'Otras personas dicen haber apartado el mismo inmueble.',
    ],
    sources: ['Código Civil Federal, arts. 2264 a 2266 (venta de una misma cosa a varias personas)', 'Código Penal Federal, art. 387 (fraude por enajenar sin derecho)', 'Leyes registrales estatales (aviso preventivo)'],
    confidence: 'media',
    confirmWith: ['notario', 'abogado'],
    reviewed: R,
  },
  {
    id: 'mx-suplantacion-identidad',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Falso propietario: alguien se hace pasar por el dueño',
    terms: ['falso dueno', 'suplantacion', 'se hace pasar', 'identidad falsa', 'ine falsa', 'no es el dueno', 'estafa propietario', 'usurpacion de identidad'],
    audience: 'BUY',
    summary: 'Con una identificación falsa y una copia de la escritura, un estafador puede «vender» una casa ajena. La identificación ante notario y la verificación del pago lo dificultan.',
    body: `Es uno de los fraudes más dañinos: el verdadero dueño vive lejos, es mayor o la casa está desocupada. El estafador consigue una copia de la escritura, fabrica una identificación con su foto y los datos del dueño y vende (o pide anticipos) a uno o varios compradores.

El notario identifica a quien firma con su identificación oficial y puede validarla en los sistemas de la autoridad electoral y otros medios; también compara firmas y datos con la escritura. Aun así, el riesgo existe antes de llegar al notario, cuando el estafador cobra apartados o anticipos.

Señales: el «dueño» solo atiende por mensajes; no conoce detalles de la casa ni de sus vecinos; la casa está vacía o rentada a alguien que nunca lo vio; quiere el dinero en una cuenta a nombre de otra persona; el precio es muy bajo y hay prisa.

Qué hacer: pide al vendedor su identificación, comprobante de domicilio, predial y agua a su nombre y compáralos con la escritura. Habla con vecinos o con la administración. No pagues apartados fuera de la notaría sin verificar la identidad. Que el notario valide la identificación antes de cualquier pago fuerte. Si lo sospechas, consulta con un abogado y denuncia ante la fiscalía.`,
    watchOut: [
      'El vendedor solo se comunica por mensajes y evita videollamadas o reuniones.',
      'La cuenta para el anticipo está a nombre de otra persona.',
      'No sabe responder detalles básicos de la casa.',
      'La identificación tiene datos que no coinciden con la escritura.',
    ],
    sources: ['Código Penal Federal, fraude y uso de documentos falsos', 'Leyes del notariado estatales (identificación de comparecientes)'],
    confidence: 'media',
    confirmWith: ['notario', 'abogado'],
    reviewed: R,
  },
  {
    id: 'mx-falso-notario',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Falso notario o escritura apócrifa',
    terms: ['falso notario', 'notaria falsa', 'escritura falsa', 'escritura apocrifa', 'sello falso', 'verificar notario', 'notario existe'],
    audience: 'BUY',
    summary: 'Hay escrituras falsas y supuestos «notarios» o «gestores» que no lo son. Verifica que el notario exista, tenga su número de notaría y que la escritura esté inscrita.',
    body: `En México el notario es un profesional con nombramiento del gobierno del estado, con número de notaría y sede en un municipio. Los colegios de notarios de cada estado publican sus directorios. Un fraude común es la «notaría» que no existe, el «licenciado» que dice trabajar para un notario sin serlo, o una escritura con sellos falsos que nunca se inscribió.

Cómo detectarlo: el número de notaría o el nombre no aparecen en el directorio del colegio o del gobierno del estado; la oficina no es la del directorio; la escritura del vendedor no tiene datos de inscripción en el Registro Público o el folio real no coincide; te piden firmar fuera de la notaría o pagar a una cuenta personal.

Qué hacer: elige tú al notario o confírmalo en el directorio oficial de su estado. Llama al teléfono del directorio (no al que te dieron) y pregunta si la operación está a su cargo. Pide al notario que verifique la escritura del vendedor en el Registro Público. Paga solo según las instrucciones que te dé la notaría por escrito y por canales verificados.`,
    watchOut: [
      'La «notaría» no aparece en el directorio del colegio de notarios del estado.',
      'Te citan a firmar en un café, en la casa o en una oficina distinta.',
      'Los datos de inscripción de la escritura no coinciden con el folio real.',
    ],
    sources: ['Leyes del notariado de cada estado', 'Colegios de notarios estatales (directorios oficiales)', 'Código Penal Federal, falsificación de documentos'],
    confidence: 'media',
    confirmWith: ['notario', 'colegio de notarios del estado'],
    reviewed: R,
  },
  {
    id: 'mx-anticipo-cuenta-ajena',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Me piden el anticipo a otra cuenta o me cambiaron los datos de pago',
    terms: ['cambio de cuenta', 'otra cuenta', 'cuenta ajena', 'deposito a tercero', 'datos bancarios', 'correo falso', 'transferencia', 'pago a gestor'],
    audience: 'BUY',
    summary: 'Paga siempre a una cuenta a nombre del dueño o la que indique la notaría por escrito. Un cambio de datos de último momento es una señal clásica de fraude.',
    body: `Dos fraudes frecuentes:

1. Anticipo a cuenta de un tercero: un «asesor», «gestor» o familiar pide el apartado a su cuenta personal. Si no tiene poder ni autorización por escrito del dueño, ese dinero puede no llegar nunca.

2. Cambio de cuenta: alguien intercepta correos o chats y, justo antes del pago, manda «nuevos datos bancarios» del vendedor o de la notaría. La transferencia se va a una cuenta controlada por el estafador.

Cómo prevenirlo: el pago del apartado se hace a una cuenta a nombre del propietario que figura en la escritura, con recibo firmado. El saldo se paga según las instrucciones escritas de la notaría. Cualquier cambio de cuenta se confirma llamando al teléfono que ya conocías o al del directorio oficial, nunca al número del mensaje nuevo. Revisa que el nombre del titular coincida antes de transferir.

Qué hacer si ya pasó: llama de inmediato a tu banco para pedir que intente frenar la transferencia, presenta la denuncia ante la fiscalía y avisa al notario. Si el banco no responde, puedes acudir a la CONDUSEF.`,
    watchOut: [
      'Te llega un correo o chat con «nuevos datos bancarios» justo antes de pagar.',
      'El nombre del titular de la cuenta no es el del propietario ni el de la notaría.',
      'Te piden urgencia: «si no depositas hoy, se lo damos a otro».',
    ],
    sources: ['Código Penal Federal, fraude', 'Comisión Nacional para la Protección y Defensa de los Usuarios de Servicios Financieros (CONDUSEF)', 'Ley Federal para la Prevención e Identificación de Operaciones con Recursos de Procedencia Ilícita'],
    confidence: 'media',
    confirmWith: ['notario', 'banco', 'abogado'],
    reviewed: R,
  },
  {
    id: 'mx-despojo-invasion',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Ocuparon mi casa o terreno (despojo o invasión)',
    terms: ['despojo', 'invadieron', 'invasores', 'paracaidistas', 'ocuparon mi casa', 'okupas', 'se metieron', 'recuperar casa'],
    audience: 'BOTH',
    summary: 'Ocupar un inmueble ajeno por la fuerza, a escondidas o con engaño es delito de despojo. Se denuncia rápido y se recupera por vía penal o civil, con abogado.',
    body: `Las casas desocupadas, los terrenos baldíos y los inmuebles en sucesión son blanco de invasiones. El Código Penal Federal y los códigos penales de los estados castigan el despojo: ocupar un inmueble ajeno o usarlo sin derecho, con violencia, a escondidas, con amenazas o engaño. Hay penas mayores cuando lo organizan grupos.

Para el comprador, el riesgo es comprar un inmueble ocupado y no poder entrar. Para el vendedor, que la ocupación frene la venta o baje el precio.

Cómo se resuelve: denuncia ante la fiscalía del estado lo antes posible, con la escritura, el predial y fotos; en algunos casos el Ministerio Público puede pedir la restitución provisional. En paralelo o en su lugar, hay juicios civiles para recuperar la posesión. Los tiempos dependen del estado y de las pruebas. No intentes sacar a nadie por la fuerza: puede volverse en tu contra.

Prevención: visita y documenta la propiedad; mantén servicios y predial al corriente a tu nombre; en terrenos, cerca y señaliza. Si compras, exige que la entrega de posesión esté en la escritura o en un acta y verifica en persona que esté desocupada antes de pagar el saldo.`,
    watchOut: [
      'El inmueble está vacío hace tiempo y nadie lo visita.',
      'Al visitar, hay personas que dicen «rentar» o «cuidar» y no muestran contrato.',
      'El vendedor no deja entrar a ver la casa por dentro.',
    ],
    sources: ['Código Penal Federal, arts. 395 y 396 (despojo de inmuebles)', 'Códigos penales y civiles estatales'],
    confidence: 'media',
    confirmWith: ['abogado', 'notario'],
    reviewed: R,
  },
  {
    id: 'mx-publicacion-enganosa',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Anuncio sospechoso: precio demasiado bueno o fotos que no coinciden',
    terms: ['anuncio falso', 'precio muy bajo', 'demasiado barato', 'fotos falsas', 'anuncio enganoso', 'remate', 'publicacion falsa', 'oferta sospechosa'],
    audience: 'BUY',
    summary: 'Un precio muy por debajo de la zona, fotos copiadas o prisa por cobrar un apartado sin mostrar papeles son las señales más comunes de un anuncio engañoso.',
    body: `Los fraudes inmobiliarios suelen empezar con un anuncio: una casa a un precio imposible, fotos sacadas de otro lado, «remates bancarios» que se venden con depósito previo, o terrenos «con escritura» que en realidad son ejidales.

Señales de alerta: precio muy por debajo de inmuebles similares de la zona; el anunciante no permite visitar o solo muestra el exterior; pide un apartado para «separar» antes de enseñar la escritura; dice que es remate o adjudicación bancaria pero no muestra la sentencia ni la escritura de adjudicación; las fotos no coinciden con la dirección.

En desarrollos y casas nuevas, la publicidad y la información comercial están reguladas por la Ley Federal de Protección al Consumidor y la NOM-247-SE-2021, que exigen datos verificables y contratos registrados ante PROFECO.

Qué hacer: compara el precio con otros inmuebles de la zona. Visita en persona. Pide la escritura con folio real antes de cualquier pago. En remates, pide el expediente judicial y revísalo con un abogado: muchos remates se venden con ocupantes o litigios. En VARA puedes cargar el anuncio para que lo analicemos y te preparemos preguntas.`,
    watchOut: [
      'Precio muy por debajo de casas similares de la misma colonia.',
      '«Remate bancario» que exige depósito antes de ver papeles.',
      'No dejan visitar por dentro o cambian la cita a último momento.',
    ],
    sources: ['Ley Federal de Protección al Consumidor (publicidad e información de inmuebles)', 'NOM-247-SE-2021 (información comercial y publicidad de inmuebles)', 'PROFECO'],
    confidence: 'media',
    confirmWith: ['notario', 'abogado', 'PROFECO'],
    reviewed: R,
  },
  {
    id: 'mx-fraude-credito-gestores',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: '«Gestores» que prometen crédito INFONAVIT o FOVISSSTE a cambio de un pago',
    terms: ['gestor', 'coyote', 'tramitador', 'sacar credito', 'credito infonavit gestor', 'cobrar por tramite', 'fraude infonavit', 'desbloquear puntos'],
    audience: 'BUY',
    summary: 'Los trámites de crédito del INFONAVIT y del FOVISSSTE son gratuitos. Quien cobra por «sacarte» el crédito o por «liberar» tus puntos suele ser un fraude.',
    body: `Un fraude muy común: un «gestor» o «coyote» ofrece conseguir el crédito, aumentar tus puntos, «desbloquear» la subcuenta de vivienda o venderte una casa con el crédito ya aprobado, a cambio de un pago. A veces piden tus datos y contraseñas, firman a tu nombre o te hacen comprar una vivienda inflada o abandonada.

El INFONAVIT y el FOVISSSTE informan que sus trámites no tienen costo y que no trabajan con intermediarios que cobren por ellos. La precalificación y la solicitud se hacen por sus canales oficiales. El notario lo asigna o lo valida el instituto, y el avalúo lo hace una unidad de valuación autorizada.

Señales: piden dinero por adelantado; prometen aprobación segura; te piden tu contraseña o tu identificación para «hacerlo ellos»; la vivienda viene «con el crédito incluido»; te proponen declarar un precio mayor para sacar más crédito.

Qué hacer: haz los trámites tú mismo por los canales oficiales del instituto. No compartas contraseñas. Si ya pagaste o firmaste, repórtalo al instituto y presenta denuncia ante la fiscalía; un abogado puede orientarte sobre cómo recuperar lo pagado.`,
    watchOut: [
      'Varía según el estado: confírmalo con un notario de tu estado antes de firmar.',
      'Te cobran por un trámite que el instituto hace sin costo.',
      'Te piden tu contraseña de la cuenta del instituto.',
      'Te proponen escriturar por más del precio real para sacar más crédito.',
    ],
    sources: ['INFONAVIT (avisos sobre trámites gratuitos y fraudes)', 'FOVISSSTE', 'Código Penal Federal, fraude'],
    confidence: 'media',
    confirmWith: ['INFONAVIT o FOVISSSTE', 'notario', 'abogado'],
    reviewed: R,
  },
  {
    id: 'mx-ya-pague-fraude',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Ya pagué y creo que me estafaron: qué hago ahora',
    terms: ['me estafaron', 'fraude', 'ya pague', 'denuncia', 'recuperar dinero', 'fiscalia', 'ministerio publico', 'estafa inmobiliaria'],
    audience: 'BUY',
    summary: 'Actúa rápido: banco primero (intentar frenar el pago), denuncia ante la fiscalía, y guarda todas las pruebas. Un abogado define si conviene la vía penal, la civil o ambas.',
    body: `Si pagaste un apartado, anticipo o saldo y sospechas fraude, el orden importa:

1. Banco, de inmediato: llama a tu banco y reporta la transferencia como fraude. Si fue reciente, a veces se puede retener. Pide número de folio. Si el banco no responde, puedes acudir a la CONDUSEF.

2. Pruebas: guarda contratos, recibos, comprobantes de transferencia, chats, correos, audios, anuncios (con captura y fecha), identificaciones que te mostraron y nombres de testigos.

3. Denuncia: preséntala ante la fiscalía del estado (Ministerio Público) por fraude, despojo, falsificación o lo que corresponda. Lleva todas las pruebas.

4. Notario y Registro: si llegaste a ver a un notario, avísale. Si hay riesgo de que el inmueble se venda a otro, un abogado puede pedir medidas para anotar el litigio en el Registro Público.

5. PROFECO: si quien te cobró es un desarrollador o una inmobiliaria (proveedor), puedes presentar una queja ante PROFECO, además de la vía penal o civil.

Qué no hacer: no pagues a «recuperadores» que prometen devolverte el dinero a cambio de un adelanto; suele ser otro fraude. Un abogado penal o civil te dice qué conviene en tu estado.`,
    watchOut: [
      'Alguien te ofrece «recuperar» tu dinero a cambio de un pago previo.',
      'Esperar semanas antes de avisar al banco.',
      'Borrar chats o mensajes con el estafador.',
    ],
    sources: ['Código Penal Federal, fraude (arts. 386 y 387) y códigos penales estatales', 'CONDUSEF', 'PROFECO (quejas contra proveedores inmobiliarios)'],
    confidence: 'media',
    confirmWith: ['abogado', 'notario'],
    reviewed: R,
  },

  // ── Gravámenes y deudas ─────────────────────────────────────────────────────
  {
    id: 'mx-hipoteca-vendedor-cancelacion',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'La casa tiene hipoteca del banco, INFONAVIT o FOVISSSTE: cómo se cancela',
    terms: ['hipoteca', 'cancelar hipoteca', 'carta de cancelacion', 'credito vigente', 'liberacion de hipoteca', 'debe al banco', 'carta de instruccion', 'saldo del credito'],
    audience: 'BOTH',
    summary: 'Se puede vender una casa con hipoteca, pero la deuda se liquida (normalmente con el dinero de la venta) y la cancelación se firma e inscribe. Sin eso, la hipoteca sigue.',
    body: `Una hipoteca inscrita sigue al inmueble aunque cambie de dueño. Por eso, al vender, el crédito del vendedor se liquida y se cancela la hipoteca en el Registro Público de la Propiedad.

Cómo funciona en la práctica: el vendedor pide a su banco o al instituto un estado de cuenta para liquidación con fecha; el notario coordina que una parte del precio se pague directo al acreedor; el acreedor emite la carta o instrucción de cancelación y el notario la formaliza e inscribe. En el INFONAVIT, cuando el crédito está liquidado, se obtiene la carta de instrucción de cancelación de hipoteca por sus canales oficiales; en el FOVISSSTE y los bancos hay trámites propios.

Riesgos: la casa se escritura y la hipoteca no se cancela nunca; el saldo real es mayor que el informado; hay seguros o adeudos atrasados; el crédito tiene una segunda hipoteca o un cofinanciamiento con otro banco.

Qué hacer: pide al vendedor el estado de cuenta de liquidación actualizado y revísalo con el notario. Que el pago al acreedor salga en la operación, no antes ni a una cuenta del vendedor. Después de la firma, pide al notario la constancia de que la cancelación se inscribió.`,
    watchOut: [
      'Varía según el estado: confírmalo con un notario de tu estado antes de firmar.',
      'El vendedor dice que «ya pagó» pero no tiene carta de cancelación.',
      'Te piden pagar el saldo al vendedor para que él liquide «después».',
      'Hay dos créditos sobre el mismo inmueble (cofinanciamiento).',
    ],
    sources: ['Código Civil Federal, título de la hipoteca', 'INFONAVIT, carta de instrucción de cancelación de hipoteca', 'FOVISSSTE'],
    confidence: 'alta',
    confirmWith: ['notario', 'banco o instituto acreedor'],
    reviewed: R,
  },
  {
    id: 'mx-embargo-juicio',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Embargo, juicio o anotación preventiva sobre el inmueble',
    terms: ['embargo', 'embargada', 'juicio', 'anotacion preventiva', 'demanda', 'litigio', 'gravamen', 'remate judicial'],
    audience: 'BUY',
    summary: 'Un embargo o una demanda anotada en el Registro Público afectan al que compra. Hay que levantarlos antes de firmar o la compra queda expuesta.',
    body: `Además de las hipotecas, en el folio real pueden aparecer embargos (por deudas del dueño con bancos, proveedores, el fisco o en juicios), anotaciones preventivas de demandas que discuten la propiedad, cédulas hipotecarias o resoluciones de autoridades.

Si compras un inmueble con un embargo vigente, el acreedor puede seguir adelante y rematarlo; si hay una demanda anotada, lo que decida el juez puede afectarte aunque no hayas sido parte. Por eso el notario no firma, o lo hace solo con un plan claro para cancelar esas anotaciones.

Cómo se detecta: el certificado de libertad de gravamen que pide el notario; también preguntando al vendedor si tiene juicios en curso.

Cómo se resuelve: el vendedor paga o negocia con el acreedor y obtiene del juez o la autoridad la orden de cancelación, que se inscribe. A veces se paga con el dinero de la venta, pero solo si el notario y el acreedor lo coordinan con un acuerdo y documentos.

Qué hacer: no entregues más que un anticipo hasta ver el certificado. Si aparece un embargo o juicio, pide al notario que te explique qué se necesita para cancelarlo y cuánto puede tardar. Un abogado revisa el expediente.`,
    watchOut: [
      'El certificado de libertad de gravamen tiene anotaciones que el vendedor «no conocía».',
      'El vendedor propone cancelar el embargo «después de la firma».',
      'El inmueble viene de un remate judicial reciente.',
    ],
    sources: ['Leyes estatales del Registro Público de la Propiedad (anotaciones preventivas)', 'Códigos de procedimientos civiles estatales', 'Código Fiscal de la Federación (embargos fiscales)'],
    confidence: 'media',
    confirmWith: ['notario', 'abogado'],
    reviewed: R,
  },
  {
    id: 'mx-vigencia-certificado-gravamen',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'El certificado de libertad de gravamen ya venció o es viejo',
    terms: ['certificado vencido', 'vigencia del certificado', 'certificado viejo', 'libertad de gravamen vigente', 'actualizar certificado', 'certificado de gravamen'],
    audience: 'BUY',
    summary: 'El certificado muestra la situación a su fecha. Uno viejo no dice lo que pasó después; el notario pide uno reciente y el aviso preventivo antes de firmar.',
    body: `El certificado de libertad (o existencia) de gravámenes refleja lo inscrito en el Registro Público el día que se emite. Entre esa fecha y la firma pueden aparecer un embargo, una demanda, otra venta o una hipoteca. Por eso tiene una vigencia práctica corta y el notario lo pide cerca de la firma, normalmente junto con el aviso preventivo que protege la operación durante un tiempo que fija la ley de cada estado.

Riesgos: el vendedor muestra un certificado de hace meses «limpio»; se firma la promesa y se paga un anticipo grande con ese documento; la escritura se retrasa y el aviso preventivo vence antes de la inscripción.

Qué hacer: no aceptes como prueba un certificado que te entregue el vendedor sin fecha reciente. Pide que el notario lo solicite. Si la firma se retrasa, pregunta si hay que pedir uno nuevo o renovar el aviso. Después de la firma, pregunta cuándo se presenta la escritura al Registro para que no venza la protección. Los plazos exactos varían por estado.`,
    watchOut: [
      'Varía según el estado: confírmalo con un notario de tu estado antes de firmar.',
      'El certificado tiene más de algunas semanas y la firma todavía no tiene fecha.',
      'El vendedor ofrece «su» certificado para ahorrar trámite.',
      'La firma se pospone varias veces sin renovar el aviso preventivo.',
    ],
    sources: ['Leyes y reglamentos estatales del Registro Público de la Propiedad (certificados y avisos preventivos)', 'Código Civil Federal, efectos del registro'],
    confidence: 'media',
    confirmWith: ['notario'],
    reviewed: R,
  },
  {
    id: 'mx-adeudos-cuotas-fraccionamiento',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Deudas de mantenimiento, agua o del fraccionamiento que pasan al comprador',
    terms: ['cuotas atrasadas', 'adeudo mantenimiento', 'constancia de no adeudo', 'deuda del agua', 'fraccionamiento', 'cuota extraordinaria', 'deudas de la casa'],
    audience: 'BOTH',
    summary: 'Algunas deudas siguen al inmueble y no a la persona: cuotas de condominio, agua y predial. Pide constancias de no adeudo antes de pagar el saldo.',
    body: `El predial y el agua al corriente los pide el notario (ve la ficha de predial). Pero hay otras deudas que se escapan:

- Cuotas ordinarias y extraordinarias de condominio: en la Ciudad de México y otros estados, el notario debe pedir constancia de no adeudo de la administración; si se vende con adeudos, la unidad responde por ellos.
- Cuotas de fraccionamientos o privadas con asociación de colonos: no siempre hay régimen de condominio, pero la asociación puede negar accesos o servicios hasta que se pague.
- Derramas por obras ya aprobadas en asamblea y no cobradas todavía.
- Servicios a nombre del vendedor (luz, gas, internet) con saldos o equipos sin devolver.

Qué hacer: pide la constancia de no adeudo de cuotas firmada por la administración, las actas de las últimas asambleas y los recibos de agua de varios bimestres. Pregunta si hay cuotas extraordinarias aprobadas. Acuerda por escrito en la promesa que los adeudos anteriores a la entrega son del vendedor y que se pagan con la venta. El notario revisa las constancias que la ley local exige.`,
    watchOut: [
      'La administración no quiere dar constancia de no adeudo.',
      'Hay una obra grande aprobada (impermeabilización, elevadores) sin cobrar.',
      'El recibo de agua muestra consumo estimado o adeudos de años anteriores.',
    ],
    sources: ['Ley de Propiedad en Condominio de Inmuebles para la Ciudad de México (constancia de no adeudo)', 'Leyes de condominio estatales', 'Códigos fiscales y leyes de agua estatales y municipales'],
    confidence: 'media',
    confirmWith: ['notario', 'administración del condominio'],
    reviewed: R,
  },

  // ── Documentos y estado físico ──────────────────────────────────────────────
  {
    id: 'mx-construccion-sin-licencia',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Construcciones sin licencia, ampliaciones no declaradas y uso de suelo',
    terms: ['sin licencia', 'ampliacion', 'construccion irregular', 'uso de suelo', 'licencia de construccion', 'terminacion de obra', 'segundo piso', 'planos'],
    audience: 'BOTH',
    summary: 'Lo construido sin licencia o fuera del uso de suelo puede generar multas, impedir un crédito o exigir regularizar. Compara la escritura y los planos con lo que ves.',
    body: `Es muy común que la casa real sea más grande que la escritura: segundo piso, cuartos en la azotea, local al frente. Si se hizo sin licencia de construcción ni aviso de terminación de obra, puede haber multas, órdenes de demolición en casos graves y problemas con el avalúo y el crédito. Además, el uso de suelo define qué se puede hacer: vivienda, comercio, oficinas, número de niveles.

Para el comprador, el riesgo es heredar la irregularidad: el banco presta sobre lo construido legalmente, el catastro puede cobrar diferencias y regularizar después cuesta tiempo y dinero. Para el vendedor, una ampliación no declarada puede bajar el valor o frenar la venta.

Cómo se detecta: compara la superficie construida de la escritura y la boleta predial con lo que ves; pide licencias, planos autorizados y el aviso de terminación de obra; consulta el uso de suelo en la autoridad municipal (en la Ciudad de México, con el certificado de uso de suelo).

Qué hacer: si hay diferencias, pide a un arquitecto que evalúe qué se puede regularizar y cómo. Negocia el precio o quién paga la regularización y déjalo por escrito. El notario puede pedir que la escritura describa lo construido; un arquitecto o perito evalúa lo técnico.`,
    watchOut: [
      'Varía según el estado: confírmalo con un notario de tu estado antes de firmar.',
      'La boleta predial dice menos metros construidos que los que ves.',
      'No hay planos ni licencias de la ampliación.',
      'Piensas poner un negocio y no revisaste el uso de suelo.',
      'El avalúo bancario sale más bajo porque no reconoce la ampliación.',
    ],
    sources: ['Reglamentos de construcción estatales y municipales', 'Leyes de desarrollo urbano estatales (uso de suelo)', 'Ley Federal de Protección al Consumidor, art. 73 BIS (licencias en inmuebles nuevos)'],
    confidence: 'media',
    confirmWith: ['arquitecto', 'notario', 'dirección de desarrollo urbano del municipio'],
    reviewed: R,
  },
  {
    id: 'mx-superficie-medidas',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Los metros reales no coinciden con la escritura (superficie y linderos)',
    terms: ['superficie', 'metros', 'medidas', 'linderos', 'colindancias', 'deslinde', 'levantamiento topografico', 'alineamiento', 'numero oficial'],
    audience: 'BOTH',
    summary: 'Si el terreno o la construcción miden distinto de lo que dice la escritura, puede haber invasiones de vecinos, problemas de avalúo o de crédito. Se mide antes de firmar.',
    body: `La escritura describe superficie, medidas y colindancias. Con los años aparecen diferencias: bardas mal puestas, vecinos que se corrieron, calles que se ampliaron o errores de origen. También importan la constancia de alineamiento (dónde termina tu predio y empieza la vía pública, y si hay restricciones) y el número oficial que asigna el municipio.

Por qué importa: si el terreno es más chico, pagas por metros que no tienes; si es más grande, el excedente puede no ser tuyo; si hay invasión de un vecino, heredas el conflicto; el banco puede objetar el avalúo.

Cómo se detecta: un levantamiento topográfico o una medición profesional comparada con la escritura y el plano catastral; la constancia de alineamiento y número oficial; mirar bardas y colindancias con los vecinos.

Cómo se resuelve: diferencias menores pueden aclararse en la escritura con un levantamiento; diferencias grandes requieren rectificación de medidas o un juicio o procedimiento de apeo y deslinde, según el estado. Qué hacer: en terrenos y casas solas, pide un levantamiento antes de la promesa y pide al notario cómo reflejar las medidas reales. En VARA puedes cargar el plano para una lectura inicial.`,
    watchOut: [
      'La barda del vecino no coincide con las medidas de la escritura.',
      'El número oficial de la casa no es el de la escritura.',
      'La calle se amplió y el frente del terreno se achicó.',
    ],
    sources: ['Códigos civiles estatales (apeo y deslinde, rectificación)', 'Leyes de catastro estatales', 'Reglamentos municipales de construcción (alineamiento y número oficial)'],
    confidence: 'media',
    confirmWith: ['notario', 'perito topógrafo', 'arquitecto'],
    reviewed: R,
  },
  {
    id: 'mx-sismo-estructura',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Zona sísmica: daños estructurales y dictámenes antes de comprar',
    terms: ['sismo', 'temblor', 'grietas', 'dano estructural', 'dictamen estructural', 'seguridad estructural', 'edificio danado', 'zona sismica'],
    audience: 'BUY',
    summary: 'En zonas sísmicas, un edificio dañado o mal reparado es un riesgo para tu vida y tu dinero. Pide dictamen de un ingeniero estructurista antes de firmar.',
    body: `Buena parte de México es zona sísmica, en especial el centro y la costa del Pacífico. En la Ciudad de México, además, el tipo de suelo amplifica los movimientos. Después de sismos fuertes, muchos edificios quedaron con daños, algunos reparados y otros no.

Qué revisar: grietas en diagonal en muros o columnas, puertas que no cierran, pisos inclinados, juntas separadas con el edificio vecino, refuerzos recientes sin documentos. En edificios, pregunta si hubo dictamen tras los sismos y si hubo obras de reforzamiento con su constancia. En la Ciudad de México ciertos inmuebles deben contar con una constancia de seguridad estructural que firma un corresponsable autorizado y se registra ante la autoridad.

Riesgos: comprar un departamento en un edificio con daño no resuelto; que la administración apruebe un reforzamiento costoso; que el banco o la aseguradora se nieguen; o un dictamen falso.

Qué hacer: pide al vendedor y a la administración los dictámenes y constancias, y consulta el atlas de riesgos de tu ciudad o estado. Antes de firmar, contrata a un ingeniero estructurista independiente para revisar. Si hay daño, que el precio y el contrato lo reflejen, o no compres.`,
    watchOut: [
      'Grietas en diagonal en muros de carga o columnas.',
      'Recubrimientos recientes que tapan muros (pintura, lambrines) sin explicación.',
      'El edificio tuvo daño en un sismo y no hay dictamen ni constancia de reparación.',
      'La administración habla de un reforzamiento pendiente.',
    ],
    sources: ['Reglamento de Construcciones para la Ciudad de México y normas técnicas complementarias', 'Instituto para la Seguridad de las Construcciones de la Ciudad de México (constancia de seguridad estructural)', 'CENAPRED, Atlas Nacional de Riesgos'],
    confidence: 'media',
    confirmWith: ['ingeniero estructurista', 'arquitecto', 'notario'],
    reviewed: R,
  },
  {
    id: 'mx-zonas-riesgo-federales',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Terreno inundable, junto a río, playa, carretera o línea de alta tensión',
    terms: ['inundable', 'zona federal', 'rio', 'barranca', 'playa', 'zona federal maritimo terrestre', 'derecho de via', 'carretera', 'alta tension', 'zona de riesgo'],
    audience: 'BUY',
    summary: 'Las franjas federales (playa, ríos, carreteras, vías y líneas eléctricas) no se compran como propiedad privada, y las zonas de riesgo pueden prohibir construir.',
    body: `Algunas franjas de terreno son del Estado aunque estén pegadas a tu lote: la zona federal marítimo terrestre (una franja de tierra junto a la playa que se usa con concesión, no se compra), las zonas federales de ríos, arroyos y lagos, y los derechos de vía de carreteras, vías férreas, ductos y líneas eléctricas. Ahí no se puede ser dueño y construir suele estar prohibido o limitado.

Además, hay zonas de riesgo: cauces, barrancas, laderas inestables, zonas inundables o con hundimientos. Los planes de desarrollo urbano y los atlas de riesgos pueden prohibir o condicionar la construcción.

Riesgos: pagar por un terreno que en parte es federal; que te nieguen licencia; que la casa se inunde cada temporada; que el seguro no la cubra.

Cómo se detecta: el plano y la escritura no deberían incluir la zona federal; la constancia de alineamiento y el uso de suelo indican restricciones; los atlas de riesgo municipales o estatales; preguntar a vecinos por inundaciones.

Qué hacer: en terrenos cerca de agua, costa o infraestructura, pide al municipio constancia de alineamiento y uso de suelo, y consulta con un notario y un perito topógrafo antes de comprar. Si hay concesión de zona federal, revísala con un abogado: se transmite con autorización de la autoridad, no por escritura de compraventa.`,
    watchOut: [
      'El terreno «llega hasta la playa» o «hasta el río».',
      'Hay postes o torres de alta tensión cruzando o muy cerca.',
      'Los vecinos cuentan que la calle se inunda en temporada de lluvias.',
      'Te venden una «concesión» como si fuera propiedad.',
    ],
    sources: ['Ley General de Bienes Nacionales (zona federal marítimo terrestre)', 'Ley de Aguas Nacionales (zonas federales de cauces)', 'Ley de Caminos, Puentes y Autotransporte Federal (derecho de vía)', 'CENAPRED, Atlas Nacional de Riesgos'],
    confidence: 'media',
    confirmWith: ['notario', 'perito topógrafo', 'abogado'],
    reviewed: R,
  },
  {
    id: 'mx-servicios-tomas',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Agua, luz y gas: tomas irregulares o servicios que no existen',
    terms: ['toma de agua', 'luz', 'medidor', 'diablito', 'gas', 'pipa', 'sin agua', 'servicios', 'drenaje', 'factibilidad'],
    audience: 'BUY',
    summary: 'Una casa sin tomas regulares de agua o luz, o en zona sin factibilidad de servicios, puede ser muy cara de regularizar o no tener solución.',
    body: `En muchas zonas el agua llega por tandeo o por pipas, hay colonias sin drenaje y lotes sin factibilidad de servicios. También aparecen conexiones irregulares de luz o agua que, al detectarse, generan cortes, multas o cargos retroactivos.

Qué revisar: que exista contrato de agua y luz con medidor a nombre del dueño o del inmueble; recibos recientes con consumo real (no estimado); que el drenaje vaya a la red y no a una fosa improvisada; cisterna y tinaco en buen estado; si hay gas natural o estacionario y su instalación es segura.

En terrenos y desarrollos nuevos: pide la factibilidad de servicios que emite el organismo de agua y la autorización del fraccionamiento; sin ellas, puede pasar mucho tiempo antes de que haya servicios.

Qué hacer: pide recibos de varios meses y el número de contrato. Pregunta a vecinos cuántos días llega el agua. Si piensas usar crédito, el avalúo y el banco revisan servicios básicos. Deja por escrito en la promesa que el vendedor entrega tomas y medidores regulares y al corriente. Un arquitecto puede revisar instalaciones; el notario revisa los adeudos.`,
    watchOut: [
      'Varía según el estado: confírmalo con un notario de tu estado antes de firmar.',
      'No hay medidor de luz o el cable viene «del poste» sin contrato.',
      'El recibo de agua es por cuota fija o estimado desde hace años.',
      'En la zona el agua llega solo algunos días a la semana.',
      'Lote nuevo sin factibilidad de servicios del organismo de agua.',
    ],
    sources: ['Leyes estatales de agua y organismos operadores municipales', 'Ley del Servicio Público de Energía Eléctrica y disposiciones de CFE', 'Ley Federal de Protección al Consumidor, art. 73 BIS (servicios básicos en inmuebles nuevos)'],
    confidence: 'media',
    confirmWith: ['arquitecto', 'notario', 'organismo de agua municipal'],
    reviewed: R,
  },

  // ── Ocupación ───────────────────────────────────────────────────────────────
  {
    id: 'mx-inquilino-ocupado',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Comprar una casa rentada: qué pasa con el inquilino',
    terms: ['inquilino', 'rentada', 'arrendamiento', 'contrato de renta', 'arrendatario', 'casa ocupada', 'comprar con inquilino'],
    audience: 'BOTH',
    summary: 'Si la casa está rentada, el contrato de arrendamiento sigue vigente con el nuevo dueño. El inquilino puede tener derecho de preferencia para comprar.',
    body: `En la ley mexicana, si se vende un inmueble rentado mientras el contrato está vigente, el arrendamiento subsiste en los mismos términos: el comprador pasa a ser el arrendador y no puede sacar al inquilino antes de que termine el contrato, salvo causas legales.

Además, en vivienda varios códigos civiles dan al inquilino al corriente un derecho de preferencia para comprar en igualdad de condiciones, con aviso por escrito del precio y las condiciones. Si no se le avisa, puede reclamar.

Riesgos para el comprador: no poder mudarte cuando pensabas; un inquilino que deja de pagar o no se va al terminar el contrato; depósitos en garantía que nadie te transfirió. Para el vendedor: que el inquilino impugne la venta por no haber sido notificado.

Qué hacer: pide copia del contrato de arrendamiento, los últimos recibos y la constancia del depósito. Decide si compras con el inquilino (y la renta) o si la entrega debe ser desocupada; en ese caso, que la promesa lo diga y el saldo se pague contra entrega. Pregunta al notario si hay que notificar al inquilino su preferencia y cómo dejarlo documentado.`,
    watchOut: [
      'Varía según el estado: confírmalo con un notario de tu estado antes de firmar.',
      'El vendedor dice que el inquilino «se va cuando sea» sin nada por escrito.',
      'El contrato vence después de la fecha en que pensabas mudarte.',
      'Nadie le avisó al inquilino de la venta.',
    ],
    sources: ['Código Civil Federal, art. 2409 (el arrendamiento subsiste si se transmite la propiedad) y art. 2448-J (preferencia del arrendatario)', 'Códigos civiles estatales'],
    confidence: 'media',
    confirmWith: ['notario', 'abogado'],
    reviewed: R,
  },
  {
    id: 'mx-ocupantes-entrega',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Hay gente viviendo sin contrato o el vendedor no entrega la casa',
    terms: ['entrega de la casa', 'no me entrega', 'ocupantes', 'cuidador', 'familiar vive ahi', 'desalojo', 'entrega de posesion', 'llaves'],
    audience: 'BUY',
    summary: 'Firmar la escritura no saca a nadie de la casa. Si hay ocupantes sin título o el vendedor no entrega, puede hacer falta un juicio. Paga el saldo contra entrega.',
    body: `La escritura te hace dueño, pero la posesión (tener las llaves y la casa libre) es otra cosa. Problemas frecuentes: un familiar del vendedor, un excuidador o un antiguo inquilino sigue viviendo ahí; el vendedor pide «unas semanas más»; alguien dice tener derechos por haber vivido años en el lugar (y en ciertos casos puede reclamar prescripción).

Si el ocupante no se va por las buenas, el camino es judicial: juicios para recuperar la posesión o, si hubo ocupación ilegal, denuncia por despojo. Toma tiempo y cuesta, y las reglas dependen del estado.

Cómo prevenirlo: visita el inmueble varias veces y pregunta quién vive ahí; pide que la promesa y la escritura digan la fecha y la forma de entrega «libre de ocupantes»; retén una parte del precio hasta la entrega física o fija una pena convencional por cada día de atraso; haz un acta o recibo de entrega con lecturas de medidores y llaves.

Qué hacer: si al visitar hay personas que no son el vendedor, pide que se aclare su situación por escrito antes de la promesa. Si ya firmaste y no te entregan, consulta con un abogado.`,
    watchOut: [
      'Un familiar del vendedor vive en la casa y no participa de la venta.',
      'El vendedor no deja revisar todas las habitaciones.',
      'La promesa no fija fecha de entrega ni pena por atraso.',
    ],
    sources: ['Código Civil Federal, posesión y prescripción', 'Código Penal Federal, art. 395 (despojo)', 'Códigos de procedimientos civiles estatales'],
    confidence: 'media',
    confirmWith: ['notario', 'abogado'],
    reviewed: R,
  },

  // ── Promesa y escritura ─────────────────────────────────────────────────────
  {
    id: 'mx-clausulas-promesa',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Cláusulas peligrosas en la promesa: arras, pena convencional y plazos',
    terms: ['clausulas', 'pena convencional', 'arras', 'incumplimiento', 'rescision', 'plazo', 'condicion suspensiva', 'devolucion del anticipo'],
    audience: 'BOTH',
    summary: 'La promesa define qué pasa si algo falla. Revisa plazos, penas, qué se devuelve y en qué condiciones antes de firmar.',
    body: `La promesa de compraventa obliga a firmar la escritura en un plazo y condiciones. Para que valga, debe constar por escrito, contener los elementos del contrato definitivo y tener un plazo. Lo que más problemas trae:

- Plazos irreales: una fecha de escritura que no contempla la sucesión, el crédito o la cancelación de la hipoteca.
- Pena convencional desequilibrada: si el comprador no cumple pierde todo, pero si el vendedor no cumple solo devuelve el anticipo.
- Sin condiciones: no dice qué pasa si el crédito no sale, si el certificado muestra un embargo o si el avalúo es menor.
- Anticipos que no se descuentan del precio o que se pagan a una persona distinta del dueño.
- Entrega sin fecha ni estado (libre de ocupantes, con qué muebles).
- Gastos e impuestos sin repartir.

Qué hacer: pide que la promesa diga fecha y notaría para la firma; qué documentos entrega cada parte y cuándo; condiciones (crédito, certificado limpio, avalúo); qué se devuelve y en cuánto tiempo si la operación se cae sin culpa de nadie; penas parejas para ambos. Antes de firmar, que la revise el notario o un abogado. En VARA puedes cargarla para una primera lectura con alertas y preguntas.`,
    watchOut: [
      'La pena solo castiga a una de las partes.',
      'No dice qué pasa si el crédito no se aprueba.',
      'La fecha de firma no considera trámites pendientes (sucesión, cancelación de hipoteca).',
      'El anticipo se paga a alguien que no es el propietario.',
    ],
    sources: ['Código Civil Federal, contrato de promesa (arts. 2243 a 2247) y cláusula penal', 'NOM-247-SE-2021 (promesas y contratos de adhesión con desarrolladores)'],
    confidence: 'media',
    confirmWith: ['notario', 'abogado'],
    reviewed: R,
  },
  {
    id: 'mx-gastos-escrituracion',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: '¿Quién paga los gastos de escrituración?',
    terms: ['gastos de escrituracion', 'quien paga', 'honorarios del notario', 'derechos de registro', 'costos de escritura', 'gastos notariales', 'cuanto cuesta escriturar'],
    audience: 'BOTH',
    summary: 'Por costumbre el comprador paga la mayor parte (honorarios, ISAI, derechos de registro) y el vendedor su ISR y la cancelación de su hipoteca, pero se puede pactar distinto.',
    body: `En México los gastos de una compraventa se reparten así, por costumbre y salvo pacto en contrario: el comprador paga los honorarios del notario por la escritura, el ISAI o impuesto de traslado de dominio, los derechos de inscripción en el Registro Público, el avalúo y los certificados; el vendedor paga su ISR por la venta (si no está exento), la cancelación de su hipoteca y los adeudos del inmueble hasta la entrega. Si hay crédito, se suman gastos del banco o del instituto.

Los montos cambian por estado, municipio, valor del inmueble y notaría; los aranceles notariales son locales. Los calcula el notario.

Riesgos: no presupuestar los gastos y no poder firmar; pactar «gastos por mitades» sin aclarar qué incluye; escriturar por un valor menor para pagar menos impuestos (ve la ficha de precio simulado).

Qué hacer: pide al notario una cotización por escrito con el desglose antes de firmar la promesa, y que la promesa diga quién paga cada concepto. En VARA puedes ver una estimación en la sección Costos, con el nivel de confianza del dato de tu estado; la cifra final la da el notario.`,
    watchOut: [
      'Varía según el estado: confírmalo con un notario de tu estado antes de firmar.',
      'La promesa dice «gastos por mitades» sin detallar.',
      'Nadie pidió cotización del notario y la firma es en pocos días.',
      'Te sugieren declarar menos precio para ahorrar impuestos.',
    ],
    sources: ['Leyes del notariado y aranceles notariales estatales', 'Leyes de hacienda estatales y municipales (ISAI)', 'Ley del Impuesto sobre la Renta (enajenación de inmuebles)'],
    confidence: 'media',
    confirmWith: ['notario'],
    reviewed: R,
  },
  {
    id: 'mx-inscripcion-rpp-plazo',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Ya firmé ante notario, pero la escritura no está inscrita',
    terms: ['inscripcion', 'no esta inscrita', 'testimonio', 'cuanto tarda la escritura', 'registro de la escritura', 'entregan escrituras', 'escritura no llega'],
    audience: 'BUY',
    summary: 'Hasta que la escritura se inscribe en el Registro Público, tu compra no vale plenamente frente a terceros. Da seguimiento al trámite y pide la constancia.',
    body: `Después de la firma, el notario paga los impuestos, presenta la escritura al Registro Público de la Propiedad (RPP) del estado y, cuando está inscrita, te entrega el testimonio con los datos de inscripción. Ese proceso puede tardar desde semanas hasta meses según el estado y la carga del registro.

Mientras no se inscribe, el aviso preventivo protege tu operación durante el plazo que marca la ley del estado. Si ese plazo vence sin inscripción, o si el notario no presenta a tiempo, un embargo u otra venta inscrita antes podría afectarte.

Problemas frecuentes: el registro rechaza la escritura por un dato mal escrito o un antecedente pendiente; faltan pagos de derechos; el testimonio no se entrega y nadie avisa; en sucesiones o ventas con poder, faltan documentos.

Qué hacer: al firmar, pregunta al notario la fecha estimada de presentación y de entrega del testimonio, y pide el número de entrada o folio del trámite. Si pasa el plazo, pide una explicación por escrito. Guarda el testimonio en un lugar seguro y una copia digital en VARA.`,
    watchOut: [
      'Varía según el estado: confírmalo con un notario de tu estado antes de firmar.',
      'Pasaron varios meses y la notaría no informa avances.',
      'El registro rechazó la escritura y nadie te avisó.',
      'Te entregan una copia simple sin datos de inscripción.',
    ],
    sources: ['Leyes estatales del Registro Público de la Propiedad', 'Leyes del notariado estatales', 'Código Civil Federal, efectos del registro frente a terceros'],
    confidence: 'media',
    confirmWith: ['notario'],
    reviewed: R,
  },
  {
    id: 'mx-precio-simulado',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Me proponen escriturar por menos del precio real',
    terms: ['escriturar por menos', 'precio menor', 'valor bajo', 'pago por fuera', 'simulacion', 'subvaluar', 'ahorrar impuestos', 'diferencia en efectivo'],
    audience: 'BOTH',
    summary: 'Declarar un precio menor para pagar menos impuestos expone a las dos partes: el comprador pierde base para su futura venta y ambos arriesgan multas y problemas legales.',
    body: `Es una propuesta frecuente: escriturar por un valor bajo y pagar la diferencia «por fuera», a veces en efectivo. Parece un ahorro, pero trae problemas:

- Para el comprador: cuando vendas, tu costo de adquisición será el valor bajo de la escritura, y tu ISR por la venta puede ser mucho mayor. Si la operación se anula, solo podrás reclamar lo que dice la escritura.
- Para el vendedor: la autoridad fiscal puede determinar el valor real con el avalúo y cobrar diferencias con multas y recargos.
- Para ambos: el pago en efectivo para inmuebles tiene límites en la ley antilavado; el notario debe identificar la forma de pago y avisar ciertas operaciones. Simular el precio puede tener consecuencias fiscales y, en casos graves, penales.

Además, el ISAI y otros impuestos suelen calcularse sobre el valor mayor entre el precio, el avalúo y el valor catastral, así que el «ahorro» muchas veces no existe.

Qué hacer: escritura por el precio real y paga por transferencia o medios bancarios trazables, con comprobantes. Si te presionan para declarar menos, consulta con el notario y con un contador antes de aceptar.`,
    watchOut: [
      'Varía según el estado: confírmalo con un notario de tu estado antes de firmar.',
      'Te piden una parte del precio en efectivo «sin recibo».',
      'El vendedor condiciona la venta a declarar menos.',
      'La diferencia se documenta en un contrato privado aparte.',
    ],
    sources: ['Ley del Impuesto sobre la Renta (enajenación de inmuebles y costo de adquisición)', 'Ley Federal para la Prevención e Identificación de Operaciones con Recursos de Procedencia Ilícita (límites de efectivo)', 'Código Fiscal de la Federación'],
    confidence: 'media',
    confirmWith: ['notario', 'contador'],
    reviewed: R,
  },
  {
    id: 'mx-isr-exencion-riesgos',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Vendo mi casa: errores comunes con la exención del ISR',
    terms: ['exencion isr', 'casa habitacion', 'no pagar isr', 'comprobante de domicilio', 'vendi otra casa', 'exento', 'impuesto venta casa'],
    audience: 'SELL',
    summary: 'La exención de ISR por casa habitación tiene requisitos y límites. Si no los cumples, el notario retiene el impuesto y puedes llevarte una sorpresa al cobrar.',
    body: `Quien vende su casa habitación puede quedar exento del ISR, total o parcialmente, si cumple los requisitos de la ley y de las reglas del SAT. Los más comunes: demostrar que el inmueble es tu casa habitación con documentos a tu nombre (credencial, comprobantes de domicilio), no haber usado la exención en un periodo anterior que fija la ley, y que el valor esté dentro del tope. El notario verifica los requisitos y consulta si usaste la exención antes.

Errores frecuentes: comprobantes de domicilio a nombre de otra persona o de otra dirección; la casa estaba rentada o se usaba como oficina; vendiste otra casa hace poco con exención; los cónyuges no acreditan cada uno su parte; el terreno es mucho más grande de lo habitual o la casa es de lujo y la exención no cubre todo.

Si no se cumplen, el notario calcula y retiene el ISR sobre la ganancia (precio menos costo actualizado y deducciones). Las facturas de mejoras y los gastos de compra ayudan a deducir.

Qué hacer: antes de fijar el precio, pide al notario que revise si te alcanza la exención y qué documentos necesita. Junta escritura de compra, facturas de mejoras y comprobantes de domicilio. Para dudas, un contador.`,
    watchOut: [
      'Varía según el estado: confírmalo con un notario de tu estado antes de firmar.',
      'Tus comprobantes de domicilio no están a tu nombre ni en esa dirección.',
      'Usaste la exención en otra venta reciente.',
      'La casa estuvo rentada o se usó como negocio.',
    ],
    sources: ['Ley del Impuesto sobre la Renta (exención por enajenación de casa habitación)', 'Resolución Miscelánea Fiscal vigente (SAT)'],
    confidence: 'media',
    confirmWith: ['notario', 'contador'],
    reviewed: R,
  },

  // ── Créditos ────────────────────────────────────────────────────────────────
  {
    id: 'mx-credito-se-cae',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'El crédito no salió o el avalúo bancario fue menor al precio',
    terms: ['no salio el credito', 'credito rechazado', 'avaluo bajo', 'avaluo menor', 'banco presta menos', 'cofinanciamiento', 'cofinavit', 'falta enganche'],
    audience: 'BUY',
    summary: 'Si compras con crédito, la promesa debe prever qué pasa si el banco no aprueba o presta menos. Si no, puedes perder el anticipo.',
    body: `Con crédito bancario, INFONAVIT, FOVISSSTE o un cofinanciamiento entre ellos, la aprobación final depende de tu perfil, del avalúo del inmueble y de la revisión de sus papeles. Tres cosas pueden fallar:

1. El crédito se niega o se retrasa (por buró, ingresos, cambio de empleo, documentos).
2. El avalúo sale por debajo del precio: el banco presta en función del menor entre el precio y el avalúo, y la diferencia la pones tú.
3. El inmueble no califica: construcciones irregulares, régimen de condominio sin constituir, sucesión pendiente, falta de servicios.

Si la promesa no dice nada, el vendedor puede reclamar la pena convencional o quedarse con el anticipo por incumplimiento.

Qué hacer: precalifícate antes de comprometerte. Pide que la promesa diga que el contrato queda sin efecto y el anticipo se devuelve si el crédito no se aprueba en un plazo razonable, o si el avalúo resulta menor y no se renegocia el precio. Pregunta al banco o al instituto qué documentos del inmueble revisan y pídeselos al vendedor desde el inicio. El notario de la institución revisa al final; un asesor de crédito o el propio banco te explican los requisitos.`,
    watchOut: [
      'Varía según el estado: confírmalo con un notario de tu estado antes de firmar.',
      'La promesa no tiene condición de crédito.',
      'Tienes un enganche justo y no consideraste un avalúo menor.',
      'El inmueble tiene ampliaciones sin licencia que el avalúo no reconoce.',
    ],
    sources: ['Ley del INFONAVIT y reglas de crédito del Instituto', 'Ley del ISSSTE (FOVISSSTE)', 'Código Civil Federal, promesa y condiciones'],
    confidence: 'media',
    confirmWith: ['notario', 'banco o instituto de vivienda'],
    reviewed: R,
  },

  // ── Desarrollos y preventa ──────────────────────────────────────────────────
  {
    id: 'mx-preventa-desarrollador',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Comprar en preventa: atrasos, cambios y quiebra del desarrollador',
    terms: ['preventa', 'desarrollador', 'desarrolladora', 'obra en construccion', 'atraso en la entrega', 'profeco', 'contrato de adhesion', 'departamento en planos'],
    audience: 'BUY',
    summary: 'En preventa pagas antes de que exista el inmueble. Revisa licencias, fideicomiso, contrato registrado ante PROFECO y qué pasa si se atrasa o no se termina.',
    body: `La preventa ofrece mejor precio a cambio de esperar. El riesgo es que la obra se atrase, cambie o no se termine, y que tu dinero quede atrapado.

Qué exige la regulación: los desarrolladores que venden vivienda son proveedores sujetos a la Ley Federal de Protección al Consumidor. Deben informar licencias, permisos, uso de suelo, materiales y servicios; usar contratos de adhesión registrados ante PROFECO; y la NOM-247-SE-2021 establece los elementos mínimos de esos contratos, incluida la fecha de entrega y la pena o los daños y perjuicios por retraso no justificado.

Cómo reducir el riesgo: verifica que el terreno sea del desarrollador o de un fideicomiso del proyecto (folio real); pide licencia de construcción, manifestación de impacto urbano si aplica y el número de registro del contrato ante PROFECO; revisa quién recibe los pagos (idealmente un fideicomiso o cuenta del proyecto); investiga obras anteriores del desarrollador; evita pagar casi todo antes de que avance la obra.

Si hay atraso o incumplimiento: reclama por escrito según el contrato; puedes presentar queja ante PROFECO; si el desarrollador quiebra, un abogado evalúa tu posición frente a otros acreedores. El notario formaliza la escritura al final.`,
    watchOut: [
      'Varía según el estado: confírmalo con un notario de tu estado antes de firmar.',
      'El contrato no tiene número de registro ante PROFECO.',
      'No hay licencia de construcción o el terreno no está a nombre del desarrollador.',
      'Te piden pagar la mayor parte del precio antes de que la obra avance.',
      'No hay fecha de entrega concreta ni pena por retraso.',
    ],
    sources: ['Ley Federal de Protección al Consumidor, arts. 73 y 73 BIS (inmuebles)', 'NOM-247-SE-2021', 'PROFECO, Registro Público de Contratos de Adhesión'],
    confidence: 'media',
    confirmWith: ['notario', 'abogado', 'PROFECO'],
    reviewed: R,
  },
  {
    id: 'mx-vicios-construccion-nueva',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Casa nueva con defectos: garantías del desarrollador',
    terms: ['defectos casa nueva', 'garantia', 'humedad', 'filtraciones', 'grietas nueva', 'impermeabilizacion', 'reclamo desarrollador', 'vicios de construccion'],
    audience: 'BUY',
    summary: 'La ley obliga a desarrolladores y constructores a dar garantías mínimas por estructura, impermeabilización y demás elementos. Documenta y reclama por escrito.',
    body: `Cuando compras vivienda nueva a un desarrollador, la Ley Federal de Protección al Consumidor fija garantías mínimas que el proveedor debe dar: una más larga para cuestiones estructurales, otra para impermeabilización y una menor para el resto de los elementos. El contrato registrado ante PROFECO debe indicar las garantías y cómo hacerlas valer.

Defectos típicos: filtraciones y humedad, grietas, instalaciones eléctricas o hidráulicas mal hechas, acabados distintos a los ofrecidos, áreas comunes inconclusas, superficie menor a la prometida.

Cómo actuar: al recibir, haz una revisión detallada (idealmente con un arquitecto) y anota observaciones en el acta de entrega. Si aparece un defecto después, reclama por escrito al desarrollador dentro del plazo de garantía, con fotos y fechas. Si no responde, presenta queja ante PROFECO; en casos graves, un abogado evalúa la vía civil. Además del régimen de consumo, el código civil prevé el saneamiento por vicios ocultos.

Qué hacer ahora: guarda contrato, acta de entrega, planos y la publicidad que te mostraron (lo ofrecido en publicidad obliga al proveedor). En VARA puedes registrar los defectos con fotos para armar el reclamo.`,
    watchOut: [
      'Varía según el estado: confírmalo con un notario de tu estado antes de firmar.',
      'Te piden firmar el acta de entrega «sin observaciones» con prisa.',
      'El contrato no dice cuánto duran las garantías ni cómo reclamarlas.',
      'Los acabados entregados no coinciden con la publicidad.',
    ],
    sources: ['Ley Federal de Protección al Consumidor, art. 73 QUÁTER (garantías de inmuebles)', 'NOM-247-SE-2021', 'Código Civil Federal, art. 2142 (vicios ocultos)'],
    confidence: 'media',
    confirmWith: ['arquitecto', 'abogado', 'PROFECO'],
    reviewed: R,
  },
  {
    id: 'mx-vicios-ocultos-eviccion',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Vicios ocultos y evicción: de qué responde el vendedor de una casa usada',
    terms: ['vicios ocultos', 'eviccion', 'defecto oculto', 'saneamiento', 'responsabilidad del vendedor', 'me escondieron', 'problema despues de comprar'],
    audience: 'BOTH',
    summary: 'El vendedor responde por defectos ocultos que hacen la casa impropia para su uso y por la evicción (que un tercero con mejor derecho te la quite), dentro de plazos cortos.',
    body: `Aunque compres una casa usada a un particular, el código civil impone al vendedor dos obligaciones de saneamiento:

- Vicios ocultos: defectos que existían al vender, no eran visibles para un comprador razonable y hacen al inmueble impropio para su uso o disminuyen tanto su utilidad que no lo hubieras comprado o habrías pagado menos (por ejemplo, filtraciones tapadas, daño estructural oculto, drenaje colapsado). Puedes pedir rebaja del precio o la rescisión, y daños si el vendedor conocía el defecto. Los plazos para reclamar son cortos y los fija cada código.

- Evicción: si un tercero con mejor derecho anterior a la venta te quita el inmueble por sentencia (un heredero no considerado, un comprador previo inscrito), el vendedor debe responder, más aún si actuó de mala fe.

Las partes pueden limitar estas responsabilidades en el contrato, pero un pacto así no protege a quien actuó de mala fe.

Qué hacer: como comprador, revisa con un arquitecto antes de firmar y pide al vendedor una declaración escrita sobre defectos que conoce. Si aparece un vicio, documenta con fotos y dictamen y reclama por escrito pronto. Como vendedor, informa lo que sabes: ocultarlo te expone. Un abogado evalúa el caso.`,
    watchOut: [
      'Pintura o recubrimientos nuevos justo sobre zonas de humedad.',
      'La escritura dice «se vende en el estado en que se encuentra» y te piden renunciar a todo reclamo.',
      'Descubres el defecto meses después y no reclamaste a tiempo.',
    ],
    sources: ['Código Civil Federal, arts. 2119 a 2162 (evicción y saneamiento; art. 2142 vicios ocultos)', 'Códigos civiles estatales (plazos propios)'],
    confidence: 'media',
    confirmWith: ['abogado', 'arquitecto', 'notario'],
    reviewed: R,
  },

  // ── Extranjeros ─────────────────────────────────────────────────────────────
  {
    id: 'mx-extranjero-riesgos',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Extranjero comprando en México: prestanombres, ejidos de playa y no residentes',
    terms: ['extranjero compra', 'prestanombres', 'no residente', 'permiso sre', 'clausula calvo', 'comprar en la playa', 'gringo', 'residente temporal'],
    audience: 'BUY',
    summary: 'Los extranjeros pueden comprar con permiso o fideicomiso, pero los atajos (prestanombres, terrenos ejidales de playa) son de los riesgos más caros. Los no residentes tienen reglas fiscales propias.',
    body: `Además del fideicomiso en zona restringida y del permiso de la Secretaría de Relaciones Exteriores fuera de ella, hay riesgos frecuentes para compradores extranjeros:

- Prestanombres: poner el inmueble a nombre de un mexicano «de confianza» para evitar el fideicomiso. Legalmente el dueño es esa persona: puede venderlo, hipotecarlo, morir y dejarlo a sus herederos o divorciarse. Además, puede considerarse un acto para evadir la ley.
- Ejidos de playa: muchos terrenos costeros son ejidales o comunales; un extranjero no puede adquirir derechos ejidales y, sin dominio pleno y escritura, la compra no vale.
- Zona federal: la franja junto a la playa no se compra; se usa con concesión.
- No residentes en México para efectos fiscales: el ISR por la venta se calcula con reglas distintas y no aplica la exención por casa habitación de la misma forma.
- Convenio de renuncia: al adquirir, el extranjero acepta considerarse nacional respecto de esos bienes y no invocar la protección de su gobierno.

Qué hacer: elige notario tú mismo, verifica que el inmueble tenga escritura y folio real, y tramita fideicomiso o permiso antes de pagar. Si no hablas bien español, pide traducción de lo que firmas. Consulta con un contador por la parte fiscal.`,
    watchOut: [
      'Varía según el estado: confírmalo con un notario de tu estado antes de firmar.',
      'Te proponen poner la propiedad a nombre de un mexicano para «ahorrarte» el fideicomiso.',
      'El terreno de playa tiene «certificado parcelario» o «cesión ejidal».',
      'Te venden derechos sobre la franja de playa como si fuera propiedad.',
    ],
    sources: ['Constitución, art. 27 (adquisición por extranjeros)', 'Ley de Inversión Extranjera (fideicomisos y permisos)', 'Ley Agraria', 'Ley del Impuesto sobre la Renta (residentes en el extranjero)'],
    confidence: 'media',
    confirmWith: ['notario', 'abogado', 'contador'],
    reviewed: R,
  },

  // ── Operaciones chicas, medianas y grandes ──────────────────────────────────
  {
    id: 'mx-terreno-local-bodega',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Comprar un terreno, local o bodega: lo que cambia frente a una casa',
    terms: ['terreno', 'lote', 'local comercial', 'bodega', 'nave industrial', 'oficina', 'uso comercial', 'giro'],
    audience: 'BUY',
    summary: 'En terrenos y locales importan más el uso de suelo, la factibilidad de servicios, las restricciones de construcción y el IVA en la parte construida comercial.',
    body: `Terrenos: revisa que sea propiedad privada con escritura (no ejidal), la superficie real con levantamiento, el alineamiento, el uso de suelo y lo que permite construir (niveles, coeficientes), la factibilidad de agua y drenaje y si está en zona de riesgo. En fraccionamientos, que el fraccionamiento esté autorizado y el lote tenga clave catastral propia.

Locales, oficinas y bodegas: el uso de suelo debe permitir tu giro; revisa licencias de funcionamiento del negocio anterior, cajones de estacionamiento exigidos, protección civil, accesos para carga y la capacidad eléctrica. Si está rentado, el contrato pasa al comprador. En condominios comerciales, el reglamento puede limitar giros u horarios.

Impuestos: la venta de construcciones no destinadas a casa habitación puede causar IVA sobre la parte de la construcción; el terreno no. Esto cambia el precio final y la forma de facturar, sobre todo si vende una empresa.

Qué hacer: pide el certificado de uso de suelo y la escritura antes de negociar. Si piensas construir o poner un negocio, consulta con un arquitecto qué permite el uso de suelo. Pide al notario y a un contador que revisen si aplica IVA y cómo se reparte el precio entre terreno y construcción.`,
    watchOut: [
      'Varía según el estado: confírmalo con un notario de tu estado antes de firmar.',
      'El uso de suelo no permite el giro que piensas poner.',
      'Lote en fraccionamiento sin autorización ni clave catastral propia.',
      'Nadie aclaró si el precio incluye IVA sobre la construcción.',
    ],
    sources: ['Ley del Impuesto al Valor Agregado (exención de casa habitación y suelo)', 'Leyes estatales de desarrollo urbano y fraccionamientos', 'Reglamentos municipales de uso de suelo y protección civil'],
    confidence: 'media',
    confirmWith: ['notario', 'contador', 'arquitecto'],
    reviewed: R,
  },
  {
    id: 'mx-operacion-millonaria',
    country: 'MX',
    kind: 'risk',
    botOnly: true,
    title: 'Operaciones grandes o varias propiedades: diligencia, estructura y origen de fondos',
    terms: ['operacion grande', 'varias propiedades', 'portafolio', 'inversion inmobiliaria', 'compra millonaria', 'due diligence', 'holding', 'edificio completo'],
    audience: 'BOTH',
    summary: 'A mayor valor, más revisión: diligencia legal y técnica completa, estructura (persona física, sociedad o fideicomiso), origen de fondos y efecto fiscal, con un equipo profesional.',
    body: `En operaciones de alto valor o con varios inmuebles, los riesgos de siempre se multiplican y aparecen otros:

Diligencia previa: revisión de títulos y antecedentes de cada inmueble, gravámenes, juicios, uso de suelo y licencias, situación de inquilinos y contratos, adeudos fiscales, estado estructural e instalaciones, y medio ambiente en terrenos industriales. Si compras acciones de una sociedad dueña de inmuebles, también hay que revisar las deudas, contingencias fiscales y laborales de la sociedad.

Estructura: comprar como persona física, como sociedad o mediante fideicomiso cambia impuestos, responsabilidad, sucesión y cómo vendes después. No hay una respuesta única.

Origen de fondos y antilavado: el notario debe identificar a las partes y al beneficiario real, documentar la forma de pago y presentar los avisos que marca la ley. Los fondos del extranjero deben poder rastrearse.

Impuestos: ISR, ISAI, IVA en construcciones no habitacionales y, en su caso, efectos de vender o comprar acciones.

Qué hacer: arma un equipo desde el inicio: notario con experiencia en operaciones similares, abogado, contador y, si hay construcciones, un ingeniero o arquitecto. Usa una carta de intención con plazo de diligencia y condiciones antes de comprometer dinero importante. En VARA puedes ordenar documentos y pendientes de cada inmueble.`,
    watchOut: [
      'Te apuran a firmar sin tiempo para revisar cada inmueble.',
      'Una parte del precio se pagaría desde cuentas de terceros o del extranjero sin documentación.',
      'Compras acciones de una sociedad sin revisar sus deudas y contingencias.',
    ],
    sources: ['Ley Federal para la Prevención e Identificación de Operaciones con Recursos de Procedencia Ilícita', 'Ley del Impuesto sobre la Renta y Ley del IVA', 'Ley General de Sociedades Mercantiles'],
    confidence: 'media',
    confirmWith: ['notario', 'abogado', 'contador'],
    reviewed: R,
  },
]
