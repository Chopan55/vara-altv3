/**
 * Guías públicas (/guias/…): respuestas largas a lo que la gente busca antes de comprar o vender.
 * Reglas: sin cifras sin fuente, primera oración que responde sola, fuentes oficiales al pie
 * (las mismas del registro de fuentes de VARA BRAIN, línea 2) y fecha de revisión visible.
 * Lo legal es orientación: el escribano o notario confirma cada caso.
 */
export type GuideSource = { label: string; url: string }
export type GuideSection = { h2: string; paragraphs: string[]; list?: string[] }
export type Guide = {
  slug: string
  country: 'AR' | 'MX' | 'AR-MX'
  /** Título de la pestaña y para compartir (sin « · VARA»). */
  title: string
  h1: string
  description: string
  /** Respuesta directa, arriba de todo. */
  answer: string
  sections: GuideSection[]
  sources: GuideSource[]
  /** Fecha de la última revisión del texto (AAAA-MM-DD). */
  reviewed: string
  cta: { href: string; label: string }
}

const SRC = {
  ccyc: { label: 'Código Civil y Comercial de la Nación, Ley 26.994 (InfoLEG)', url: 'https://servicios.infoleg.gob.ar/infolegInternet/anexos/235000-239999/235975/texact.htm' },
  registroNac: { label: 'Registro de la Propiedad Inmueble, Ley 17.801 (InfoLEG)', url: 'https://servicios.infoleg.gob.ar/infolegInternet/anexos/50000-54999/53050/texact.htm' },
  notarialCaba: { label: 'Ley Orgánica Notarial de CABA, Ley 404 (Digesto CABA)', url: 'https://digesto.buenosaires.gob.ar/documento/download/Ley%20Ciudad-404__cffadc05465e76b84bb636b6ec99888a15195859.pdf' },
  fiscalCaba: { label: 'Código Fiscal de CABA, modificación Ley 6926 (Boletín Oficial CABA)', url: 'https://boletinoficial.buenosaires.gob.ar/normativaba/norma/829856' },
  tarifariaCaba: { label: 'Ley Tarifaria de CABA, Ley 6928 (Boletín Oficial CABA)', url: 'https://boletinoficial.buenosaires.gob.ar/normativaba/norma/829858' },
  registroPba: { label: 'Registro de la Propiedad de la Provincia de Buenos Aires, Decreto-Ley 11.643/63', url: 'https://intranet.hcdiputados-ba.gov.ar/refleg/lw196311643.pdf' },
  notarialPba: { label: 'Ley Orgánica del Notariado de la Provincia de Buenos Aires, Decreto-Ley 9020/78', url: 'https://intranet.hcdiputados-ba.gov.ar/refleg/lw197809020.pdf' },
  corredores: { label: 'Martilleros y corredores, Ley 20.266', url: 'https://www.argentina.gob.ar/normativa/nacional/ley-20266-56724/actualizacion' },
  corredoresPba: { label: 'Martilleros y corredores públicos de la Provincia de Buenos Aires, Ley 10.973', url: 'https://normas.gba.gob.ar/ar-b/ley/1990/10973/5841' },
  ccf: { label: 'Código Civil Federal (Cámara de Diputados de México)', url: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/CCF.pdf' },
  isaiCdmx: { label: 'Impuesto sobre Adquisición de Inmuebles, Secretaría de Administración y Finanzas de la CDMX', url: 'https://transparencia.finanzas.cdmx.gob.mx/repositorio/public/upload/repositorio/Tesoreria/123/b/Criterio_9/123_XV_Impuesto_sobre_adquisicion_de_inmuebles_2024.pdf' },
  isr93: { label: 'Ley del ISR, artículo 93 (SAT)', url: 'https://wwwmat.sat.gob.mx/articulo/15199/articulo-93' },
  isr126: { label: 'Ley del ISR, artículo 126 (SAT)', url: 'https://wwwmat.sat.gob.mx/articulo/18353/articulo-126' },
} satisfies Record<string, GuideSource>

export const GUIDES: Guide[] = [
  {
    slug: 'costo-total-de-comprar-una-propiedad',
    country: 'AR',
    title: 'Costo total de comprar una propiedad: escritura e impuestos',
    h1: 'Cuánto cuesta comprar una propiedad además del precio',
    description: 'Qué gastos se suman al precio cuando comprás una casa o un departamento en Argentina: escritura, impuesto de sellos, certificados y registro. Cómo calcular el costo total.',
    answer: 'Comprar una propiedad en Argentina cuesta el precio más los gastos de escrituración: honorarios del escribano, impuesto de sellos (según la provincia), certificados e informes, e inscripción en el registro. El total depende de la provincia, del precio y de si es tu vivienda única, así que conviene calcularlo antes de ofertar.',
    sections: [
      {
        h2: 'Qué gastos se suman al precio',
        paragraphs: ['Al precio publicado se le suman los costos de la escritura y los impuestos de la operación. Los principales son:'],
        list: [
          'Honorarios del escribano: los fija cada colegio de escribanos y se pactan con el escribano que elijas.',
          'Impuesto de sellos: es provincial. Cada provincia (y CABA) define la alícuota, quién la paga y las exenciones, por ejemplo para vivienda única.',
          'Certificados e informes: dominio, inhibiciones, catastro y libre deuda de impuestos, servicios y expensas.',
          'Inscripción de la escritura en el Registro de la Propiedad Inmueble de la jurisdicción.',
          'Si hay crédito hipotecario, se suman la escritura de la hipoteca y los gastos del banco.',
        ],
      },
      {
        h2: 'Por qué el número cambia según dónde comprás',
        paragraphs: [
          'El impuesto de sellos y algunas tasas son locales: no es lo mismo comprar en CABA que en la Provincia de Buenos Aires o en Santa Fe. En CABA, por ejemplo, el Código Fiscal y la Ley Tarifaria de cada año fijan la alícuota y los casos exentos.',
          'También cambia si la propiedad va a ser tu vivienda única y permanente, porque varias jurisdicciones la eximen total o parcialmente de sellos hasta un valor tope.',
        ],
      },
      {
        h2: 'Cómo calcularlo con VARA',
        paragraphs: [
          'Pegá el link del aviso en VARA y vas a ver el costo total con cada gasto y su fuente, en dólares y en pesos. Es una estimación: el número final lo confirma tu escribano con los datos reales de la operación.',
        ],
      },
    ],
    sources: [SRC.ccyc, SRC.registroNac, SRC.fiscalCaba, SRC.tarifariaCaba, SRC.notarialCaba],
    reviewed: '2026-12-12',
    cta: { href: '/analizar', label: 'Calcular el costo total de un aviso' },
  },
  {
    slug: 'que-documentos-pedir-al-comprar-una-casa',
    country: 'AR',
    title: 'Qué documentos pedir al comprar una casa: checklist',
    h1: 'Qué documentos pedir al comprar una casa (checklist)',
    description: 'Checklist de documentos para comprar una casa o un departamento en Argentina: título, informes de dominio e inhibiciones, libre deuda, planos y reglamento. Qué revisa el escribano.',
    answer: 'Antes de comprar una casa en Argentina pedí el título de propiedad, los informes de dominio e inhibiciones, los libre deuda de impuestos, servicios y expensas, y los planos aprobados. El escribano pide los certificados oficiales antes de firmar, pero conviene ver lo básico antes de dar una seña.',
    sections: [
      {
        h2: 'Checklist de documentos',
        paragraphs: ['Esto es lo que conviene ver o pedir, en este orden:'],
        list: [
          'Título de propiedad (la escritura con la que el vendedor compró): confirma quién es el dueño y cómo la adquirió.',
          'Informe de dominio: muestra si la propiedad tiene hipotecas, embargos u otras restricciones.',
          'Informe de inhibiciones del vendedor: se pide por persona, no por inmueble; una inhibición le impide vender.',
          'Libre deuda de impuestos inmobiliarios y tasas municipales.',
          'Libre deuda de servicios (agua, luz, gas) y, en departamentos, de expensas, más el reglamento de copropiedad.',
          'Planos aprobados: que lo construido coincida con lo registrado. Si no coincide, puede traer problemas para escriturar o para un crédito.',
          'Si el vendedor heredó la propiedad o está casado, los documentos de la sucesión o el asentimiento del cónyuge.',
        ],
      },
      {
        h2: 'Qué hace el escribano y qué te toca a vos',
        paragraphs: [
          'El escribano pide los certificados registrales oficiales y estudia el título antes de la escritura: es su trabajo y no se reemplaza. Lo que te toca a vos es no dar plata a ciegas: antes de una seña o reserva, mirá el título y pedí que el boleto o la reserva digan qué pasa si aparece un problema.',
        ],
      },
      {
        h2: 'Cómo te ayuda VARA',
        paragraphs: [
          'VARA arma el checklist según tu operación, te explica cada documento en lenguaje claro y te prepara las preguntas para tu escribano. No reemplaza al escribano ni revisa documentos con validez legal.',
        ],
      },
    ],
    sources: [SRC.ccyc, SRC.registroNac, SRC.registroPba, SRC.notarialCaba, SRC.notarialPba],
    reviewed: '2026-12-12',
    cta: { href: '/analizar', label: 'Analizar un aviso y armar tu checklist' },
  },
  {
    slug: 'vender-sin-inmobiliaria',
    country: 'AR-MX',
    title: 'Cómo vender tu casa sin inmobiliaria y sin pagar comisión',
    h1: 'Cómo vender tu casa sin inmobiliaria y sin pagar comisión',
    description: 'Pasos para vender una propiedad por tu cuenta en Argentina o México: precio, documentos, aviso, visitas, negociación y escritura. Qué necesitás y qué hace el escribano o notario.',
    answer: 'Para vender tu casa sin inmobiliaria tenés que fijar un precio con datos, juntar los documentos, publicar el aviso, mostrar la propiedad, negociar y firmar la escritura con un escribano (o notario en México). Así no pagás comisión inmobiliaria, pero cada paso queda a tu cargo.',
    sections: [
      {
        h2: 'Los pasos',
        paragraphs: ['Vender por tu cuenta es posible y legal. El orden que conviene seguir:'],
        list: [
          'Precio: compará con avisos parecidos de tu zona (misma superficie, ambientes y estado), no con el precio que te gustaría.',
          'Documentos: tené a mano el título, los libre deuda y los planos. Lo que falte puede demorar la escritura.',
          'Aviso: buenas fotos, datos completos y una descripción honesta. Lo publicás vos en los portales que elijas.',
          'Visitas: coordiná horarios, mostrá la propiedad y anotá las preguntas que se repiten.',
          'Negociación y reserva: dejá por escrito el precio, la forma de pago y los plazos. La seña o reserva se acuerda entre las partes y con el escribano o notario.',
          'Escritura: la firma ante escribano o notario, que también se ocupa de los impuestos de la operación.',
        ],
      },
      {
        h2: 'Qué pagás y qué no',
        paragraphs: [
          'Sin inmobiliaria no pagás comisión de corretaje. Sí quedan los costos propios de vender, que dependen de la jurisdicción (por ejemplo, la parte de sellos que le toque al vendedor en Argentina o el ISR que calcula el notario en México).',
        ],
      },
      {
        h2: 'Cómo te ayuda VARA',
        paragraphs: [
          'VARA te ayuda a definir el precio frente a avisos parecidos, preparar la descripción, ordenar documentos y llegar mejor a la negociación. No publica en los portales por vos, no toca la plata de la operación y no cobra comisión inmobiliaria.',
        ],
      },
    ],
    sources: [SRC.ccyc, SRC.corredores, SRC.ccf, SRC.isr126],
    reviewed: '2026-12-12',
    cta: { href: '/login', label: 'Empezar a preparar tu venta' },
  },
  {
    slug: 'comprar-departamento-sin-inmobiliaria-cdmx',
    country: 'MX',
    title: 'Comprar departamento sin inmobiliaria en CDMX: pasos y costos',
    h1: 'Cómo comprar un departamento sin inmobiliaria en la CDMX',
    description: 'Pasos para comprar un departamento sin inmobiliaria en la Ciudad de México: precio frente a avisos parecidos, documentos, ISAI, gastos notariales y escritura ante notario.',
    answer: 'Sí, puedes comprar un departamento sin inmobiliaria en la Ciudad de México: tratas directo con el vendedor, revisas precio y documentos, y la compraventa se formaliza en escritura ante notario. Además del precio, pagas el ISAI y los gastos notariales y de registro.',
    sections: [
      {
        h2: 'Los pasos',
        paragraphs: ['Comprar directo con el dueño es legal. Lo que conviene hacer:'],
        list: [
          'Compara el precio con avisos parecidos de la misma colonia (metros construidos, recámaras, mantenimiento).',
          'Pide la escritura del vendedor, el último pago de predial y agua, y en departamentos la constancia de no adeudo de mantenimiento.',
          'Si firmas una promesa de compraventa o das un anticipo, que quede por escrito y revisado por el notario.',
          'Elige notario: él revisa el título, solicita los certificados y calcula los impuestos.',
          'Firma la escritura ante notario y espera la inscripción en el Registro Público de la Propiedad.',
        ],
      },
      {
        h2: 'Qué pagas además del precio',
        paragraphs: [
          'En la CDMX el comprador paga el Impuesto sobre Adquisición de Inmuebles (ISAI), que fija el Código Fiscal local, más los honorarios del notario y los derechos de registro. El vendedor, por su parte, puede deber ISR por la venta; lo calcula y retiene el notario.',
        ],
      },
      {
        h2: 'Cómo te ayuda VARA',
        paragraphs: [
          'VARA analiza el aviso, te muestra el costo total con el ISAI y los gastos notariales estimados y su fuente, y te prepara la consulta para tu notario. Es una estimación: el notario confirma el monto final.',
        ],
      },
    ],
    sources: [SRC.ccf, SRC.isaiCdmx, SRC.isr126],
    reviewed: '2026-12-12',
    cta: { href: '/casos/cdmx', label: 'Ver un caso real en Benito Juárez' },
  },
  {
    slug: 'gastos-notariales-mexico',
    country: 'MX',
    title: 'Gastos notariales e ISAI al comprar una casa en México',
    h1: 'Gastos notariales e ISAI al comprar una casa en México',
    description: 'Qué incluyen los gastos notariales al comprar en México: ISAI, honorarios del notario, avalúo, certificados y registro. Quién paga cada uno y por qué cambian según el estado.',
    answer: 'Los gastos notariales al comprar en México incluyen el impuesto sobre adquisición de inmuebles (ISAI o equivalente estatal, que paga el comprador), los honorarios del notario, el avalúo, los certificados y la inscripción en el Registro Público. El monto cambia según el estado y el municipio.',
    sections: [
      {
        h2: 'Qué incluyen',
        paragraphs: ['Cuando el notario te da el presupuesto de la escritura, suele sumar:'],
        list: [
          'Impuesto sobre adquisición de inmuebles: lo cobra cada entidad o municipio (ISAI en la CDMX y Nuevo León, ISABI en Quintana Roo, transmisiones patrimoniales en Jalisco).',
          'Honorarios del notario por la escritura.',
          'Avalúo de la propiedad, que sirve de base para el impuesto.',
          'Certificados de libertad de gravámenes y de no adeudo (predial y agua).',
          'Derechos de inscripción en el Registro Público de la Propiedad.',
        ],
      },
      {
        h2: 'Quién paga qué',
        paragraphs: [
          'En general el comprador paga el impuesto de adquisición, los derechos de registro y los honorarios del notario. El vendedor puede deber ISR por la ganancia de la venta; si es su casa habitación, puede aplicar una exención con límites. El notario calcula y retiene ese ISR.',
        ],
      },
      {
        h2: 'Cómo te ayuda VARA',
        paragraphs: [
          'VARA estima estos gastos según el estado, con su fuente, para que sepas cuánto dinero necesitas para cerrar. El notario confirma el monto final.',
        ],
      },
    ],
    sources: [SRC.ccf, SRC.isaiCdmx, SRC.isr93, SRC.isr126],
    reviewed: '2026-12-12',
    cta: { href: '/analizar', label: 'Calcular los gastos de un aviso' },
  },
  {
    slug: 'que-mirar-en-una-visita',
    country: 'AR-MX',
    title: 'Qué mirar en la visita a una propiedad: checklist',
    h1: 'Qué mirar cuando visitás una propiedad (checklist)',
    description: 'Checklist para la visita a una casa o un departamento: humedad, instalaciones, luz, ruido, expensas o mantenimiento, documentación y preguntas para el vendedor.',
    answer: 'En la visita a una propiedad mirá humedad y filtraciones, el estado de las instalaciones (agua, luz y gas), la luz natural y el ruido, y preguntá por expensas o mantenimiento, deudas y documentos. Anotá todo en el momento: después las visitas se mezclan.',
    sections: [
      {
        h2: 'Checklist de la visita',
        paragraphs: ['Llevá esta lista y marcá cada punto:'],
        list: [
          'Humedad: manchas en techos y paredes, olor a encierro, pintura reciente solo en una parte.',
          'Instalaciones: presión de agua, tablero eléctrico, artefactos de gas y antigüedad de las cañerías.',
          'Aberturas: que cierren bien y no entre aire ni agua.',
          'Luz y ruido: visitá de día y, si podés, en otro horario; fijate la orientación.',
          'Edificio o barrio: estado de las áreas comunes, seguridad, transporte.',
          'Preguntas para el vendedor: por qué vende, cuánto pagan de expensas o mantenimiento, si hay deudas, obras pendientes o problemas con vecinos, y si los planos coinciden con lo construido.',
        ],
      },
      {
        h2: 'Después de la visita',
        paragraphs: [
          'Compará lo que viste con el aviso y con avisos parecidos. Si algo te genera dudas (humedad, ampliaciones sin planos), consultalo con un profesional antes de ofertar.',
        ],
      },
      {
        h2: 'Cómo te ayuda VARA',
        paragraphs: [
          'En VARA tenés el checklist de visita en el celular y podés valorar cada casa para compararlas. Si querés, VARA Visit suma a una persona verificada que te acompaña (servicio pago, en piloto por zonas).',
        ],
      },
    ],
    sources: [SRC.ccyc, SRC.ccf],
    reviewed: '2026-12-12',
    cta: { href: '/vara-visit', label: 'Conocer VARA Visit' },
  },
  {
    slug: 'inmobiliaria-o-vender-por-tu-cuenta',
    country: 'AR-MX',
    title: 'Inmobiliaria o dueño directo: qué conviene para vender',
    h1: 'Inmobiliaria o vender por tu cuenta (dueño directo): qué hace cada uno',
    description: 'Qué hace una inmobiliaria o un corredor, cuánto se paga de comisión, qué implica vender como dueño directo y cómo combinar las dos cosas. En Argentina y México.',
    answer: 'Una inmobiliaria (o corredor inmobiliario, o asesor de bienes raíces en México) tasa, publica, muestra y negocia tu propiedad a cambio de una comisión. Vender como dueño directo te ahorra esa comisión, pero esos pasos quedan a tu cargo. VARA no es una inmobiliaria: te ayuda a hacerlos por tu cuenta o a entender lo que te propone una.',
    sections: [
      {
        h2: 'Qué hace una inmobiliaria',
        paragraphs: ['En Argentina el corretaje lo ejercen martilleros y corredores matriculados (Ley 20.266 y, en la Provincia de Buenos Aires, Ley 10.973). En general se ocupan de:'],
        list: [
          'Tasar la propiedad y sugerir un precio de publicación.',
          'Publicar el aviso en portales y en su cartera.',
          'Coordinar y mostrar las visitas.',
          'Negociar con los interesados y redactar la reserva o el boleto.',
          'Acompañar hasta la escritura, que siempre firma un escribano o notario.',
        ],
      },
      {
        h2: 'Cuánto cobra una inmobiliaria',
        paragraphs: [
          'La comisión inmobiliaria es un porcentaje del precio que se pacta antes de firmar la autorización de venta. Según la provincia o el estado, la ley o el colegio profesional fijan topes y quién la paga (comprador, vendedor o ambos). Pedila por escrito antes de firmar y preguntá si incluye exclusividad y por cuánto tiempo.',
        ],
      },
      {
        h2: 'Vender como dueño directo',
        paragraphs: [
          'Vender por tu cuenta («dueño vende», «trato directo con el dueño», «sin intermediarios») es legal. Te ahorrás la comisión, pero tenés que fijar el precio con datos, conseguir los documentos, publicar, mostrar y negociar. La escritura la hace igual un escribano o notario.',
        ],
      },
      {
        h2: 'Cómo encaja VARA',
        paragraphs: [
          'VARA te da las herramientas para vender o comprar sin inmobiliaria: precio frente a avisos parecidos, costo total, documentos, checklist y preparación de la negociación. Si ya trabajás con una inmobiliaria, también te sirve para entender sus números. VARA no intermedia, no cobra comisión inmobiliaria y no toca la plata de la operación.',
        ],
      },
    ],
    sources: [SRC.corredores, SRC.corredoresPba, SRC.ccyc, SRC.ccf],
    reviewed: '2026-12-12',
    cta: { href: '/analizar', label: 'Analizar un aviso gratis' },
  },
  {
    slug: 'cuanto-vale-mi-casa',
    country: 'AR-MX',
    title: 'Cuánto vale mi casa: cómo estimar el precio de venta',
    h1: 'Cuánto vale mi casa o mi departamento: cómo estimar el precio',
    description: 'Cómo estimar el precio de venta de tu casa o departamento comparando con avisos parecidos de la zona, y cuándo conviene una tasación formal. En Argentina y México.',
    answer: 'Para estimar cuánto vale tu casa, compará con avisos de propiedades parecidas en tu zona (misma superficie, ambientes, antigüedad y estado) y mirá el precio por metro cuadrado. Es una estimación; una tasación formal la hace un martillero, corredor o tasador, y un avalúo en México lo hace un perito valuador.',
    sections: [
      {
        h2: 'Cómo comparar bien',
        paragraphs: ['Una comparación sirve si los avisos se parecen de verdad:'],
        list: [
          'Misma zona o barrio, idealmente a pocas cuadras.',
          'Superficie parecida (cubierta y total) y misma cantidad de ambientes o recámaras.',
          'Antigüedad, estado y amenities comparables.',
          'Expensas o mantenimiento parecidos: pesan en la decisión de quien compra.',
          'Precio por metro cuadrado: dividí el precio por la superficie para comparar propiedades de distinto tamaño.',
        ],
      },
      {
        h2: 'Precio publicado no es precio de venta',
        paragraphs: [
          'Los avisos muestran el precio que pide cada dueño, no el de cierre. Si tu propiedad queda muy por encima de las parecidas, probablemente tarde más en venderse.',
        ],
      },
      {
        h2: 'Cuándo pedir una tasación formal',
        paragraphs: [
          'Para un crédito hipotecario, una sucesión o un divorcio suele hacer falta una tasación o un avalúo formal. VARA no hace tasaciones formales: te muestra cómo se ubica un precio frente a avisos parecidos para que llegues con datos.',
        ],
      },
    ],
    sources: [SRC.corredores, SRC.corredoresPba, SRC.isr93],
    reviewed: '2026-12-12',
    cta: { href: '/casos/palermo', label: 'Ver cómo VARA compara un aviso real' },
  },
]

export const guideBySlug = (slug: string) => GUIDES.find(g => g.slug === slug) ?? null
export const guidePath = (slug: string) => `/guias/${slug}`
