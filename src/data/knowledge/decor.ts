import type { KnowledgeEntry } from '../knowledgeTypes'

/**
 * Decoración, mejoras y puesta en escena (solo asistente).
 * Dos momentos: (A) compré y quiero dejarla bien; (B) quiero vender mejor y más rápido.
 *
 * Lo que se dice de la herramienta de diseño con IA sale del código (verificado 2026-12-02):
 *  - Ficha de propiedad, bloque «Visualizá el potencial» (src/app/propiedades/[id]/page.tsx), al que también lleva
 *    Mi Operación → tab Diseño → «Abrir diseño». Modos: Automático, Pintar fachada, Renovar interior, Cocina, Baño,
 *    Jardín, Vaciar ambiente; «Indicaciones» opcionales; botón «Generar transformación»; tarda 20 a 60 segundos.
 *  - Vendedores: menú «Fotos y video» → «Fotos: recomendaciones y potencial» (src/app/fotos-venta/page.tsx). Usa las
 *    fotos cargadas en Mi propiedad; recomendaciones medibles (cantidad, ambientes etiquetados, luz, tamaño, fotos
 *    verticales); modos Lo que más suma, Ambiente vacío, Interior renovado, Cocina, Baño, Jardín, Fachada; cada pedido
 *    parte de la foto original (no se acumulan).
 *  - Devuelve: la foto editada con la etiqueta «Imagen generada · visualización, no es el estado real», tipo de ambiente,
 *    estado actual y hasta seis recomendaciones con rango de costo y semanas estimados por IA (no son presupuesto).
 *    Si no puede editar la foto, muestra una referencia de estilo que no es la propiedad.
 *  - Límites: en prueba, solo cuentas habilitadas, tope diario de imágenes. Los costos los estima la IA pensando en el
 *    mercado argentino (src/app/api/transform/route.ts): en México no sirven como referencia de precio.
 */
const d = (e: Omit<KnowledgeEntry, 'kind' | 'botOnly'>): KnowledgeEntry => ({ ...e, kind: 'decor', botOnly: true })

const AR: KnowledgeEntry[] = [
  d({
    id: 'decor-orden-de-mejoras',
    title: 'Compré y quiero arreglarla: en qué orden hago las cosas',
    terms: ['por donde empiezo', 'que arreglo primero', 'orden de obra', 'refaccionar', 'reformar la casa', 'arreglar la casa', 'compre una casa', 'compre un depto', 'prioridades'],
    audience: 'BUY',
    summary: 'Primero lo que te protege (seguridad, humedad, estructura, instalaciones), después las terminaciones y al final la decoración. Al revés, se rompe lo nuevo.',
    body: `El error más común es empezar por lo lindo: pintar, cambiar muebles o poner piso nuevo, y a los meses abrir la pared por una cañería o una mancha de humedad. El orden que conviene es de adentro hacia afuera.

Primero, seguridad y lo que no se ve: instalación eléctrica (tablero, disyuntor, térmicas, cables viejos), gas (artefactos, ventilaciones, pérdidas), agua y desagües, techos y humedad, y cualquier fisura que te preocupe. Todo esto lo revisa y lo hace un profesional matriculado: electricista, gasista, y si hay fisuras o cambios de estructura, arquitecto o ingeniero.

Segundo, lo que ensucia y rompe: cambios de cañerías, revoques, aberturas, impermeabilización, contrapisos. Tercero, terminaciones: pisos, revestimientos, cielorrasos, pintura. Cuarto, equipamiento: cocina, placares, luces. Último, decoración: cortinas, muebles, cuadros, plantas.

Si estás en un departamento, antes de tocar instalaciones comunes, fachada o balcones, mirá el reglamento y avisá a la administración del consorcio.

Qué hacer hoy: recorré la casa con una lista de cuatro columnas (urgente por seguridad, antes de mudarme, este año, cuando pueda) y anotá todo. Con eso armás el plan. Y antes de gastar en terminaciones, probá ideas en VARA: en la ficha de la propiedad, «Visualizá el potencial», subís la foto del ambiente y ves cómo quedaría con otro color o piso.`,
    watchOut: [
      'Pintar arriba de una mancha de humedad sin encontrar la causa: vuelve a salir y perdés la pintura.',
      'Poner piso nuevo antes de cambiar cañerías que pasan por el contrapiso.',
      'Tocar gas o electricidad sin matriculado: es peligroso y puede traer problemas con el seguro del hogar.',
      'En departamento, cerrar un balcón o cambiar aberturas sin revisar el reglamento del consorcio.',
    ],
  }),
  d({
    id: 'decor-relevar-antes-de-mudarte',
    title: 'Relevar la casa antes de mudarte: qué mirar con la casa vacía',
    terms: ['relevar la casa', 'antes de mudarme', 'casa vacia', 'revisar la casa', 'inspeccion', 'que revisar', 'recorrer la casa', 'lista de arreglos'],
    audience: 'BUY',
    summary: 'Con la casa vacía se ve lo que los muebles tapaban. Es el mejor momento para anotar, medir y fotografiar todo antes de decidir qué arreglar.',
    body: `Cuando recibís la llave y la casa está vacía tenés una oportunidad que no vuelve: ver paredes, pisos y rincones sin muebles. Usala antes de meter una sola caja.

Qué mirar: manchas de humedad en zócalos, esquinas y detrás de donde estaban los muebles; olor a encierro; pisos flojos o que suenan huecos; aberturas que no cierran o dejan pasar aire; canillas y desagües (abrí todo y dejá correr el agua); enchufes y llaves (probá cada uno); el tablero eléctrico; el calefón o termotanque; techo y terraza si hay; rejillas de ventilación del gas que no estén tapadas.

Medí cada ambiente y cada pared donde quieras poner algo grande (placard, sillón, cama). Sacá fotos de cada ambiente con luz de día, desde una esquina y en horizontal: te sirven para planificar y para probar ideas en la herramienta de diseño de VARA.

Lo que veas raro en electricidad, gas, estructura o humedad persistente no lo resuelvas a ojo: anotalo y pedile a un profesional matriculado que lo revise antes de cerrar paredes o pintar. Este relevamiento no reemplaza la mirada de un arquitecto o técnico; te ayuda a llegar con preguntas concretas.

Qué hacer hoy: hacé el recorrido con la lista, sacá las fotos y cargá la del ambiente que más te preocupa en «Visualizá el potencial» para ver opciones antes de pedir presupuestos.`,
    watchOut: [
      'Manchas o pintura fresca solo en una pared: puede estar tapando humedad.',
      'Disyuntor que salta o tablero sin disyuntor: llamá a un electricista antes de enchufar todo.',
      'Rejillas de ventilación tapadas en ambientes con artefactos a gas.',
      'Agua que tarda en irse por la pileta o la ducha: puede ser un desagüe con problemas.',
    ],
  }),
  d({
    id: 'decor-presupuesto-por-rubros',
    title: 'Cómo armar el presupuesto de la reforma sin gastar de más',
    terms: ['presupuesto reforma', 'cuanto gasto', 'gastar de mas', 'priorizar gastos', 'presupuesto obra', 'plata para arreglos', 'rubros', 'ahorrar en la reforma'],
    audience: 'BUY',
    summary: 'Separá por rubros, pedí más de un presupuesto por rubro, dejá un margen para imprevistos y empezá por lo que protege la casa. Lo estético puede esperar.',
    body: `Un presupuesto ordenado evita lo más caro de una reforma: quedarte sin plata a mitad de obra. La forma práctica es separar por rubros: instalaciones (electricidad, gas, agua), albañilería y humedad, aberturas, pisos y revestimientos, pintura, cocina, baño, carpintería y placares, iluminación, y decoración.

Para cada rubro pedí por lo menos dos o tres presupuestos por escrito, con el mismo detalle: qué incluye, qué materiales, quién compra qué, plazo y forma de pago. Compará lo mismo contra lo mismo; un presupuesto barato que no incluye materiales o retiro de escombros no es más barato.

Reservá una parte del total para imprevistos: en casi toda obra aparece algo al abrir una pared. Y priorizá así: primero lo que protege la casa y a la gente, después lo que te deja vivir cómodo, al final lo estético. Lo estético se puede hacer de a poco y mejora con el tiempo, cuando ya conocés la luz y el uso de cada ambiente.

La herramienta de diseño de VARA te da, junto con la imagen, recomendaciones con un rango de costo y semanas estimados por IA. Sirven para ordenar ideas y comparar opciones, no son un presupuesto: los números reales los dan quienes van a hacer el trabajo.

Qué hacer hoy: armá una planilla con los rubros, marcá cuáles son urgentes y pedí presupuestos solo de esos primero.`,
    watchOut: [
      'Presupuestos de palabra o sin detalle de materiales: después aparecen los adicionales.',
      'Pagar todo por adelantado: conviene pagar por avance de obra.',
      'Tomar el costo que estima la IA como precio cerrado.',
      'Arrancar varios rubros a la vez sin plata para terminarlos.',
    ],
  }),
  d({
    id: 'decor-hacerlo-uno-mismo-o-profesional',
    title: 'Qué puedo hacer yo mismo y qué necesita un profesional',
    terms: ['hacerlo yo', 'lo hago yo', 'necesito un profesional', 'contratar', 'gasista', 'electricista', 'albanil', 'arreglos caseros', 'bricolaje'],
    audience: 'BOTH',
    summary: 'Pintar, armar muebles, cambiar cortinas o burletes lo hace cualquiera con paciencia. Gas, electricidad, estructura y agua bajo presión: siempre un profesional.',
    body: `Hay trabajos que se aprenden en una tarde y otros donde un error puede lastimar a alguien o arruinar la casa.

Lo podés hacer vos con paciencia: pintar paredes y aberturas de madera, cambiar cortinas y barrales, colgar cuadros y estantes livianos, cambiar burletes, sellar con silicona alrededor de bachas y bañeras, cambiar tapas de enchufes con la luz cortada, armar muebles, limpiar y ordenar, poner plantas.

Mejor con alguien con oficio: colocar pisos y revestimientos, cambiar una canilla completa o un depósito de inodoro, colocar placares a medida, cielorrasos, revoques.

Siempre profesional matriculado: todo lo que sea gas (artefactos, cañerías, ventilaciones), instalación eléctrica (tablero, cableado nuevo, sumar circuitos), cualquier pared que quieras tirar o abrir, losas, vigas, columnas, ampliaciones, y cambios en la fachada o partes comunes de un edificio. Para tirar una pared, primero un arquitecto o ingeniero tiene que decir si es portante; en muchos municipios además hay que presentar planos.

Qué hacer hoy: separá tu lista en estas tres columnas. Lo de la primera lo podés arrancar este fin de semana; para lo de la tercera, buscá un matriculado antes de comprar materiales.`,
    watchOut: [
      'Tirar una pared sin que un profesional confirme que no es portante.',
      'Mover o agregar un artefacto a gas sin gasista matriculado.',
      'Trabajar en electricidad sin cortar la luz desde el tablero.',
      'Obras que necesitan permiso municipal hechas sin planos: complican vender después.',
    ],
  }),
  d({
    id: 'decor-pintura-y-color',
    title: 'Pintura y color: qué colores agrandan y cómo elegir sin equivocarte',
    terms: ['pintura', 'pintar', 'que color', 'colores', 'color paredes', 'agrandar ambiente', 'cielorraso', 'zocalos', 'prueba de color'],
    audience: 'BOTH',
    summary: 'Los tonos claros y cálidos agrandan y reflejan luz. Elegí con muestras grandes en la pared, mirándolas con luz natural a distintas horas, no en la carta.',
    body: `La pintura es la mejora que más cambia un ambiente con menos obra. Pero un color elegido en la carta puede verse muy distinto en tu pared.

Para agrandar: tonos claros (blancos rotos, arenas, grises cálidos) reflejan la luz y hacen que el ambiente parezca más amplio. El mismo color en paredes y cielorraso, o el cielorraso un tono más claro, hace que el techo se vea más alto. Los oscuros funcionan en una sola pared de acento o en ambientes muy luminosos.

Para elegir bien: pintá muestras grandes (como una hoja doble) en dos o tres paredes distintas y miralas a la mañana, al mediodía y a la noche con tu luz artificial. Un ambiente que mira al sur recibe luz más fría y conviene compensar con tonos cálidos; uno muy soleado tolera tonos más frescos.

Detalles que hacen la diferencia: zócalos y marcos en un tono coordinado (blanco o el mismo de la pared), cielorrasos siempre en blanco mate salvo que busques otro efecto, y pinturas lavables en cocina, pasillos y cuartos de chicos. Si hay manchas de humedad, primero se resuelve la causa; pintar encima no la arregla.

Probalo antes con la IA de VARA: subí la foto del ambiente en «Visualizá el potencial», elegí «Renovar interior» y en «Indicaciones» escribí el color, por ejemplo «paredes blanco roto y zócalos blancos». Probá dos o tres alternativas y compará.`,
    watchOut: [
      'Elegir el color con la muestra chiquita de la carta y bajo luz del local.',
      'Pintar sobre humedad o salitre sin tratar la causa.',
      'Usar brillante en paredes con imperfecciones: las marca más.',
      'La imagen de la IA es orientativa: el tono real depende de la luz y la pintura.',
    ],
  }),
  d({
    id: 'decor-iluminacion',
    title: 'Iluminación: cómo lograr un ambiente cálido y que se vea más grande',
    terms: ['iluminacion', 'luces', 'lamparas', 'luz calida', 'luz fria', 'ambiente oscuro', 'espejos', 'luz natural', 'que luz pongo'],
    audience: 'BOTH',
    summary: 'Combiná capas de luz (general, de tarea y de ambiente), usá luz cálida donde descansás y neutra donde trabajás, y aprovechá la luz natural con espejos y cortinas livianas.',
    body: `Un ambiente con una sola luz en el centro del techo se ve chato y más chico. La clave es trabajar en capas.

Luz general: la que ilumina todo el ambiente (plafón, aplique de techo). Luz de tarea: donde hacés algo puntual, como la mesada de la cocina, el escritorio, la lectura junto al sillón o el espejo del baño. Luz de ambiente: lámparas de pie o de mesa, tiras de luz detrás de un mueble; dan calidez y profundidad.

Temperatura de color: la luz cálida (amarillenta) va bien en dormitorios y living; la neutra en cocina, baño y lugares de trabajo; la muy fría hace que el ambiente se vea de oficina. Tratá de no mezclar temperaturas distintas en el mismo ambiente.

Luz natural: es lo más valioso. Cortinas livianas o que se recojan del todo, vidrios limpios, nada que tape las ventanas. Un espejo grande frente o al costado de una ventana multiplica la luz y agranda visualmente.

Si para sumar luces hace falta pasar cables nuevos o agregar circuitos, eso lo hace un electricista matriculado.

Qué hacer hoy: a la noche, prendé cada luz y anotá qué rincones quedan oscuros. Después probá en la IA de VARA, con «Renovar interior», una indicación como «sumar lámparas de pie y luz cálida»; te ayuda a imaginar el cambio antes de comprar.`,
    watchOut: [
      'Mezclar luz fría y cálida en el mismo ambiente.',
      'Cortinas pesadas y oscuras en ambientes con poca luz natural.',
      'Agregar enchufes y lámparas con zapatillas encadenadas en vez de pedir circuitos nuevos.',
    ],
  }),
  d({
    id: 'decor-pisos',
    title: 'Pisos: cambiar, recuperar o cubrir',
    terms: ['pisos', 'piso nuevo', 'parquet', 'pulir piso', 'flotante', 'ceramico', 'porcelanato', 'cambiar el piso', 'piso flojo'],
    audience: 'BUY',
    summary: 'Antes de cambiar, mirá si se puede recuperar (pulir, plastificar, reparar piezas). Si cambiás, que sea después de las instalaciones y con el contrapiso sano.',
    body: `El piso es una de las mejoras más visibles y también de las más caras de deshacer. Antes de decidir, mirá qué tenés.

Muchos pisos de madera viejos se recuperan pulidos y plastificados y quedan mejor que uno nuevo. Las baldosas o cerámicos con piezas rotas a veces se reparan cambiando solo esas piezas, si conseguís iguales. Si suena hueco o hay piezas flojas, puede haber un problema de humedad o de contrapiso: eso se revisa antes de poner nada encima.

Si cambiás: hacelo después de pasar cañerías y cables nuevos. Un piso continuo en todos los ambientes sociales agranda visualmente; muchos cambios de material cortan el espacio. En cocina y baño, que sea resistente al agua y antideslizante. En dormitorios, algo más cálido al pie.

Cubrir sobre lo existente (por ejemplo, un piso flotante arriba) puede ser más rápido, pero suma altura: fijate que las puertas sigan abriendo y que no queden escalones con los otros ambientes.

Para ver el efecto antes de decidir, subí la foto en «Visualizá el potencial», elegí «Renovar interior» y escribí, por ejemplo, «piso de madera clara en todo el ambiente». Compará con la foto original.

Qué hacer hoy: caminá cada ambiente buscando piezas flojas o que suenan huecas y marcá dónde están. Si aparecen, pedí a un profesional que revise el contrapiso antes de pedir presupuestos de piso.`,
    watchOut: [
      'Piso que suena hueco o se levanta: puede haber humedad debajo.',
      'Poner flotante en lugares que se mojan seguido.',
      'Sumar altura de piso sin calcular puertas y desniveles.',
    ],
  }),
  d({
    id: 'decor-cocina',
    title: 'Renovar la cocina: qué cambiar y qué conservar',
    terms: ['cocina', 'renovar cocina', 'mesada', 'alacenas', 'muebles de cocina', 'frentes', 'griferia cocina', 'bajo mesada', 'azulejos cocina'],
    audience: 'BOTH',
    summary: 'Si la estructura de muebles está sana, cambiar frentes, tiradores, mesada o grifería renueva mucho sin obra grande. Mover el gas o el agua es otra cosa: profesional.',
    body: `La cocina es de los ambientes que más miran quienes compran y de los que más disfrutás cuando vivís. Pero renovarla entera es una obra grande; muchas veces no hace falta.

Qué se puede renovar sin tocar instalaciones: frentes de alacenas y bajo mesada (cambiarlos o pintarlos con producto adecuado), tiradores, la mesada si los muebles de abajo están firmes, la grifería, la iluminación sobre la mesada, el revestimiento entre mesada y alacenas (a veces se puede cubrir sin picar).

Qué conviene conservar si está sano: la estructura de los muebles, la ubicación de la pileta, el anafe y el horno. Mover cualquiera de estas cosas implica mover agua, desagüe o gas, y eso ya es obra con profesional: el gas siempre lo hace un gasista matriculado.

Antes de cambiar nada, revisá debajo de la pileta (humedad, pérdidas), el estado de la campana o ventilación y que los artefactos a gas tengan su ventilación libre.

Con la IA de VARA podés ver varias alternativas sobre tu propia foto: en «Visualizá el potencial», elegí «Cocina» y probá indicaciones como «frentes blancos mate y mesada clara» o «frentes madera y tiradores negros». Junto con la imagen vas a ver recomendaciones con un costo estimado orientativo.

Qué hacer hoy: sacá una foto de la cocina de frente, con luz de día, y generá dos versiones distintas para decidir el estilo antes de pedir presupuestos.`,
    watchOut: [
      'Mover la cocina o el anafe de lugar sin gasista matriculado.',
      'Mueble bajo pileta hinchado o con olor: hay pérdida o humedad que arreglar antes.',
      'Cambiar la mesada sobre muebles flojos que no la soportan.',
    ],
  }),
  d({
    id: 'decor-bano',
    title: 'Renovar el baño sin obra grande',
    terms: ['bano', 'renovar bano', 'vanitory', 'griferia', 'sanitarios', 'azulejos bano', 'ducha', 'inodoro', 'mampara'],
    audience: 'BOTH',
    summary: 'Grifería, vanitory, espejo, luz, mampara y sellados renuevan el baño sin romper. Si hay pérdidas, humedad o hay que mover cañerías, primero el profesional.',
    body: `El baño se nota viejo enseguida, pero mucho se renueva sin picar paredes.

Sin obra: cambiar grifería, el vanitory y el espejo (mejor con luz al frente, no solo de arriba), sumar una mampara en lugar de la cortina, rehacer las juntas y los sellados con silicona, cambiar el asiento del inodoro, accesorios y toallas en un mismo tono. Una buena limpieza de juntas cambia más de lo que parece.

Con oficio: cambiar el inodoro o el depósito, cambiar revestimientos o cubrirlos, cambiar la bañera por una ducha a nivel.

Con profesional: todo lo que implique mover cañerías, desagües o ventilación, o si aparecen manchas de humedad en la pared de al lado o en el techo de abajo. En departamentos, una pérdida en el baño suele llegar al vecino: es lo primero a revisar.

Fijate que el baño tenga ventilación: una ventana que abra o un extractor que funcione. Sin eso aparecen hongos y la pintura no dura.

Probá antes con la IA de VARA: en «Visualizá el potencial», elegí «Baño» e indicá, por ejemplo, «revestimiento claro, vanitory de madera y mampara de vidrio». Es una visualización para decidir el estilo, no un proyecto.

Qué hacer hoy: abrí todas las canillas y la ducha un rato y mirá si gotea algo abajo o en la pared; si hay pérdida, eso va primero.`,
    watchOut: [
      'Hongos en el techo del baño: falta ventilación, no solo pintura.',
      'Juntas negras o silicona despegada alrededor de la bañera: entra agua a la pared.',
      'Mancha en el techo del vecino de abajo: pérdida que hay que reparar antes de renovar.',
    ],
  }),
  d({
    id: 'decor-almacenamiento-y-orden',
    title: 'Guardado y orden: que todo tenga su lugar',
    terms: ['guardar', 'placard', 'almacenamiento', 'no tengo lugar', 'orden', 'organizar la casa', 'espacio de guardado', 'estantes', 'baulera'],
    audience: 'BUY',
    summary: 'Pensá el guardado por zonas y por uso: cerca de donde se usa cada cosa. Aprovechá la altura y los rincones, y antes de comprar muebles, sacá lo que no usás.',
    body: `La sensación de casa chica muchas veces es falta de guardado, no de metros. El orden empieza antes de comprar muebles: con la mudanza es el mejor momento para regalar, vender o tirar lo que no usás.

Guardá cada cosa cerca de donde se usa: entrada (llaves, abrigos, carteras), cocina (por frecuencia de uso: lo diario a mano, lo ocasional arriba), baño (lo justo a la vista, el resto adentro), dormitorios (placard ordenado por tipo de ropa y temporada).

Aprovechá la altura: estantes hasta el techo, alacenas altas para lo que se usa poco, cajones debajo de la cama, ganchos en la parte interna de las puertas. Los rincones y el espacio arriba de puertas sirven para estantes. Mejor cajas iguales y cerradas que muchos objetos sueltos: el ambiente se ve más tranquilo.

Placares a medida: antes de encargarlos, medí bien, pensá qué vas a guardar y dejá espacio para circular y abrir puertas. Si vas a amurar algo pesado, fijate qué hay dentro de la pared (cañerías, cables) antes de agujerear.

Qué hacer hoy: elegí un solo ambiente, sacá todo, separá en quedarse, regalar y tirar, y recién después decidí qué mueble de guardado te falta. Si querés ver cómo quedaría despejado, probá en la IA de VARA con «Renovar interior» e indicaciones como «menos objetos a la vista y estantes hasta el techo».`,
    watchOut: [
      'Comprar muebles de guardado antes de despejar: terminás guardando lo que no usás.',
      'Agujerear sin saber por dónde pasan caños o cables.',
      'Placares que tapan ventilaciones o tableros.',
    ],
  }),
  d({
    id: 'decor-espacios-chicos',
    title: 'Ambientes chicos y monoambientes: cómo ganar lugar',
    terms: ['monoambiente', 'ambiente chico', 'depto chico', 'poco espacio', 'muebles multifuncion', 'cama rebatible', 'agrandar', 'circulacion'],
    audience: 'BOTH',
    summary: 'Muebles a escala, multifunción y con patas a la vista; circulación libre; colores claros continuos; luz y espejos. Menos muebles, mejor elegidos.',
    body: `En un ambiente chico, cada mueble cuenta. La regla es: menos piezas, a la escala justa y que hagan más de una cosa.

Escala: un sillón enorme come el living; mejor uno más compacto con brazos finos. Muebles con patas a la vista dejan ver el piso y hacen que el ambiente parezca más grande. Mesas redondas circulan mejor que las rectangulares en espacios angostos.

Multifunción: mesa que se extiende, sofá cama, cama con cajones, banco con guardado en la entrada, escritorio que se pliega. En un monoambiente, separá zonas (dormir, comer, estar) con una alfombra, un estante abierto o un cambio de luz, sin tabiques que corten la luz.

Circulación: dejá libre el paso entre la puerta, la ventana y los lugares de uso. Si tenés que esquivar muebles para cruzar, sobra algo.

Visual: colores claros y continuos en paredes y piso, cortinas del color de la pared y hasta el techo, espejos grandes, guardado cerrado en lugar de objetos a la vista.

Qué hacer hoy: medí el ambiente y dibujá en un papel dónde va cada mueble, dejando los pasos libres. Después subí una foto a la IA de VARA con «Renovar interior» y pedí, por ejemplo, «muebles más livianos y una alfombra para separar el estar». Si vendés, probá «Vaciar ambiente» para mostrar el espacio real.`,
    watchOut: [
      'Muebles comprados sin medir puertas, ascensor y pasillos.',
      'Demasiados muebles chicos: llenan igual que uno grande y se ven desordenados.',
      'Tabiques nuevos que dejan un ambiente sin luz ni ventilación.',
    ],
  }),
  d({
    id: 'decor-estilos',
    title: 'Estilos de decoración y cómo combinarlos sin que quede raro',
    terms: ['estilo', 'estilo nordico', 'industrial', 'minimalista', 'rustico', 'clasico', 'que estilo', 'decorar', 'combinar estilos', 'decoracion'],
    audience: 'BUY',
    summary: 'Elegí un estilo base y como mucho uno de acento. Repetí materiales y colores en toda la casa. La arquitectura de la casa también sugiere qué estilo le queda.',
    body: `No hace falta seguir un estilo al pie de la letra, pero sí tener un hilo conductor. Algunos de los más comunes:

Nórdico: claro, maderas claras, textiles suaves, plantas, mucha luz. Va bien en departamentos y ambientes chicos. Industrial: metal negro, ladrillo a la vista, maderas oscuras, lámparas colgantes; queda bien en espacios con techos altos o estructura a la vista. Clásico renovado: molduras, puertas antiguas o pisos de madera originales combinados con muebles simples y colores neutros; ideal para casas o departamentos antiguos. Rústico: maderas macizas, piedra, fibras naturales; funciona en casas con jardín o quincho. Minimalista: pocas piezas, superficies lisas, guardado cerrado; exige orden constante.

Para combinar sin que quede mal: elegí un estilo base que domine y, si querés, uno de acento con pocos objetos. Repetí dos o tres colores y dos o tres materiales en toda la casa. Respetá lo que la casa ya tiene: si hay un piso de madera antiguo o una puerta original, es una pieza valiosa; no la tapes.

Probá antes de comprar: en «Visualizá el potencial» elegí «Renovar interior» y escribí el estilo, por ejemplo «estilo nórdico, maderas claras, textiles blancos». Generá la misma foto en dos estilos y compará cuál te gusta más con la luz de tu casa.

Qué hacer hoy: juntá fotos de tu propia casa y elegí un estilo base. Probalo en la IA de VARA en el ambiente principal.`,
    watchOut: [
      'Comprar muebles de estilos distintos de a uno, sin un plan: el conjunto queda desordenado.',
      'Tapar pisos o aberturas originales de valor para seguir una moda.',
      'Copiar un estilo que pide techos altos o mucha luz en un ambiente que no los tiene.',
    ],
  }),
  d({
    id: 'decor-plantas-y-balcon',
    title: 'Plantas, balcón y terraza: sumar verde sin problemas',
    terms: ['plantas', 'balcon', 'terraza', 'verde', 'macetas', 'jardin chico', 'decorar balcon', 'patio'],
    audience: 'BOTH',
    summary: 'Elegí plantas según la luz real que recibe cada lugar, cuidá el peso y el desagüe en balcones y terrazas, y usá el verde para dar vida sin llenar.',
    body: `Las plantas dan vida a cualquier ambiente y ayudan a que un balcón se sienta como un ambiente más. Para que funcionen hay que elegirlas según la luz que recibe cada lugar: sol directo varias horas, luz clara sin sol, o sombra. Mirá eso antes de comprar.

En balcones y terrazas: cuidado con el peso de macetas grandes con tierra mojada, sobre todo en balcones voladizos; ante dudas, consultá con la administración o un profesional. Usá platos debajo de las macetas, dejá libres las rejillas de desagüe y no apoyes macetas pesadas sobre la membrana sin protección. Las macetas colgadas hacia afuera pueden estar prohibidas por el reglamento del edificio y son un peligro si caen.

Para ordenar: pocas plantas grandes se ven mejor que muchas chicas. Agrupalas en números impares y a distintas alturas. Un par de sillas, una mesa chica y una luz cálida convierten un balcón en un lugar de uso.

En el jardín, lo primero es el desagüe: que el agua no quede estancada ni corra hacia la casa.

Con la IA de VARA podés ver cómo quedaría: en «Visualizá el potencial» elegí «Jardín» para patios y jardines, o «Renovar interior» con «sumar plantas y una mesa chica» para un balcón.

Qué hacer hoy: observá cuántas horas de sol directo recibe tu balcón o patio y elegí plantas para esa luz.`,
    watchOut: [
      'Rejillas de desagüe del balcón tapadas por macetas: el agua se acumula y filtra.',
      'Macetas pesadas en balcones voladizos sin consultar.',
      'Raíces de árboles grandes cerca de cimientos o cañerías.',
    ],
  }),
  d({
    id: 'decor-seguridad-y-mantenimiento',
    title: 'Seguridad del hogar y mantenimiento básico de la casa nueva',
    terms: ['seguridad hogar', 'mantenimiento', 'cambiar cerradura', 'detector de humo', 'monoxido', 'disyuntor', 'mantener la casa', 'revision anual'],
    audience: 'BUY',
    summary: 'Al mudarte: cambiá cerraduras, revisá el disyuntor, poné detectores de humo y monóxido, y armá un calendario simple de mantenimiento.',
    body: `Cuando entrás a una casa que usó otra gente, no sabés quién tiene copias de las llaves ni cuándo se revisó cada cosa. Arrancá con lo básico.

Seguridad: cambiá el cilindro de las cerraduras de las puertas de entrada. Probá el disyuntor con su botón de prueba. Poné detectores de humo y, si hay artefactos a gas, detectores de monóxido de carbono en los ambientes donde se duerme y se cocina. Pedí a un gasista matriculado que revise artefactos y ventilaciones, sobre todo antes del invierno. Ubicá la llave de paso del agua, la del gas y el tablero, y que todos en la casa sepan dónde están.

Mantenimiento: armá un calendario simple. Cada año, antes de las lluvias: limpiar canaletas, desagües y rejillas, revisar la membrana o el techo. Antes del invierno: revisión de gas y calefacción. Cada tanto: revisar silicona de baños y cocina, burletes de ventanas, tanque de agua y su limpieza, filtros de aire acondicionado.

En departamentos, parte del mantenimiento lo hace el consorcio: preguntá qué incluye y cómo se reportan los problemas.

Qué hacer hoy: cambiá la cerradura principal, probá el disyuntor y anotá en el calendario la fecha de la próxima revisión de gas.`,
    watchOut: [
      'Calefón o estufa en un ambiente sin ventilación: riesgo de monóxido de carbono.',
      'Tablero sin disyuntor o que nunca se probó.',
      'Canaletas tapadas antes de la época de lluvias.',
      'Llaves de la casa anterior que siguen en manos de otras personas.',
    ],
  }),
  d({
    id: 'decor-eficiencia-energetica',
    title: 'Eficiencia: gastar menos en luz, gas y climatización',
    terms: ['eficiencia', 'aislacion', 'ahorrar energia', 'pierde calor', 'burletes', 'doble vidrio', 'aberturas', 'factura de gas', 'factura de luz', 'frio en casa'],
    audience: 'BUY',
    summary: 'Primero tapá por dónde se va el calor (aberturas, burletes, techo), después mejorá equipos y luces. Lo simple suele rendir más que lo caro.',
    body: `Una casa que pierde calor en invierno o se recalienta en verano te cuesta todos los meses. Antes de comprar equipos nuevos, frená las pérdidas.

Lo más simple: burletes en puertas y ventanas, sellar rendijas, cortinas gruesas en invierno que se abren de día para que entre el sol, luces de bajo consumo en todos los ambientes, apagar equipos en espera.

Lo intermedio: mejorar aberturas que no cierran bien (ajustarlas o cambiarlas por otras con mejor hermeticidad o doble vidrio), aislar el techo o la terraza si es la última planta, toldos o protección solar en ventanas muy expuestas.

Equipos: al reponer heladera, aire acondicionado, calefón o termotanque, mirá la etiqueta de eficiencia energética y elegí la de mejor clase que puedas. Todo cambio de artefactos a gas lo instala un gasista matriculado, y los equipos de climatización con potencia alta pueden necesitar un circuito propio que hace un electricista matriculado.

Cómo detectar pérdidas: en un día de viento, pasá la mano o una vela apagada humeante cerca de marcos y enchufes de paredes exteriores; donde se mueve el humo, entra aire. Mirá también si hay condensación o moho en esquinas frías: puede ser un puente térmico o falta de ventilación.

Qué hacer hoy: revisá todas las ventanas y puertas exteriores, anotá cuáles dejan pasar aire y poné burletes donde falten.`,
    watchOut: [
      'Tapar todas las ventilaciones para que no entre frío en ambientes con gas: es peligroso.',
      'Cambiar aberturas en un edificio sin revisar qué dice el reglamento sobre la fachada.',
      'Moho en esquinas que vuelve: es condensación o humedad, no se arregla con pintura.',
    ],
  }),
  d({
    id: 'decor-mudanza-primeros-30-dias',
    title: 'Mudanza y primeros 30 días en la casa nueva',
    terms: ['mudanza', 'me mudo', 'primeros dias', 'casa nueva', 'recien mudado', 'checklist mudanza', 'que hago al mudarme', 'cambio de titularidad'],
    audience: 'BUY',
    summary: 'Antes de mudarte: arreglos que ensucian y lo de seguridad. El primer mes: servicios a tu nombre, cerraduras, lo esencial funcionando. La decoración, de a poco.',
    body: `Lo ideal es que todo lo que hace polvo y rompe (pintura, pisos, arreglos de instalaciones) se haga antes de entrar con los muebles. Vivir en obra cansa y encarece.

Antes de la mudanza: relevamiento con la casa vacía, arreglos de seguridad (gas, electricidad, humedad), pintura si la vas a hacer, limpieza profunda, cambio de cerraduras, medidas de cada ambiente para saber qué muebles entran y dónde.

El día de la mudanza: una caja "de la primera noche" con sábanas, toallas, cargadores, artículos de baño, medicamentos, herramientas básicas y algo para comer. Etiquetá cada caja con el ambiente de destino.

Primeras semanas: pasá los servicios a tu nombre, registrá las lecturas de los medidores el día que entrás, ubicá llaves de paso y tablero, poné detectores de humo y monóxido. En departamentos, presentate en la administración y pedí el reglamento.

Primer mes: viví la casa antes de decorar. Fijate dónde entra el sol, qué ambientes usás más, dónde se acumulan cosas. Recién ahí comprá muebles y decoración; vas a gastar menos y elegir mejor.

Qué hacer hoy: armá la lista de antes, durante y después de la mudanza. Y para los ambientes que vas a decorar más adelante, sacá una foto de cada uno: podés probar ideas en la IA de VARA mientras te acomodás.`,
    watchOut: [
      'Mudarse con la obra a medio hacer: todo se demora y se ensucia.',
      'No registrar las lecturas de medidores al entrar.',
      'Comprar todos los muebles el primer fin de semana, sin conocer la luz y el uso de la casa.',
    ],
  }),
  d({
    id: 'decor-ia-vara-como-usarla',
    title: 'Cómo usar la IA de diseño de VARA para probar ideas antes de gastar',
    terms: ['ia de vara', 'como quedaria', 'visualizar', 'diseno con ia', 'probar ideas', 'transformar foto', 'generar transformacion', 'visualiza el potencial', 'simular reforma', 'ver como queda'],
    audience: 'BOTH',
    summary: 'Subís una foto del ambiente, elegís el tipo de cambio y escribís con tus palabras qué querés ver. VARA edita tu misma foto y te da recomendaciones con costo estimado.',
    body: `La herramienta edita tu propia foto para mostrarte cómo podría quedar el ambiente. Está en dos lugares:

En la ficha de la propiedad, bloque «Visualizá el potencial» (también llegás desde Mi Operación, tab Diseño, botón «Abrir diseño»). Subís la foto, elegís el «Tipo de cambio»: Automático, Pintar fachada, Renovar interior, Cocina, Baño, Jardín o Vaciar ambiente. En «Indicaciones» (opcional) escribís el detalle y tocás «Generar transformación». Tarda entre 20 y 60 segundos.

Si vendés, en el menú «Fotos y video» está «Fotos: recomendaciones y potencial»: usa las fotos que cargaste en Mi propiedad, te dice qué mejorar en ellas (cantidad, ambientes etiquetados, luz, tamaño) y en «¿Qué querés ver?» elegís Lo que más suma, Ambiente vacío, Interior renovado, Cocina, Baño, Jardín o Fachada. Cada pedido parte de la foto original; no se acumulan.

Qué te devuelve: la imagen editada, qué tipo de ambiente detectó, su estado en una línea y hasta seis recomendaciones con un rango de costo y semanas estimados por IA.

Cómo pedirle bien: un cambio por vez y concreto («paredes blanco roto», «piso de madera clara», «sacar los muebles»). Probá dos o tres alternativas sobre la misma foto y compará con la original. Usá fotos de día, horizontales, tomadas desde una esquina.

Qué hacer hoy: elegí el ambiente que más dudas te genera, sacale una foto con luz natural y probá dos versiones distintas.`,
    watchOut: [
      'Pedir muchos cambios en una sola indicación: el resultado se vuelve impreciso.',
      'Fotos oscuras o torcidas dan resultados peores.',
      'Es una función en prueba: está habilitada solo para algunas cuentas y tiene un límite diario.',
    ],
  }),
  d({
    id: 'decor-ia-vara-limites',
    title: 'Qué no hace la IA de diseño: límites de la visualización',
    terms: ['es real la imagen', 'limites de la ia', 'sirve como presupuesto', 'confiar en la ia', 'imagen generada', 'no es real', 'proyecto de arquitectura', 'cuanto cuesta de verdad'],
    audience: 'BOTH',
    summary: 'Es una visualización orientativa: no es un proyecto, no es un presupuesto firme y no reemplaza a un profesional. Sirve para decidir qué probar y qué preguntar.',
    body: `La imagen que genera VARA muestra cómo podría verse el ambiente. Es muy útil para imaginar y decidir, pero tiene límites claros.

No es un proyecto: no calcula medidas exactas, no sabe si una pared es portante, si un caño pasa por donde querés poner algo ni si el cambio necesita permiso. Lo estructural y las instalaciones las decide un arquitecto, ingeniero o técnico matriculado.

No es un presupuesto: los costos y semanas que muestra son estimaciones generadas por IA, pensadas para el mercado argentino en general; no conocen tu zona, tus materiales ni el estado real de la obra. Los números reales salen de presupuestos de quienes hacen el trabajo.

No es un relevamiento: la IA ve una foto, no la casa. No detecta humedad escondida, problemas de instalación ni fallas que no se ven.

Puede equivocarse: a veces cambia detalles que no pediste o no respeta del todo la forma del ambiente. Si no puede editar tu foto, muestra una imagen de referencia de estilo que no es tu propiedad, y lo avisa.

Toda imagen sale marcada como «Imagen generada · visualización, no es el estado real». Si vendés, nunca la presentes como una foto real.

Qué hacer hoy: usá la imagen para elegir una dirección y llevá esa imagen a quien te presupueste, con preguntas concretas.`,
    watchOut: [
      'Tomar la estimación de costo como precio cerrado.',
      'Decidir tirar una pared porque en la imagen quedaba lindo.',
      'Publicar una imagen generada como si fuera la foto real de la propiedad.',
    ],
  }),
  d({
    id: 'decor-vender-despersonalizar',
    title: 'Preparar la casa para vender: despersonalizar y ordenar',
    terms: ['preparar para vender', 'despersonalizar', 'ordenar para vender', 'home staging', 'puesta en escena', 'vender mas rapido', 'vender mejor', 'fotos familiares'],
    audience: 'SELL',
    summary: 'Quien compra tiene que imaginarse viviendo ahí. Sacá lo personal, reducí objetos a la mitad y dejá cada ambiente con una función clara.',
    body: `Cuando alguien entra a ver una casa, en pocos segundos decide si se imagina viviendo ahí. Las fotos familiares, los objetos en todas las superficies y los ambientes llenos le hacen ver tu vida, no la suya.

Despersonalizar: guardá fotos, recuerdos, colecciones, imanes de la heladera, objetos religiosos o de equipos de fútbol, y todo lo que diga quién vive ahí. No es esconder la casa; es dejar lugar para que el otro se imagine.

Ordenar: la meta es dejar menos de la mitad de lo que hay a la vista. Mesadas casi vacías, mesas con un solo objeto, placares no repletos (los compradores los abren), sin cosas en el piso. Lo que sobra va a cajas, a una baulera o a lo de alguien de confianza: igual tenés que embalar para mudarte.

Una función por ambiente: si el tercer dormitorio es depósito, volvé a mostrarlo como dormitorio o escritorio. Ambientes con uso claro se entienden mejor en fotos y en visitas.

Esto ayuda a que la propiedad se vea más amplia y cuidada; no cambia sus metros ni sus defectos, y no hay que ocultar nada.

Qué hacer hoy: elegí el living, sacá todo lo personal y la mitad de los objetos, y sacale una foto antes y después. Si querés ver cómo se vería sin nada, probá «Ambiente vacío» en «Fotos y video».`,
    watchOut: [
      'Guardar todo en un placar que los compradores van a abrir.',
      'Dejar un ambiente como depósito: se pierde como ambiente útil.',
      'Esconder problemas reales con muebles o cuadros: después aparece en la visita o en la inspección.',
    ],
  }),
  d({
    id: 'decor-vender-reparaciones-chicas',
    title: 'Reparaciones chicas antes de vender: qué arreglar sí o sí',
    terms: ['arreglar antes de vender', 'reparaciones', 'canilla que gotea', 'retocar pintura', 'humedad visible', 'lamparas quemadas', 'detalles', 'que arreglo para vender'],
    audience: 'SELL',
    summary: 'Lo chico que se ve en una visita genera desconfianza sobre todo lo demás. Canillas, luces, picaportes, pintura gastada y humedad visible conviene resolverlos antes de mostrar.',
    body: `Un comprador que ve una canilla que gotea o una lamparita quemada se pregunta qué más estará mal. Estos detalles cuestan poco y cambian mucho la impresión.

Lista básica: canillas que gotean, depósito del inodoro que pierde, lamparitas quemadas, picaportes flojos, puertas y ventanas que no cierran bien o rozan, persianas trabadas, enchufes con tapas rotas, silicona negra en baño y cocina, zócalos despegados, agujeros de clavos en paredes.

Pintura: un repaso en tonos neutros y claros renueva mucho, sobre todo en paredes marcadas, techos amarillentos o colores muy personales.

Humedad visible: si hay una mancha, buscá la causa y resolvela antes de pintar. Tapar humedad sin reparar es un problema serio: se nota en la visita o en una inspección, rompe la confianza y puede traerte un reclamo después de la venta. Si ya la arreglaste, contalo con el comprobante del trabajo; si no, decilo.

Lo que excede esto (instalaciones, estructura, techos) se evalúa con un profesional y se decide si conviene hacerlo o informarlo y considerarlo en el precio.

Qué hacer hoy: recorré la casa como si fueras a comprarla, con una lista, y anotá cada detalle roto o gastado. Arreglá primero lo que está en el living, la cocina y el baño.`,
    watchOut: [
      'Pintar arriba de una humedad sin reparar la causa: es ocultar un defecto.',
      'Dejar detalles rotos pensando que el comprador "los arregla": restan confianza.',
      'Arreglos de gas o electricidad hechos sin matriculado para salir del paso.',
    ],
  }),
  d({
    id: 'decor-vender-olores-mascotas',
    title: 'Olores, mascotas y humo: cómo neutralizarlos antes de mostrar',
    terms: ['olor', 'olor a humedad', 'mascotas', 'perro', 'gato', 'olor a cigarrillo', 'olor a comida', 'ventilar', 'olor a encierro'],
    audience: 'SELL',
    summary: 'El olor es lo primero que percibe quien entra y lo que más recuerda. Se neutraliza con limpieza profunda y ventilación, no tapándolo con perfumes fuertes.',
    body: `Una casa puede verse impecable y perder al comprador en la puerta por un olor. Y a quien vive ahí le cuesta notarlo, porque se acostumbró.

Pedile a alguien de confianza que entre y te diga con sinceridad a qué huele la casa.

Olor a humedad o encierro: ventilá todos los días, limpiá placares y rincones, revisá si hay una humedad que lo cause (eso se repara, no se perfuma). Lavá cortinas y alfombras.

Mascotas: antes de cada visita, sacá comederos, camas, juguetes y piedras sanitarias de la vista; lavá textiles donde duermen; limpiá con productos adecuados para quitar olores de orina, no solo perfumar. Si podés, que la mascota no esté durante la visita: hay gente con alergias o miedo.

Cigarrillo: impregna paredes, cortinas y tapizados. Lavar textiles y repintar suele ser lo único que lo saca.

Comida: no cocines cosas fuertes antes de una visita. Basura afuera, piletas y desagües limpios.

Perfumes: mejor nada que un aromatizante fuerte; a mucha gente le molesta y hace pensar que se tapa algo. Ventilación y limpieza alcanzan.

Qué hacer hoy: pedí a alguien que no viva en la casa que la recorra y te diga qué olores siente, y ventilá a fondo antes de cada visita.`,
    watchOut: [
      'Tapar olor a humedad con perfumes: el comprador lo nota igual y desconfía.',
      'Mascotas sueltas durante la visita.',
      'Desagües con olor: puede faltar un sifón o haber un problema que hay que revisar.',
    ],
  }),
  d({
    id: 'decor-vender-primera-impresion',
    title: 'Primera impresión: fachada, vereda, entrada y jardín',
    terms: ['fachada', 'frente de la casa', 'vereda', 'entrada', 'jardin', 'primera impresion', 'pintar el frente', 'puerta de entrada', 'palier'],
    audience: 'SELL',
    summary: 'La fachada es la portada del aviso y lo primero que se ve en la visita. Limpieza, pasto cortado, puerta cuidada, número visible y luz en la entrada hacen mucho.',
    body: `Antes de entrar, el comprador ya formó una opinión: desde la foto de portada y desde la vereda. Por eso el frente vale tanto.

Casa: vereda barrida y sin roturas peligrosas, pasto cortado, canteros limpios, plantas podadas, nada de cosas acumuladas en el frente (bicicletas, bolsas, materiales). Puerta de entrada limpia o repintada, picaporte y timbre que funcionen, número visible, luz de entrada encendida si la visita es al atardecer. Rejas y portones pintados si están oxidados. Sacá el auto del frente para las fotos.

Departamento: no controlás el edificio, pero sí la puerta de tu unidad, el felpudo y lo que se ve al abrir. Si el hall o el palier están descuidados, podés pedirle a la administración que los limpie o arregle una luz.

Jardín: lo mínimo es que se vea cuidado. No hace falta paisajismo nuevo; con orden, pasto corto y algunas plantas alcanza. Si hay pileta, limpia.

Con la IA de VARA podés ver opciones: en «Fotos y video» elegí la foto del frente y probá «Fachada» o «Jardín», o escribí «sacá el auto del frente». Te sirve para decidir si conviene pintar; la imagen generada no reemplaza la foto real en el aviso.

Qué hacer hoy: pará en la vereda de enfrente, sacá una foto del frente y anotá todo lo que un comprador vería como descuido.`,
    watchOut: [
      'Portada del aviso con la casa de noche o con autos tapando el frente.',
      'Usar en el aviso una fachada pintada por IA como si fuera real.',
      'En PH o edificios, pintar la fachada sin acuerdo de los demás propietarios.',
    ],
  }),
  d({
    id: 'decor-vender-amueblar-o-vaciar',
    title: '¿Vendo la casa amueblada o vacía?',
    terms: ['amueblada', 'vacia', 'vender vacia', 'sacar los muebles', 'casa vacia se vende', 'muebles para vender', 'ambiente vacio', 'vaciar ambiente'],
    audience: 'SELL',
    summary: 'Una casa vacía se ve más chica y fría; una muy llena, más chica y desordenada. Lo que mejor suele funcionar es pocos muebles, bien ubicados, que muestren el uso de cada ambiente.',
    body: `No hay una única respuesta, pero hay una regla: el comprador tiene que entender cómo se usa cada ambiente y ver los metros.

Vacía: se ven los pisos y las paredes, pero cuesta calcular tamaños (¿entra una cama doble?) y la casa puede sentirse fría o con eco. Además, se notan más los defectos.

Llena: se ve habitada, pero los muebles de más achican y distraen.

Lo que suele funcionar: dejar los muebles justos para mostrar la función de cada ambiente (una cama con ropa de cama clara, un sillón y una mesa baja, una mesa de comedor con sillas), sacar lo que sobra y los muebles muy grandes o gastados.

Si ya te mudaste y la casa está vacía, sumar pocos elementos (una alfombra, una lámpara, una planta, un par de sillas) ayuda en las visitas.

La IA de VARA te ayuda a decidir: en «Fotos y video», probá la misma foto con «Ambiente vacío» y con «Interior renovado» y compará cuál muestra mejor el espacio. También sirve para que el comprador vea un ambiente sin tus muebles, siempre aclarando que es una imagen ilustrativa.

Qué hacer hoy: en cada ambiente, elegí qué muebles quedan para mostrar su uso y cuáles se van antes de las fotos.`,
    watchOut: [
      'Ambientes vacíos sin ninguna referencia de escala en las fotos.',
      'Muebles enormes que tapan ventanas o pasos.',
      'Mostrar ambientes vaciados con IA sin decir que son imágenes ilustrativas.',
    ],
  }),
  d({
    id: 'decor-vender-ambiente-por-ambiente',
    title: 'Puesta en escena ambiente por ambiente: living, cocina, dormitorios, baño',
    terms: ['puesta en escena', 'preparar living', 'preparar cocina', 'preparar dormitorio', 'preparar bano', 'balcon', 'terraza', 'como mostrar la casa', 'staging'],
    audience: 'SELL',
    summary: 'Cada ambiente tiene su clave: living luminoso y ordenado, cocina despejada, dormitorios con cama tendida y textiles claros, baño impecable, balcón con uso.',
    body: `Living: cortinas abiertas, muebles ubicados para conversar y despejando el paso a la ventana, pocos objetos, una manta o almohadones en tonos neutros, una planta. Sacá cables a la vista y el exceso de electrónica.

Cocina: mesadas casi vacías (como mucho un frutero o una tabla), sin repasadores colgando ni imanes en la heladera, horno y anafe limpios, pileta vacía, luz sobre la mesada encendida. Los compradores abren alacenas: que estén ordenadas.

Dormitorios: cama tendida con ropa de cama clara y lisa, mesas de luz con una lámpara, placares ordenados y no repletos. En dormitorios de chicos, juguetes guardados. Si un dormitorio se usa de depósito, volvelo a mostrar como dormitorio o escritorio.

Baño: impecable. Juntas limpias, toallas nuevas en un solo color, sin productos personales a la vista, tapa del inodoro baja, espejo sin marcas.

Balcón y terraza: limpios, sin cosas acumuladas, con un par de sillas o una mesa chica que muestren que se usan. Si hay parrilla, limpia.

Lavadero, cochera, baulera: ordenados; también se miran.

Con la IA de VARA podés probar cada ambiente en «Fotos y video» antes de mover muebles: por ejemplo «Interior renovado» con «living con menos muebles y textiles claros».

Qué hacer hoy: elegí un ambiente por día, dejalo listo según esta guía y sacale la foto para el aviso ese mismo día con luz natural.`,
    watchOut: [
      'Baño con productos personales y toallas usadas a la vista.',
      'Placares repletos: el comprador lee que falta guardado.',
      'Balcón usado como depósito.',
    ],
  }),
  d({
    id: 'decor-vender-fotos-aviso',
    title: 'Cómo sacar buenas fotos del aviso con tu celular',
    terms: ['fotos del aviso', 'sacar fotos', 'fotos con celular', 'foto de portada', 'fotos oscuras', 'fotos horizontales', 'mejores fotos', 'fotografia inmobiliaria'],
    audience: 'SELL',
    summary: 'De día, con luces prendidas y cortinas abiertas, en horizontal, desde una esquina, a la altura del pecho y con el ambiente ordenado. Una buena portada decide si abren el aviso.',
    body: `Las fotos son lo primero y a veces lo único que mira alguien antes de decidir si consulta. No hace falta equipo profesional; hace falta método.

Antes: ordená y limpiá el ambiente, abrí cortinas, prendé todas las luces, bajá la tapa del inodoro, sacá autos del frente y mascotas del cuadro.

Cómo: siempre en horizontal. Sacá desde una esquina o desde la puerta, para que se vean dos o tres paredes. Celular a la altura del pecho, derecho (que las líneas verticales de paredes y puertas no se vean inclinadas). Sin zoom; si el celular tiene gran angular, usalo con moderación para no deformar. Evitá el sol de frente entrando por la ventana.

Cuándo: de día, con luz natural. Si un ambiente recibe sol a la mañana, sacalo a la mañana.

Qué fotos: frente, living, cocina, cada dormitorio, baño, y lo que suma (balcón, jardín, vista, cochera). Con varias fotos el aviso se ve completo. Etiquetá cada foto con el ambiente en Mi propiedad.

En «Fotos y video», VARA mide tus fotos y te avisa si faltan ambientes clave, si alguna está oscura, si tiene poca resolución o si es vertical. Desde ahí también podés armar el recorrido en video.

Qué hacer hoy: sacá la foto de portada (el frente o el ambiente más lindo) un día de sol y cargala en Mi propiedad. Después revisá las recomendaciones en «Fotos y video».`,
    watchOut: [
      'Fotos verticales: los portales y el video las recortan.',
      'Fotos de noche o con las luces apagadas.',
      'Un gran angular exagerado que hace ver los ambientes más grandes de lo que son: desilusiona en la visita.',
    ],
  }),
  d({
    id: 'decor-vender-reformas-grandes',
    title: '¿Conviene hacer una reforma grande antes de vender?',
    terms: ['reforma antes de vender', 'remodelar para vender', 'vale la pena reformar', 'renovar cocina para vender', 'invertir antes de vender', 'recupero la inversion', 'refaccion grande'],
    audience: 'SELL',
    summary: 'Las reformas grandes rara vez se recuperan completas en el precio y demoran la venta. Lo que suele convenir es reparar, limpiar, pintar y mostrar el potencial con honestidad.',
    body: `La tentación es grande: "si renuevo la cocina, la vendo mejor". Pero una reforma grande cuesta, lleva tiempo, tiene imprevistos y el comprador quizás quiere hacerla a su gusto. Muchas veces no se recupera lo invertido.

Suele convenir: arreglar lo roto, resolver humedades, pintar en tonos neutros, cambiar detalles gastados (grifería, luces, picaportes), limpieza profunda, orden y buenas fotos.

Puede convenir algo más: si hay un problema que asusta a los compradores o les complica el crédito (instalación peligrosa, humedad importante, algo sin terminar), o si en tu zona las propiedades parecidas se venden todas renovadas y la tuya queda muy atrás. En esos casos, consultá a un profesional y compará con propiedades similares en la estrategia de precio de VARA.

No suele convenir: cambiar la distribución, ampliar, rehacer una cocina o un baño completos con gustos muy personales, o empezar una obra que no vas a poder terminar antes de publicar.

Cómo usar la IA de VARA para decidir: en «Fotos y video», probá «Lo que más suma» sobre la foto de cada ambiente. Te muestra cómo podría verse y una lista de recomendaciones con costo y semanas estimados por IA. Úsalo para separar lo barato que cambia mucho de lo caro que cambia poco, y pedí presupuestos reales solo de lo que pase ese filtro.

Qué hacer hoy: hacé una lista de mejoras posibles y marcá cuáles son reparaciones y cuáles son gustos. Las primeras van; las segundas, solo con números en la mano.`,
    watchOut: [
      'Empezar una obra grande y salir a vender con la casa a medio terminar.',
      'Elegir terminaciones muy personales que el comprador quiere cambiar.',
      'Basarse solo en el costo que estima la IA para decidir una reforma.',
    ],
  }),
  d({
    id: 'decor-vender-imagenes-ia-en-aviso',
    title: 'Imágenes editadas con IA en el aviso: qué se puede mostrar y cómo',
    terms: ['imagen con ia en el aviso', 'publicar foto editada', 'foto retocada', 'publicidad enganosa', 'aviso con ia', 'mostrar renovado', 'imagen ilustrativa', 'defensa del consumidor'],
    audience: 'SELL',
    summary: 'Una imagen editada con IA puede mostrar el potencial, pero siempre aclarando que es ilustrativa y no el estado real. Presentarla como real puede ser engañoso y traerte reclamos.',
    body: `La IA de VARA puede mostrar cómo quedaría un ambiente vacío, pintado o renovado. Usarla para ayudar al comprador a imaginar está bien; presentarla como si fuera la propiedad real, no.

Por qué importa: el aviso es lo que el comprador usa para decidir si visita. Si las fotos muestran algo que no existe (paredes sin humedad, una cocina nueva, un jardín que no hay), cuando llega a la visita se siente engañado y se pierde la confianza en todo lo demás. Además, según el caso, puede encuadrar como publicidad engañosa bajo la Ley de Defensa del Consumidor, y ocultar defectos puede dar lugar a reclamos después de la venta. Cómo aplica a tu caso concreto lo confirma un abogado.

Cómo hacerlo bien: publicá siempre las fotos reales como base. Si sumás una imagen generada, que sea aparte, con una leyenda clara del tipo "imagen ilustrativa generada con IA, no es el estado actual", y mejor al lado de la foto real del mismo ambiente. VARA ya marca cada imagen con «Imagen generada · visualización, no es el estado real»: no recortes esa marca.

Nunca uses la IA para borrar defectos (manchas, fisuras, roturas), cambiar la vista, agrandar ambientes o sumar algo que no se va a hacer.

Qué hacer hoy: revisá las fotos de tu aviso y confirmá que todas las de portada y principales son reales. Si querés mostrar potencial, usá una imagen generada con su aclaración visible.`,
    watchOut: [
      'Imagen generada como portada del aviso sin aclaración.',
      'Usar la IA para tapar humedad, fisuras o cosas rotas.',
      'Recortar la marca de «Imagen generada» antes de publicar.',
      'Mostrar mejoras que no se van a hacer como si estuvieran incluidas.',
    ],
    confidence: 'media',
    confirmWith: ['abogado'],
    sources: ['Ley 24.240 de Defensa del Consumidor'],
    reviewed: '2026-12-02',
  }),
  d({
    id: 'decor-vender-mostrar-potencial',
    title: 'Cómo mostrar el potencial de la propiedad con honestidad',
    terms: ['mostrar potencial', 'casa para reciclar', 'necesita arreglos', 'casa vieja', 'a reciclar', 'potencial', 'para refaccionar', 'como vender una casa vieja'],
    audience: 'SELL',
    summary: 'Una casa para reciclar se vende mostrando lo que es y lo que podría ser: fotos reales, defectos dichos y una visualización aclarada como ilustrativa que ayude a imaginar.',
    body: `Si tu propiedad necesita arreglos, intentar disimularlo suele salir mal: el comprador lo descubre en la visita y desconfía de todo. Mejor jugar a favor: mostrarla tal como es y ayudar a ver lo que podría ser.

Qué decir con claridad: el estado real (qué funciona, qué hay que arreglar, qué arreglaste y con qué comprobante), y lo bueno que no cambia: ubicación, luz, orientación, metros, distribución, materiales nobles originales.

Cómo mostrar el potencial: con la IA de VARA, en «Fotos y video», elegí la foto real de un ambiente y probá «Interior renovado», «Cocina», «Baño» o «Ambiente vacío». Elegí una o dos imágenes que ayuden a imaginar, publicalas al lado de la foto real y con la aclaración de que son ilustrativas. En la visita también podés mostrarlas en el celular.

Las recomendaciones con costo estimado que da la herramienta ayudan a que el comprador entienda que hay un camino posible; dejá claro que son estimaciones de IA, no presupuestos.

Lo estructural (paredes, techos, ampliaciones) no lo prometas como posible: eso lo confirma un arquitecto o ingeniero.

Qué hacer hoy: escribí tres líneas honestas sobre el estado de la casa para el aviso y generá una visualización del ambiente con más potencial para mostrar en las visitas.`,
    watchOut: [
      'Prometer que "se puede tirar esa pared" o "ampliar" sin un profesional.',
      'Mostrar solo imágenes renovadas y ninguna foto real del estado actual.',
      'Callar defectos conocidos: se descubren y pueden traer reclamos.',
    ],
  }),
  d({
    id: 'decor-vender-visitas',
    title: 'Preparar la casa para cada visita y generar confianza',
    terms: ['preparar la visita', 'antes de la visita', 'mostrar la casa', 'horario de visita', 'que le da confianza al comprador', 'recorrido', 'visita del comprador', 'luz para la visita'],
    audience: 'SELL',
    summary: 'Visitas en el horario de mejor luz, casa ventilada, luces prendidas, temperatura agradable y vos con la información a mano. La confianza la dan la claridad y la transparencia.',
    body: `La visita confirma o derrumba lo que el comprador vio en el aviso. Preparala como si fuera la primera vez.

Horario: proponé visitas cuando la casa tiene su mejor luz natural. Si es muy luminosa a la mañana, ofrecé esos horarios.

Antes de cada visita (media hora alcanza): ventilar, prender todas las luces aunque sea de día, abrir cortinas, camas tendidas, mesadas vacías, basura afuera, baño impecable, temperatura agradable, música o tele apagadas, mascotas fuera. Guardá objetos de valor, documentos y medicamentos.

El recorrido: empezá por la entrada y el ambiente más lindo, y dejá que el comprador mire tranquilo; no hace falta explicar cada rincón. Dejá que abra placares y canillas.

Qué genera confianza: tener a mano la información (gastos, expensas o impuestos, antigüedad, arreglos hechos y sus comprobantes), contestar con claridad, decir lo que no funciona antes de que lo descubra. Un vendedor ordenado y transparente transmite que la casa también lo es.

En VARA, en «Visitas», gestionás las solicitudes de los interesados.

Qué hacer hoy: armá una carpeta (en papel o en el celular) con los datos que siempre preguntan y elegí los dos horarios de mejor luz para ofrecer visitas.`,
    watchOut: [
      'Visitas de noche o con poca luz en una casa que de día luce.',
      'Responder "no sé" a preguntas básicas de gastos o estado.',
      'Dejar documentos, llaves u objetos de valor a la vista.',
    ],
  }),
]

const MX: KnowledgeEntry[] = [
  d({
    id: 'mx-decor-orden-de-mejoras',
    title: 'Compré y quiero arreglarla: en qué orden hago las cosas',
    terms: ['por donde empiezo', 'que arreglo primero', 'orden de obra', 'remodelar', 'remodelacion', 'arreglar la casa', 'compre una casa', 'compre un departamento', 'prioridades'],
    audience: 'BUY',
    country: 'MX',
    summary: 'Primero lo que te protege (seguridad, humedad, estructura, instalaciones), después los acabados y al final la decoración. Al revés, se daña lo nuevo.',
    body: `El error más común es empezar por lo bonito: pintar, comprar muebles o poner piso nuevo, y a los meses romper la pared por una tubería o una filtración. El orden que conviene va de adentro hacia afuera.

Primero, seguridad y lo que no se ve: instalación eléctrica (centro de carga, pastillas, cables viejos), gas (tanque o línea, calentador, ventilación, fugas), agua (cisterna, tinaco, tuberías), drenajes, azotea e impermeabilización, y cualquier grieta que te preocupe. Eso lo revisan y lo hacen profesionales: electricista, técnico de gas, y si hay grietas o cambios de estructura, arquitecto o ingeniero.

Segundo, lo que ensucia: tuberías, aplanados, ventanas y puertas, impermeabilizante. Tercero, acabados: pisos, azulejos, plafones, pintura. Cuarto, equipamiento: cocina, clósets, iluminación. Al final, decoración.

En condominio, antes de tocar instalaciones comunes, fachada o balcones, revisa el reglamento y avisa a la administración.

Qué hacer hoy: recorre la casa con una lista de cuatro columnas (urgente, antes de mudarme, este año, cuando pueda). Y antes de gastar en acabados, prueba ideas en VARA: en la ficha de la propiedad, bloque «Visualizá el potencial», subes la foto y ves cómo quedaría.`,
    watchOut: [
      'Pintar sobre una mancha de humedad sin encontrar la causa.',
      'Poner piso nuevo antes de cambiar tuberías que pasan por el firme.',
      'Tocar gas o electricidad sin un profesional.',
      'En condominio, cerrar un balcón o cambiar ventanas sin revisar el reglamento.',
    ],
  }),
  d({
    id: 'mx-decor-revisar-antes-de-mudarte',
    title: 'Revisar la casa vacía antes de mudarte',
    terms: ['revisar la casa', 'antes de mudarme', 'casa vacia', 'inspeccion', 'que revisar', 'recorrer la casa', 'lista de arreglos', 'entrega de la casa'],
    audience: 'BUY',
    country: 'MX',
    summary: 'Con la casa vacía se ve lo que los muebles tapaban. Es el mejor momento para anotar, medir y fotografiar todo antes de decidir qué arreglar.',
    body: `Cuando recibes las llaves y la casa está vacía, aprovecha para ver paredes, pisos y rincones sin muebles.

Qué mirar: manchas de humedad en esquinas, zoclos y techos (sobre todo bajo la azotea), olor a encierro, pisos o azulejos huecos o sueltos, puertas y ventanas que no cierran, llaves y drenajes (abre todo y deja correr el agua), contactos y apagadores (prueba cada uno), el centro de carga, el calentador, la cisterna y el tinaco, y que las ventilaciones del gas estén libres.

Mide cada espacio y las paredes donde va algo grande. Toma fotos de día, en horizontal y desde una esquina: sirven para planear y para probar ideas en la herramienta de diseño de VARA.

Lo raro en electricidad, gas, estructura o humedad persistente no lo resuelvas a ojo: pide que lo revise un profesional. Esta revisión no reemplaza la de un arquitecto o técnico; te ayuda a llegar con preguntas concretas.

Qué hacer hoy: haz el recorrido con tu lista, toma las fotos y sube la del espacio que más te preocupa a «Visualizá el potencial».`,
    watchOut: [
      'Pintura fresca solo en una pared: puede tapar humedad.',
      'Pastillas que se botan seguido: llama a un electricista.',
      'Manchas en el techo del último piso: revisar impermeabilización de la azotea.',
    ],
  }),
  d({
    id: 'mx-decor-presupuesto-por-rubros',
    title: 'Cómo armar el presupuesto de la remodelación sin gastar de más',
    terms: ['presupuesto remodelacion', 'cuanto gasto', 'gastar de mas', 'priorizar gastos', 'presupuesto obra', 'cotizaciones', 'rubros', 'ahorrar en la obra'],
    audience: 'BUY',
    country: 'MX',
    summary: 'Separa por partidas, pide varias cotizaciones por escrito, deja un margen para imprevistos y empieza por lo que protege la casa.',
    body: `Separa el presupuesto por partidas: instalaciones (eléctrica, gas, hidráulica), albañilería e impermeabilización, ventanas y puertas, pisos y azulejos, pintura, cocina, baño, carpintería y clósets, iluminación, decoración.

Para cada partida pide dos o tres cotizaciones por escrito con el mismo detalle: qué incluye, materiales, quién compra qué, plazo y forma de pago. Una cotización barata que no incluye material o retiro de escombro no es más barata.

Reserva una parte para imprevistos: casi toda obra trae sorpresas. Prioriza: primero lo que protege la casa y a las personas, después la comodidad, al final lo estético.

La herramienta de diseño de VARA da, junto con la imagen, recomendaciones con un costo estimado por IA. Hoy esas estimaciones están pensadas para el mercado argentino: en México úsalas solo para ordenar ideas, nunca como referencia de precio. Los números reales los dan tus cotizaciones.

Qué hacer hoy: arma una tabla con las partidas, marca las urgentes y pide cotizaciones solo de esas primero.`,
    watchOut: [
      'Cotizaciones de palabra o sin detalle de materiales.',
      'Pagar todo por adelantado: mejor por avance de obra.',
      'Tomar el costo que estima la IA como precio real en México.',
    ],
  }),
  d({
    id: 'mx-decor-hacerlo-tu-o-profesional',
    title: 'Qué puedo hacer yo y qué necesita un profesional',
    terms: ['hacerlo yo', 'lo hago yo', 'necesito un profesional', 'contratar', 'tecnico de gas', 'electricista', 'albanil', 'plomero', 'arreglos caseros'],
    audience: 'BOTH',
    country: 'MX',
    summary: 'Pintar, armar muebles o cambiar cortinas lo haces tú. Gas, electricidad, estructura e impermeabilización importante: siempre un profesional.',
    body: `Lo puedes hacer tú con paciencia: pintar paredes, cambiar cortinas, colgar cuadros y repisas ligeras, cambiar empaques y burletes, sellar con silicón alrededor de lavabos y regaderas, armar muebles, ordenar, poner plantas.

Mejor con alguien de oficio: colocar pisos y azulejos, cambiar un lavabo o un WC, clósets a medida, plafones, aplanados, impermeabilizar la azotea.

Siempre con profesional: todo lo de gas (instalación, calentador, tanque estacionario, ventilaciones), instalación eléctrica (centro de carga, cableado nuevo, circuitos), cualquier muro que quieras tirar o abrir, losas, trabes, columnas, ampliaciones y cambios en fachada o áreas comunes de un condominio. Antes de tirar un muro, un arquitecto o ingeniero tiene que decir si es de carga; según el municipio puede requerirse licencia de construcción.

Qué hacer hoy: separa tu lista en estas tres columnas y busca al profesional para la tercera antes de comprar materiales.`,
    watchOut: [
      'Tirar un muro sin que un profesional confirme que no es de carga.',
      'Mover el calentador o instalar gas sin técnico.',
      'Obras que requieren licencia hechas sin ella: complican vender después.',
    ],
  }),
  d({
    id: 'mx-decor-pintura-y-color',
    title: 'Pintura y color: qué colores agrandan y cómo elegir',
    terms: ['pintura', 'pintar', 'que color', 'colores', 'color paredes', 'agrandar espacio', 'plafon', 'zoclos', 'prueba de color'],
    audience: 'BOTH',
    country: 'MX',
    summary: 'Los tonos claros y cálidos agrandan y reflejan luz. Elige con muestras grandes en la pared, viéndolas con luz natural a distintas horas.',
    body: `La pintura es lo que más cambia un espacio con menos obra. Los tonos claros (blancos rotos, arenas, grises cálidos) reflejan luz y agrandan; el plafón un tono más claro hace ver el techo más alto. Los oscuros van mejor en una sola pared de acento.

Para elegir: pinta muestras grandes en dos o tres paredes y míralas en la mañana, al mediodía y en la noche con tu iluminación. Zoclos y marcos coordinados, plafones en blanco mate, pinturas lavables en cocina y pasillos. En muros con humedad o salitre, primero se resuelve la causa.

Pruébalo con la IA de VARA: en «Visualizá el potencial» elige «Renovar interior» y escribe en «Indicaciones» el color, por ejemplo «paredes blanco roto». Genera dos o tres opciones y compáralas.`,
    watchOut: [
      'Elegir el color con la muestra chica de la tienda.',
      'Pintar sobre salitre o humedad sin tratar la causa.',
      'La imagen de la IA es orientativa: el tono real depende de la luz.',
    ],
  }),
  d({
    id: 'mx-decor-iluminacion',
    title: 'Iluminación: ambientes cálidos que se vean más amplios',
    terms: ['iluminacion', 'luces', 'lamparas', 'luz calida', 'luz fria', 'cuarto oscuro', 'espejos', 'luz natural'],
    audience: 'BOTH',
    country: 'MX',
    summary: 'Combina capas de luz (general, de tarea y de ambiente), usa luz cálida donde descansas y neutra donde trabajas, y aprovecha la luz natural con espejos.',
    body: `Un solo foco al centro deja el espacio plano. Trabaja en capas: luz general (plafón), luz de tarea (sobre la barra de la cocina, el escritorio, el espejo del baño) y luz de ambiente (lámparas de piso o de mesa).

Luz cálida en recámaras y sala; neutra en cocina y baño; evita mezclar temperaturas en el mismo espacio. Para la luz natural: cortinas ligeras, vidrios limpios, nada que tape ventanas, y un espejo grande cerca de una ventana para multiplicar la luz.

Si hace falta cablear o agregar circuitos, lo hace un electricista.

Qué hacer hoy: de noche, prende cada luz y anota los rincones oscuros. Luego prueba en la IA de VARA, con «Renovar interior», «agregar lámparas de piso y luz cálida».`,
    watchOut: [
      'Mezclar luz fría y cálida en un mismo espacio.',
      'Extensiones encadenadas en lugar de contactos nuevos bien instalados.',
    ],
  }),
  d({
    id: 'mx-decor-pisos',
    title: 'Pisos: cambiar, recuperar o cubrir',
    terms: ['pisos', 'piso nuevo', 'duela', 'laminado', 'loseta', 'porcelanato', 'cambiar el piso', 'piso hueco'],
    audience: 'BUY',
    country: 'MX',
    summary: 'Antes de cambiar, mira si se puede recuperar. Si cambias, que sea después de las instalaciones y con el firme sano.',
    body: `Muchas duelas de madera se recuperan lijadas y barnizadas. Las losetas rotas a veces se cambian por pieza si consigues iguales. Si un piso suena hueco o hay piezas sueltas, puede haber humedad o un firme dañado: se revisa antes de poner algo encima.

Si cambias: después de tuberías y cableado. Un mismo piso en las áreas sociales agranda; en cocina y baño, que sea resistente al agua y antiderrapante. Instalar sobre el piso existente suma altura: revisa que las puertas abran y no queden escalones.

Para ver el efecto, sube la foto a «Visualizá el potencial», elige «Renovar interior» e indica «piso de madera clara en todo el espacio».

Qué hacer hoy: camina cada espacio buscando piezas huecas y márcalas; si aparecen, que un profesional revise el firme antes de cotizar.`,
    watchOut: [
      'Piso hueco o que se levanta: puede haber humedad debajo.',
      'Laminado en zonas que se mojan seguido.',
    ],
  }),
  d({
    id: 'mx-decor-cocina',
    title: 'Renovar la cocina: qué cambiar y qué conservar',
    terms: ['cocina', 'renovar cocina', 'cubierta', 'gabinetes', 'cocina integral', 'frentes', 'mezcladora', 'alacena'],
    audience: 'BOTH',
    country: 'MX',
    summary: 'Si la estructura de la cocina integral está sana, cambiar frentes, jaladeras, cubierta o mezcladora renueva mucho sin obra grande. Mover gas o agua: profesional.',
    body: `Sin tocar instalaciones puedes renovar frentes de gabinetes (cambiarlos o pintarlos con producto adecuado), jaladeras, la cubierta si los gabinetes están firmes, la mezcladora, la iluminación sobre la barra y el recubrimiento entre cubierta y alacenas.

Conserva, si está bien, la estructura y la ubicación del fregadero, la parrilla y el horno: moverlos implica mover agua, drenaje o gas, y eso lo hace un profesional.

Antes de cambiar, revisa bajo el fregadero (fugas, humedad) y que la campana o ventilación funcione.

Con la IA de VARA, en «Visualizá el potencial», elige «Cocina» y prueba «frentes blancos mate y cubierta clara» o «frentes de madera». Recuerda que el costo estimado que muestra está pensado para Argentina: aquí úsalo solo como guía de ideas.

Qué hacer hoy: toma una foto de frente con luz de día y genera dos versiones para decidir el estilo.`,
    watchOut: [
      'Mover la parrilla o el horno sin técnico de gas.',
      'Gabinete bajo el fregadero hinchado: hay fuga que reparar primero.',
    ],
  }),
  d({
    id: 'mx-decor-bano',
    title: 'Renovar el baño sin obra grande',
    terms: ['bano', 'renovar bano', 'lavabo', 'regadera', 'azulejo', 'cancel', 'bano wc', 'mueble de bano', 'mezcladora'],
    audience: 'BOTH',
    country: 'MX',
    summary: 'Mezcladoras, mueble de lavabo, espejo, luz, cancel y sellados renuevan sin romper. Si hay fugas, humedad o hay que mover tuberías, primero el profesional.',
    body: `Sin obra: cambiar mezcladoras y regadera, el mueble del lavabo y el espejo, poner cancel en lugar de cortina, rehacer juntas y sellado con silicón, accesorios y toallas en un mismo tono.

Con oficio: cambiar el WC, cambiar o cubrir azulejos. Con profesional: mover tuberías, drenajes o ventilación, o si hay humedad en la pared contigua o en el techo de abajo. En departamentos, una fuga en el baño suele llegar al vecino.

Revisa que haya ventilación (ventana o extractor que funcione): sin ella aparecen hongos.

Prueba en la IA de VARA: en «Visualizá el potencial», elige «Baño» con «azulejo claro, mueble de madera y cancel de vidrio». Es una visualización, no un proyecto.

Qué hacer hoy: abre todas las llaves un rato y revisa si gotea algo abajo o en la pared.`,
    watchOut: [
      'Hongos en el techo: falta ventilación, no solo pintura.',
      'Juntas negras o silicón despegado: el agua entra al muro.',
    ],
  }),
  d({
    id: 'mx-decor-almacenamiento-y-orden',
    title: 'Guardado y orden: que todo tenga su lugar',
    terms: ['guardar', 'closet', 'almacenamiento', 'no tengo espacio', 'orden', 'organizar la casa', 'repisas', 'bodega'],
    audience: 'BUY',
    country: 'MX',
    summary: 'Guarda cada cosa cerca de donde se usa, aprovecha la altura y, antes de comprar muebles, saca lo que no usas.',
    body: `Muchas veces la casa se siente chica por falta de guardado, no de metros. La mudanza es el mejor momento para regalar, vender o tirar lo que no usas.

Guarda cerca de donde se usa: entrada (llaves, chamarras), cocina (lo diario a mano, lo ocasional arriba), baño (lo justo a la vista), recámaras (clóset por tipo de ropa y temporada). Aprovecha la altura con repisas hasta el techo, cajones bajo la cama y ganchos detrás de las puertas. Mejor cajas iguales y cerradas que objetos sueltos.

Antes de fijar algo pesado, revisa que no pasen tuberías o cables por ese muro.

Qué hacer hoy: elige un espacio, saca todo, separa en quedarse, regalar y tirar, y luego decide qué mueble falta. Si quieres verlo despejado, prueba en la IA de VARA con «Renovar interior» y «menos objetos a la vista».`,
    watchOut: [
      'Comprar muebles de guardado antes de depurar.',
      'Taladrar sin saber por dónde pasan tuberías o cables.',
    ],
  }),
  d({
    id: 'mx-decor-espacios-chicos',
    title: 'Espacios chicos y estudios: cómo ganar lugar',
    terms: ['estudio', 'espacio chico', 'departamento chico', 'poco espacio', 'muebles multifuncionales', 'cama abatible', 'agrandar', 'circulacion'],
    audience: 'BOTH',
    country: 'MX',
    summary: 'Muebles a escala, multifuncionales y con patas visibles; circulación libre; colores claros continuos; luz y espejos.',
    body: `En un espacio chico, menos piezas y mejor elegidas. Un sillón compacto con brazos delgados, muebles con patas visibles y mesas redondas hacen ver más amplio y circulan mejor.

Multifunción: mesa extensible, sofá cama, cama con cajones, banca con guardado. En un estudio, separa zonas con un tapete, un librero abierto o un cambio de luz, sin muros que tapen la luz.

Deja libre el paso entre la puerta, la ventana y donde usas cada cosa. Colores claros continuos, cortinas del tono del muro hasta el techo, espejos grandes.

Qué hacer hoy: mide y dibuja dónde va cada mueble dejando pasos libres. Luego prueba en la IA de VARA con «Renovar interior»: «muebles más ligeros y un tapete para separar la sala». Si vendes, prueba «Vaciar ambiente» para mostrar el espacio real.`,
    watchOut: [
      'Comprar muebles sin medir puertas, elevador y pasillos.',
      'Muchos muebles pequeños: saturan igual.',
    ],
  }),
  d({
    id: 'mx-decor-estilos',
    title: 'Estilos de decoración y cómo combinarlos',
    terms: ['estilo', 'estilo nordico', 'industrial', 'minimalista', 'rustico', 'mexicano contemporaneo', 'que estilo', 'decorar', 'decoracion'],
    audience: 'BUY',
    country: 'MX',
    summary: 'Elige un estilo base y como mucho uno de acento. Repite materiales y colores en toda la casa y respeta lo que la arquitectura ya tiene.',
    body: `Algunos estilos frecuentes: nórdico (claro, maderas claras, textiles suaves, mucha luz), industrial (metal negro, tabique aparente, lámparas colgantes, techos altos), rústico (maderas macizas, piedra, fibras naturales), minimalista (pocas piezas, superficies lisas, guardado cerrado) y contemporáneo con toques artesanales (barro, textiles tejidos, colores tierra).

Para combinar bien: un estilo base que domine y uno de acento con pocos objetos; dos o tres colores y materiales repetidos en toda la casa. Si la casa tiene pisos, puertas o herrería originales de valor, aprovéchalos.

Prueba antes de comprar: en «Visualizá el potencial», elige «Renovar interior» y escribe el estilo, por ejemplo «estilo nórdico con maderas claras». Genera la misma foto en dos estilos y compara.`,
    watchOut: [
      'Comprar muebles de estilos distintos sin un plan.',
      'Tapar elementos originales de valor por seguir una moda.',
    ],
  }),
  d({
    id: 'mx-decor-plantas-y-terraza',
    title: 'Plantas, balcón, terraza y patio: sumar verde sin problemas',
    terms: ['plantas', 'balcon', 'terraza', 'roof garden', 'macetas', 'jardin', 'patio', 'decorar terraza'],
    audience: 'BOTH',
    country: 'MX',
    summary: 'Elige plantas según la luz real, cuida el peso y el drenaje en balcones y azoteas, y usa el verde para dar vida sin saturar.',
    body: `Elige plantas según la luz que recibe cada lugar: sol directo varias horas, luz clara sin sol o sombra.

En balcones, terrazas y azoteas: cuidado con el peso de macetas grandes con tierra mojada; deja libres las coladeras; no apoyes macetas pesadas directo sobre el impermeabilizante sin protección. En condominio, revisa el reglamento: hay cosas que no se permiten hacia el exterior.

Pocas plantas grandes se ven mejor que muchas chicas; agrúpalas a distintas alturas. Un par de sillas, una mesa chica y luz cálida convierten un balcón en un espacio de uso.

Con la IA de VARA: elige «Jardín» para patios y jardines, o «Renovar interior» con «agregar plantas y una mesa chica» para un balcón.

Qué hacer hoy: observa cuántas horas de sol directo recibe tu espacio y elige plantas para esa luz.`,
    watchOut: [
      'Coladeras tapadas por macetas: el agua se encharca y filtra.',
      'Macetas pesadas sobre el impermeabilizante sin protección.',
    ],
  }),
  d({
    id: 'mx-decor-seguridad-y-mantenimiento',
    title: 'Seguridad del hogar y mantenimiento básico de la casa nueva',
    terms: ['seguridad hogar', 'mantenimiento', 'cambiar chapa', 'detector de humo', 'monoxido', 'impermeabilizar', 'mantener la casa', 'revision anual'],
    audience: 'BUY',
    country: 'MX',
    summary: 'Al mudarte: cambia chapas, revisa el centro de carga, pon detectores de humo y monóxido, y arma un calendario de mantenimiento.',
    body: `No sabes quién tiene copias de las llaves ni cuándo se revisó cada cosa. Empieza por lo básico.

Seguridad: cambia las chapas de las puertas de entrada. Ubica el centro de carga, la llave general del agua y la del gas. Pon detectores de humo y, si hay gas, de monóxido de carbono donde se duerme y se cocina. Pide a un técnico que revise el calentador, la instalación de gas y sus ventilaciones.

Mantenimiento: antes de la temporada de lluvias, revisar e impermeabilizar la azotea si hace falta, limpiar bajadas y coladeras. Periódicamente: lavar cisterna y tinaco, revisar silicón en baño y cocina, empaques de llaves, filtros de minisplit.

En condominio, parte del mantenimiento lo hace la administración: pregunta qué incluye.

Qué hacer hoy: cambia la chapa principal, ubica las llaves generales y agenda la revisión de gas.`,
    watchOut: [
      'Calentador en un espacio cerrado sin ventilación: riesgo de monóxido.',
      'Azotea sin impermeabilizar antes de lluvias.',
      'Llaves de la casa anterior en manos de otras personas.',
    ],
  }),
  d({
    id: 'mx-decor-eficiencia-energetica',
    title: 'Eficiencia: gastar menos en luz, gas y clima',
    terms: ['eficiencia', 'aislamiento', 'ahorrar luz', 'ahorrar gas', 'hace mucho calor', 'ventanas', 'recibo de luz', 'minisplit'],
    audience: 'BUY',
    country: 'MX',
    summary: 'Primero frena lo que entra o se escapa (ventanas, empaques, azotea), después mejora equipos y focos.',
    body: `Lo simple: burletes y empaques en puertas y ventanas, sellar rendijas, cortinas o persianas que bloqueen el sol fuerte en verano, focos de bajo consumo, desconectar equipos que quedan en espera.

Lo intermedio: ajustar o cambiar ventanas que no cierran bien, aislar o usar impermeabilizante reflejante en la azotea si es el último piso, toldos o protección solar en ventanas muy expuestas.

Equipos: al reponer refrigerador, minisplit o calentador, revisa la etiqueta de eficiencia y elige la mejor que puedas. La instalación de gas la hace un técnico; un minisplit puede requerir un circuito dedicado que instala un electricista.

Qué hacer hoy: revisa ventanas y puertas exteriores, anota cuáles dejan pasar aire o sol directo y empieza por los empaques.`,
    watchOut: [
      'Tapar ventilaciones en espacios con gas para que no entre aire.',
      'Cambiar ventanas en condominio sin revisar el reglamento de fachada.',
    ],
  }),
  d({
    id: 'mx-decor-mudanza-primeros-30-dias',
    title: 'Mudanza y primeros 30 días en la casa nueva',
    terms: ['mudanza', 'me mudo', 'primeros dias', 'casa nueva', 'recien mudado', 'checklist mudanza', 'que hago al mudarme', 'cambio de nombre servicios'],
    audience: 'BUY',
    country: 'MX',
    summary: 'Antes de mudarte: lo que ensucia y lo de seguridad. El primer mes: servicios a tu nombre, chapas, lo esencial funcionando. La decoración, poco a poco.',
    body: `Lo ideal es hacer antes de entrar todo lo que levanta polvo: pintura, pisos, arreglos de instalaciones. Vivir en obra cansa y encarece.

Antes: revisión con la casa vacía, arreglos de seguridad, limpieza profunda, cambio de chapas, medidas de cada espacio.

El día de la mudanza: una caja de primera noche (sábanas, toallas, cargadores, artículos de baño, medicinas, herramientas básicas). Etiqueta cada caja con el espacio de destino.

Primeras semanas: cambia los servicios a tu nombre, registra las lecturas de los medidores el día que entras, ubica llaves generales y centro de carga, pon detectores. En condominio, preséntate con la administración y pide el reglamento.

Primer mes: vive la casa antes de decorar; observa la luz y el uso. Mientras, toma fotos de cada espacio y prueba ideas en la IA de VARA.`,
    watchOut: [
      'Mudarse con la obra a medias.',
      'No registrar las lecturas de los medidores al entrar.',
    ],
  }),
  d({
    id: 'mx-decor-ia-vara-como-usarla',
    title: 'Cómo usar la IA de diseño de VARA para probar ideas antes de gastar',
    terms: ['ia de vara', 'como quedaria', 'visualizar', 'diseno con ia', 'probar ideas', 'transformar foto', 'generar transformacion', 'visualiza el potencial', 'simular remodelacion'],
    audience: 'BOTH',
    country: 'MX',
    summary: 'Subes una foto del espacio, eliges el tipo de cambio y escribes qué quieres ver. VARA edita tu misma foto y da recomendaciones con costo estimado.',
    body: `La herramienta edita tu propia foto para mostrar cómo podría verse. Está en dos lugares:

En la ficha de la propiedad, bloque «Visualizá el potencial» (también desde Mi Operación, pestaña Diseño, botón «Abrir diseño»). Subes la foto, eliges el «Tipo de cambio»: Automático, Pintar fachada, Renovar interior, Cocina, Baño, Jardín o Vaciar ambiente; escribes «Indicaciones» si quieres y tocas «Generar transformación». Tarda entre 20 y 60 segundos.

Si vendes, en el menú «Fotos y video» está «Fotos: recomendaciones y potencial»: usa las fotos de Mi propiedad, te dice qué mejorar en ellas (cantidad, espacios etiquetados, luz, tamaño) y en «¿Qué querés ver?» eliges Lo que más suma, Ambiente vacío, Interior renovado, Cocina, Baño, Jardín o Fachada. Cada pedido parte de la foto original.

Devuelve la imagen editada, el tipo de espacio, su estado y hasta seis recomendaciones con costo y semanas estimados por IA (hoy calculados para Argentina: en México no los uses como precio).

Pide un cambio por vez y concreto, prueba dos o tres alternativas y compara con la original. Usa fotos de día, horizontales, desde una esquina.`,
    watchOut: [
      'Muchos cambios en una sola indicación: resultado impreciso.',
      'Es una función en prueba: solo algunas cuentas y con límite diario.',
      'El costo estimado no está calibrado para México.',
    ],
  }),
  d({
    id: 'mx-decor-ia-vara-limites',
    title: 'Qué no hace la IA de diseño: límites de la visualización',
    terms: ['es real la imagen', 'limites de la ia', 'sirve como presupuesto', 'confiar en la ia', 'imagen generada', 'no es real', 'proyecto arquitectonico', 'cuanto cuesta de verdad'],
    audience: 'BOTH',
    country: 'MX',
    summary: 'Es una visualización orientativa: no es un proyecto, no es una cotización y no reemplaza a un profesional.',
    body: `No es un proyecto: no mide, no sabe si un muro es de carga ni si el cambio requiere licencia. Lo estructural y las instalaciones las decide un arquitecto, ingeniero o técnico.

No es una cotización: los costos que muestra son estimaciones de IA pensadas hoy para el mercado argentino; en México no sirven como referencia de precio. Los números reales salen de tus cotizaciones.

No es una inspección: ve una foto, no la casa; no detecta humedad oculta ni fallas de instalación.

Puede equivocarse o cambiar detalles que no pediste. Si no puede editar tu foto, muestra una referencia de estilo que no es tu propiedad, y lo avisa. Toda imagen sale marcada como «Imagen generada · visualización, no es el estado real»: si vendes, nunca la presentes como foto real.

Qué hacer hoy: usa la imagen para decidir una dirección y llévala a quien te cotice, con preguntas concretas.`,
    watchOut: [
      'Tomar el costo estimado como precio en México.',
      'Decidir tirar un muro porque en la imagen se veía bien.',
      'Publicar una imagen generada como si fuera real.',
    ],
  }),
  d({
    id: 'mx-decor-vender-despersonalizar',
    title: 'Preparar la casa para vender: despersonalizar y ordenar',
    terms: ['preparar para vender', 'despersonalizar', 'ordenar para vender', 'home staging', 'puesta en escena', 'vender mas rapido', 'vender mejor', 'fotos familiares'],
    audience: 'SELL',
    country: 'MX',
    summary: 'Quien compra tiene que imaginarse viviendo ahí. Guarda lo personal, reduce objetos a menos de la mitad y deja cada espacio con una función clara.',
    body: `Guarda fotos familiares, recuerdos, colecciones, imanes del refrigerador y lo que diga quién vive ahí. No es esconder la casa; es dejar lugar para que el otro se imagine.

Deja a la vista menos de la mitad de lo que hay: barras casi vacías, mesas con un solo objeto, clósets no saturados (los abren), nada en el piso. Lo que sobra va a cajas: igual tendrás que empacar.

Una función por espacio: si la tercera recámara es bodega, vuelve a mostrarla como recámara u oficina.

Esto ayuda a que la casa se vea más amplia y cuidada; no cambia sus metros ni oculta defectos.

Qué hacer hoy: prepara la sala, toma una foto antes y después, y si quieres verla sin muebles prueba «Ambiente vacío» en «Fotos y video».`,
    watchOut: [
      'Meter todo en un clóset que los compradores van a abrir.',
      'Tapar problemas reales con muebles o cuadros.',
    ],
  }),
  d({
    id: 'mx-decor-vender-reparaciones-chicas',
    title: 'Reparaciones pequeñas antes de vender: qué arreglar sí o sí',
    terms: ['arreglar antes de vender', 'reparaciones', 'llave que gotea', 'retocar pintura', 'humedad visible', 'focos fundidos', 'detalles', 'que arreglo para vender'],
    audience: 'SELL',
    country: 'MX',
    summary: 'Lo pequeño que se ve en una visita genera desconfianza sobre todo lo demás. Llaves, focos, chapas, pintura gastada y humedad visible se resuelven antes de mostrar.',
    body: `Lista básica: llaves que gotean, WC que tira agua, focos fundidos, chapas flojas, puertas y ventanas que rozan, contactos con tapas rotas, silicón negro en baño y cocina, zoclos despegados, hoyos de clavos.

Pintura: un repaso en tonos neutros y claros renueva mucho, sobre todo en muros marcados o colores muy personales.

Humedad visible: busca y resuelve la causa antes de pintar. Tapar humedad sin repararla se nota en la visita o en una inspección, rompe la confianza y puede traerte un reclamo después. Si ya la reparaste, muéstralo con el comprobante; si no, dilo.

Lo que va más allá (instalaciones, estructura, azotea) se evalúa con un profesional y se decide si conviene hacerlo o informarlo y reflejarlo en el precio.

Qué hacer hoy: recorre la casa como si fueras a comprarla y anota cada detalle; empieza por sala, cocina y baño.`,
    watchOut: [
      'Pintar sobre humedad sin reparar la causa: es ocultar un defecto.',
      'Arreglos de gas o electricidad hechos sin profesional.',
    ],
  }),
  d({
    id: 'mx-decor-vender-olores-mascotas',
    title: 'Olores, mascotas y humo: cómo neutralizarlos antes de mostrar',
    terms: ['olor', 'olor a humedad', 'mascotas', 'perro', 'gato', 'olor a cigarro', 'olor a comida', 'ventilar', 'olor a encierro'],
    audience: 'SELL',
    country: 'MX',
    summary: 'El olor es lo primero que se percibe y lo que más se recuerda. Se neutraliza con limpieza profunda y ventilación, no con aromatizantes fuertes.',
    body: `Pide a alguien de confianza que entre y te diga con sinceridad a qué huele la casa: quien vive ahí se acostumbra.

Humedad o encierro: ventila todos los días, limpia clósets y rincones, y repara la humedad que lo cause. Lava cortinas y tapetes. Mascotas: antes de cada visita retira platos, camas, juguetes y arenero; lava textiles; limpia con productos que quiten olor a orina. Mejor que la mascota no esté. Cigarro: impregna muros y textiles; lavar y repintar suele ser lo único que funciona. Comida: no cocines algo fuerte antes de una visita; basura afuera, coladeras limpias.

Aromatizantes fuertes: mejor no; hacen pensar que se tapa algo.

Qué hacer hoy: pide a alguien que no viva ahí que recorra la casa y te diga qué olores percibe.`,
    watchOut: [
      'Tapar olor a humedad con aromatizante.',
      'Coladeras con mal olor: puede faltar una trampa o haber una falla que revisar.',
    ],
  }),
  d({
    id: 'mx-decor-vender-primera-impresion',
    title: 'Primera impresión: fachada, banqueta, entrada y jardín',
    terms: ['fachada', 'frente de la casa', 'banqueta', 'entrada', 'jardin', 'primera impresion', 'pintar la fachada', 'puerta de entrada', 'cochera'],
    audience: 'SELL',
    country: 'MX',
    summary: 'La fachada es la portada del anuncio y lo primero que se ve en la visita. Limpieza, pasto cortado, puerta cuidada, número visible y luz en la entrada.',
    body: `Casa: banqueta barrida, pasto cortado, plantas podadas, nada acumulado en la cochera o el frente, puerta y portón limpios o pintados, herrería sin óxido, timbre que funcione, número visible y luz de entrada. Saca el coche para las fotos.

Departamento: cuida tu puerta, el tapete y lo que se ve al abrir; si el pasillo está descuidado, pide a la administración que lo atienda.

Jardín: que se vea cuidado; no hace falta paisajismo nuevo.

Con la IA de VARA, en «Fotos y video», elige la foto del frente y prueba «Fachada» o «Jardín», o escribe «quita el coche del frente». Sirve para decidir si conviene pintar; la imagen generada no reemplaza la foto real en el anuncio.

Qué hacer hoy: párate enfrente, toma una foto y anota todo lo que se vería descuidado.`,
    watchOut: [
      'Portada del anuncio de noche o con coches tapando el frente.',
      'Usar una fachada pintada por IA como si fuera real.',
      'En condominio, pintar la fachada sin acuerdo de la asamblea.',
    ],
  }),
  d({
    id: 'mx-decor-vender-amueblada-o-vacia',
    title: '¿Vendo la casa amueblada o vacía?',
    terms: ['amueblada', 'vacia', 'vender vacia', 'sacar los muebles', 'muebles para vender', 'ambiente vacio', 'vaciar ambiente', 'casa vacia'],
    audience: 'SELL',
    country: 'MX',
    summary: 'Vacía se ve más chica y fría; muy llena, más chica y desordenada. Suele funcionar dejar pocos muebles que muestren el uso de cada espacio.',
    body: `Vacía se ven pisos y muros, pero cuesta calcular tamaños y se notan más los defectos. Llena se ve habitada, pero los muebles de más achican.

Lo que suele funcionar: los muebles justos para mostrar la función (una cama con ropa de cama clara, un sillón y una mesa de centro, un comedor con sillas) y retirar lo que sobra o está muy gastado. Si ya te mudaste, unos pocos elementos (tapete, lámpara, planta, sillas) ayudan en las visitas.

En «Fotos y video», prueba la misma foto con «Ambiente vacío» y con «Interior renovado» y compara cuál muestra mejor el espacio. Si muestras una imagen vaciada, aclara que es ilustrativa.

Qué hacer hoy: decide en cada espacio qué muebles se quedan y cuáles salen antes de las fotos.`,
    watchOut: [
      'Espacios vacíos sin referencia de escala en las fotos.',
      'Mostrar espacios vaciados con IA sin aclarar que son ilustrativos.',
    ],
  }),
  d({
    id: 'mx-decor-vender-espacio-por-espacio',
    title: 'Puesta en escena por espacio: sala, cocina, recámaras, baño',
    terms: ['puesta en escena', 'preparar sala', 'preparar cocina', 'preparar recamara', 'preparar bano', 'balcon', 'terraza', 'como mostrar la casa', 'staging'],
    audience: 'SELL',
    country: 'MX',
    summary: 'Sala luminosa y ordenada, cocina despejada, recámaras con cama tendida y textiles claros, baño impecable, terraza con uso.',
    body: `Sala: cortinas abiertas, muebles que no tapen el paso a la ventana, pocos objetos, cojines neutros, una planta, cables ocultos.

Cocina: barra casi vacía, sin trapos colgando ni imanes en el refrigerador, estufa y horno limpios, fregadero vacío, luz encendida. Abren las alacenas: ordénalas.

Recámaras: cama tendida con ropa de cama clara y lisa, buró con una lámpara, clósets ordenados.

Baño: juntas limpias, toallas nuevas de un solo color, sin productos personales, tapa del WC abajo.

Balcón, terraza, cuarto de lavado, cochera: limpios, sin cosas acumuladas; un par de sillas muestran que se usan.

Prueba antes de mover muebles en «Fotos y video», por ejemplo «Interior renovado» con «sala con menos muebles y textiles claros».

Qué hacer hoy: prepara un espacio por día y toma su foto ese mismo día con luz natural.`,
    watchOut: [
      'Baño con productos personales a la vista.',
      'Clósets saturados: el comprador lee que falta guardado.',
      'Terraza usada como bodega.',
    ],
  }),
  d({
    id: 'mx-decor-vender-fotos-anuncio',
    title: 'Cómo tomar buenas fotos del anuncio con tu celular',
    terms: ['fotos del anuncio', 'tomar fotos', 'fotos con celular', 'foto de portada', 'fotos oscuras', 'fotos horizontales', 'mejores fotos', 'fotografia inmobiliaria'],
    audience: 'SELL',
    country: 'MX',
    summary: 'De día, con luces encendidas y cortinas abiertas, en horizontal, desde una esquina, a la altura del pecho y con el espacio ordenado.',
    body: `Antes: ordena y limpia, abre cortinas, enciende todas las luces, baja la tapa del WC, retira coches y mascotas del cuadro.

Cómo: siempre en horizontal; desde una esquina o la puerta para ver dos o tres muros; celular a la altura del pecho y derecho; sin zoom; gran angular con moderación para no deformar. Evita el sol de frente.

Cuándo: de día, en la hora en que cada espacio tiene mejor luz.

Qué fotos: fachada, sala, cocina, cada recámara, baño y lo que suma (terraza, jardín, vista, cochera). Etiqueta cada foto en Mi propiedad.

En «Fotos y video», VARA mide tus fotos y te avisa si faltan espacios clave, si alguna está oscura, con poca resolución o vertical. Desde ahí también puedes armar el recorrido en video.

Qué hacer hoy: toma la foto de portada un día soleado, súbela a Mi propiedad y revisa las recomendaciones.`,
    watchOut: [
      'Fotos verticales: se recortan.',
      'Gran angular exagerado: decepciona en la visita.',
    ],
  }),
  d({
    id: 'mx-decor-vender-remodelaciones-grandes',
    title: '¿Conviene una remodelación grande antes de vender?',
    terms: ['remodelar antes de vender', 'remodelar para vender', 'vale la pena remodelar', 'invertir antes de vender', 'recupero la inversion', 'renovar cocina para vender', 'obra grande'],
    audience: 'SELL',
    country: 'MX',
    summary: 'Las remodelaciones grandes rara vez se recuperan completas y retrasan la venta. Suele convenir reparar, limpiar, pintar y mostrar el potencial con honestidad.',
    body: `Una remodelación grande cuesta, tarda, trae imprevistos y quizá el comprador quiere hacerla a su gusto. Muchas veces no se recupera lo invertido.

Suele convenir: reparar lo roto, resolver humedad, pintar en tonos neutros, cambiar detalles gastados, limpieza profunda, orden y buenas fotos.

Puede convenir algo más si hay un problema que asusta a los compradores o complica un crédito (instalación peligrosa, humedad importante, obra sin terminar). Consúltalo con un profesional y compáralo con propiedades similares en la estrategia de precio de VARA.

No suele convenir: cambiar la distribución, ampliar o rehacer cocina y baño con gustos muy personales.

Para decidir, en «Fotos y video» prueba «Lo que más suma» en cada espacio: ves cómo podría quedar y una lista de mejoras. Usa la lista para separar lo barato que cambia mucho de lo caro que cambia poco; el costo que muestra no sirve como precio en México, así que pide cotizaciones.`,
    watchOut: [
      'Salir a vender con la obra a medias.',
      'Acabados muy personales que el comprador querrá cambiar.',
    ],
  }),
  d({
    id: 'mx-decor-vender-imagenes-ia-en-anuncio',
    title: 'Imágenes editadas con IA en el anuncio: qué se puede mostrar',
    terms: ['imagen con ia en el anuncio', 'publicar foto editada', 'foto retocada', 'publicidad enganosa', 'anuncio con ia', 'imagen ilustrativa', 'profeco', 'mostrar renovado'],
    audience: 'SELL',
    country: 'MX',
    summary: 'Una imagen editada con IA puede mostrar el potencial, siempre aclarando que es ilustrativa. Presentarla como real puede ser engañoso y traerte reclamos.',
    body: `Usar la IA de VARA para ayudar al comprador a imaginar está bien; presentar la imagen como si fuera la propiedad real, no.

Si las fotos muestran algo que no existe, en la visita el comprador se siente engañado y se pierde la confianza. Además, según el caso, puede considerarse publicidad engañosa conforme a la Ley Federal de Protección al Consumidor, y ocultar defectos puede generar reclamos después de la venta. Cómo aplica a tu caso lo confirma un abogado.

Cómo hacerlo bien: publica siempre las fotos reales como base; si agregas una imagen generada, que vaya aparte, con una leyenda clara como «imagen ilustrativa generada con IA, no es el estado actual», junto a la foto real del mismo espacio. VARA ya marca cada imagen con «Imagen generada · visualización, no es el estado real»: no recortes esa marca.

Nunca uses la IA para borrar defectos, cambiar la vista, agrandar espacios o mostrar mejoras que no se harán.`,
    watchOut: [
      'Imagen generada como portada sin aclaración.',
      'Usar la IA para tapar humedad, grietas o cosas rotas.',
      'Recortar la marca de «Imagen generada» antes de publicar.',
    ],
    confidence: 'media',
    confirmWith: ['abogado'],
    sources: ['Ley Federal de Protección al Consumidor'],
    reviewed: '2026-12-02',
  }),
  d({
    id: 'mx-decor-vender-mostrar-potencial',
    title: 'Cómo mostrar el potencial de la propiedad con honestidad',
    terms: ['mostrar potencial', 'casa para remodelar', 'necesita arreglos', 'casa vieja', 'para remodelar', 'potencial', 'como vender una casa vieja', 'casa a reparar'],
    audience: 'SELL',
    country: 'MX',
    summary: 'Una casa para remodelar se vende mostrando lo que es y lo que podría ser: fotos reales, defectos dichos y una visualización aclarada como ilustrativa.',
    body: `Disimular los arreglos pendientes suele salir mal: el comprador lo descubre y desconfía de todo. Mejor mostrar la casa como es y ayudar a ver lo que podría ser.

Di con claridad el estado real (qué funciona, qué hay que arreglar, qué arreglaste y con qué comprobante) y lo bueno que no cambia: ubicación, luz, orientación, metros, distribución.

Con la IA de VARA, en «Fotos y video», elige la foto real de un espacio y prueba «Interior renovado», «Cocina», «Baño» o «Ambiente vacío». Publica una o dos imágenes junto a la foto real, aclarando que son ilustrativas, o muéstralas en el celular durante la visita.

No prometas cambios estructurales (tirar muros, ampliar): eso lo confirma un arquitecto o ingeniero.

Qué hacer hoy: escribe tres líneas honestas sobre el estado de la casa y genera una visualización del espacio con más potencial.`,
    watchOut: [
      'Prometer que «se puede tirar ese muro» sin un profesional.',
      'Mostrar solo imágenes renovadas y ninguna foto real.',
    ],
  }),
  d({
    id: 'mx-decor-vender-visitas',
    title: 'Preparar la casa para cada visita y generar confianza',
    terms: ['preparar la visita', 'antes de la visita', 'mostrar la casa', 'horario de visita', 'confianza del comprador', 'recorrido', 'visita del comprador', 'luz para la visita'],
    audience: 'SELL',
    country: 'MX',
    summary: 'Visitas en el horario de mejor luz, casa ventilada, luces encendidas y tú con la información a mano. La confianza viene de la claridad.',
    body: `Horario: propone visitas cuando la casa tiene su mejor luz natural.

Antes de cada visita: ventilar, encender luces, abrir cortinas, camas tendidas, barras vacías, basura afuera, baño impecable, temperatura agradable, mascotas fuera. Guarda objetos de valor, documentos y medicinas.

Recorrido: empieza por la entrada y el espacio más bonito y deja que el comprador mire tranquilo, abra clósets y llaves.

Qué da confianza: tener a mano la información (cuotas de mantenimiento, predial, antigüedad, arreglos hechos y comprobantes), contestar con claridad y decir lo que no funciona antes de que lo descubran.

En VARA, en «Visitas», gestionas las solicitudes de los interesados.

Qué hacer hoy: arma una carpeta con los datos que siempre preguntan y elige los dos horarios de mejor luz.`,
    watchOut: [
      'Visitas de noche en una casa que de día luce.',
      'No saber responder sobre cuotas o estado de la casa.',
      'Documentos u objetos de valor a la vista.',
    ],
  }),
]

export const DECOR_KNOWLEDGE: KnowledgeEntry[] = [...AR, ...MX]
