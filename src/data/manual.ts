/**
 * Contenido del manual «Cómo usar VARA» que no son las guías paso a paso:
 * los beneficios y el catálogo de TODAS las funciones que un cliente puede usar hoy.
 * Fuente: inventario de rutas y menús hecho por Codex sobre el código (24/11/2026),
 * revisado por Claude. Lo que está apagado o es experimental no entra.
 * Si cambia una función o un nombre de menú, se cambia aquí (lo usan la web y el PDF).
 */

export type Requisito = 'gratis' | 'cuenta' | 'beta'

export const REQUISITO_TEXTO: Record<Requisito, string> = {
  gratis: 'Gratis, sin cuenta',
  cuenta: 'Con tu cuenta',
  beta: 'En prueba, por invitación',
}

export interface Funcion {
  nombre: string
  /** Para qué te sirve: el beneficio, en una frase simple. */
  beneficio: string
  /** Cómo se usa, con los nombres reales de botones entre «». */
  uso: string
  /** Dónde está, como lo ve la persona en la pantalla. */
  donde: string
  requisito: Requisito
}

export interface GrupoFunciones { id: string; titulo: string; intro: string; funciones: Funcion[] }

export const BENEFICIOS: { titulo: string; texto: string; emoji: string }[] = [
  { emoji: '💰', titulo: 'Sin comisión inmobiliaria', texto: 'Compras o vendes directo con el dueño o el comprador. VARA no cobra un porcentaje de la propiedad: analizar un aviso es gratis y para seguir tu operación hay planes mensuales.' },
  { emoji: '🧾', titulo: 'Ves cuánto te puede salir', texto: 'No solo el precio: una estimación de impuestos, honorarios del escribano y trámites, cada uno con su fuente, antes de comprometerte. Los montos finales los confirma el escribano.' },
  { emoji: '⚖️', titulo: 'Sabes si el precio está alto o bajo', texto: 'VARA compara la propiedad con avisos parecidos de la zona y te muestra dónde cae el precio. Te sirve para negociar.' },
  { emoji: '❓', titulo: 'Sabes qué preguntar antes de entregar dinero', texto: 'Te arma las preguntas para el vendedor y la consulta para el escribano, listas para mandar por WhatsApp.' },
  { emoji: '✍️', titulo: 'Con tu escribano', texto: 'Llegas con las preguntas claras. Puedes ir con el tuyo o pedirle a VARA que te recomiende uno. El escribano revisa los papeles y firma: VARA no lo reemplaza.' },
  { emoji: '🗂️', titulo: 'Todo ordenado en un solo lugar', texto: 'Tareas, papeles, ofertas, visitas y dinero de tu operación, con lo que sigue siempre a la vista. Menos nervios, menos olvidos.' },
]

export const FUNCIONES: GrupoFunciones[] = [
  {
    id: 'f-comprar',
    titulo: 'Para comprar',
    intro: 'En el menú de la izquierda, con «Comprando» elegido, dentro de «Herramientas de compra». «Propiedades» está arriba, en el menú principal.',
    funciones: [
      { nombre: 'Analizar propiedad', beneficio: 'Saber en un minuto cuánto te sale una propiedad, si el precio está bien y qué preguntar.', uso: 'Pega el enlace del anuncio y selecciona «Ver cuánto cuesta». Si no se puede leer, usa «Pegar el texto» o «Cargar a mano».', donde: 'Página de inicio, o «Analizar propiedad» en el menú.', requisito: 'gratis' },
      { nombre: 'Mi búsqueda', beneficio: 'Anotar qué buscas (zona, presupuesto, dormitorios, lo imprescindible) para tenerlo claro al mirar y comparar.', uso: 'Completa zona, tipo, presupuesto y dormitorios, y toca «Guardar». Queda guardado en tu dispositivo.', donde: '«Mi búsqueda» en el menú.', requisito: 'gratis' },
      { nombre: 'Propiedades', beneficio: 'Tener todas las propiedades que estás mirando en una lista, sin perderlas.', uso: 'Toca «Sumar», pega el enlace o el texto del aviso y confirma. En cada una puedes marcar «Me interesa», «Ya la vi» o «Descartar».', donde: '«Propiedades» en el menú.', requisito: 'gratis' },
      { nombre: 'Comparar', beneficio: 'Ver dos o más propiedades lado a lado según lo que más te importa, para decidir sin dudas.', uso: 'Elige las propiedades que quieres comparar y míralas lado a lado. Lo que más te importa lo ajustas en «Criterios y pesos», dentro de «Propiedades».', donde: '«Comparar» en el menú.', requisito: 'gratis' },
      { nombre: 'Checklist de visita', beneficio: 'No olvidarte de nada cuando vas a ver una propiedad.', uso: 'Marca lo que revisaste (exterior, interior, entorno y papeles) y agrega notas. El «Score de visita» es el porcentaje de cosas que ya revisaste.', donde: '«Checklist de visita» en el menú.', requisito: 'gratis' },
      { nombre: 'Visitas agendadas', beneficio: 'Seguir las visitas que pediste con VARA Visit y contar cómo te fue.', uso: 'Abre una visita para ver el detalle, dejar una reseña o «Reportar un problema».', donde: '«Visitas agendadas» en el menú.', requisito: 'cuenta' },
      { nombre: 'Financiamiento', beneficio: 'Entender cómo podrías pagar la compra si necesitas un crédito.', uso: 'En «Dinero», abre la pestaña «Financiamiento» y completa tus datos.', donde: '«Dinero» en el menú.', requisito: 'cuenta' },
    ],
  },
  {
    id: 'f-vender',
    titulo: 'Para vender',
    intro: 'En el menú de la izquierda, con «Vendiendo» elegido, dentro de «Herramientas de venta». «Mi propiedad» está arriba, en el menú principal.',
    funciones: [
      { nombre: 'Papeles de la venta', beneficio: 'Tener los papeles listos antes de publicar, para que no se caiga la venta cuando aparece el comprador.', uso: 'Toca «Empezar una venta» y marca cada papel que ya tienes.', donde: '«Papeles de la venta» en el menú.', requisito: 'cuenta' },
      { nombre: 'Mi propiedad (armar el aviso)', beneficio: 'Un aviso completo y prolijo, sin depender de una inmobiliaria.', uso: 'Sigue los pasos «Preparación», «Revisión» y «Publicación». Eliges Zonaprop, Argenprop o MercadoLibre: VARA copia el texto y abre el portal.', donde: '«Mi propiedad» en el menú.', requisito: 'gratis' },
      { nombre: 'Precio', beneficio: 'Un punto de partida para el precio de publicación, y seguir consultas, visitas y ofertas.', uso: 'Carga la superficie, el precio que quieres y los datos de la propiedad; mira la estrategia sugerida.', donde: '«Precio» en el menú.', requisito: 'cuenta' },
      { nombre: 'Ficha para interesados', beneficio: 'Una ficha linda de tu propiedad para mandar o imprimir.', uso: 'Completa los datos que falten y toca «Guardar como PDF».', donde: 'En «Fotos y video», toca «Ficha para interesados».', requisito: 'gratis' },
      { nombre: 'Video con tus fotos', beneficio: 'Un video simple de tu propiedad para compartir, hecho con tus fotos.', uso: 'Sube las fotos, ordénalas, elige la música, toca «Armar recorrido» y después «Descargar».', donde: '«Fotos y video» en el menú.', requisito: 'gratis' },
      { nombre: 'Interesados', beneficio: 'Anotar a cada persona que consulta y en qué etapa está, para no perder a nadie.', uso: 'Toca «Agregar», carga nombre, de dónde vino y una nota, y cambia su estado a medida que avanza.', donde: '«Interesados» en el menú.', requisito: 'cuenta' },
      { nombre: 'Visitas', beneficio: 'Ordenar los pedidos de visita a tu propiedad.', uso: 'Abre cada pedido y elige «Confirmar», «Rechazar» o «Realizada».', donde: '«Visitas» en el menú.', requisito: 'cuenta' },
      { nombre: 'Ofertas', beneficio: 'Comparar las ofertas que recibes por precio y condiciones, y elegir la mejor.', uso: 'Selecciona las ofertas y abre la «Comparativa de ofertas». Puedes dejar tus notas.', donde: '«Ofertas» en el menú.', requisito: 'cuenta' },
    ],
  },
  {
    id: 'f-ambos',
    titulo: 'Para comprar y para vender',
    intro: 'Están en el menú principal y en «Más».',
    funciones: [
      { nombre: 'Inicio', beneficio: 'Ver de un vistazo cómo va tu operación y qué conviene hacer ahora.', uso: 'Selecciona el botón de la próxima acción. Si tienes dudas, selecciona «Explícamelo con claridad».', donde: '«Inicio» en el menú.', requisito: 'cuenta' },
      { nombre: 'Qué hago ahora', beneficio: 'Tus próximos pasos ordenados, para no olvidarte de nada.', uso: 'Abre una acción y sigue su botón.', donde: '«Qué hago ahora» en el menú.', requisito: 'cuenta' },
      { nombre: 'Mi compra / Mi venta', beneficio: 'Toda tu operación en un lugar: tareas, riesgos, documentos, ofertas, costos, historial y quién participa.', uso: 'Usa las pestañas: «Tareas» (qué falta hacer), «Riesgos», «Documentos», «Ofertas», «Costos», «Qué pasó» (historial), «Timeline» (fechas) y «Equipo» (quién participa).', donde: '«Mi compra» o «Mi venta» en el menú.', requisito: 'cuenta' },
      { nombre: 'Documentos', beneficio: 'Saber qué papeles tienes, cuáles faltan y a quién pedírselos.', uso: 'Abre «Documentos» y revisa el estado de cada uno.', donde: '«Documentos» en el menú.', requisito: 'cuenta' },
      { nombre: 'Dinero', beneficio: 'Saber cuánto vas a pagar (si compras) o qué gastos te tocan (si vendes).', uso: 'Pon el valor de la propiedad y elige la provincia o el estado. Si compras, tienes las pestañas «Costos» y «Financiamiento»; si vendes, «Costos» y «Precio de venta». Los montos son estimados: los confirma el escribano.', donde: '«Dinero» en el menú.', requisito: 'cuenta' },
      { nombre: 'Riesgos', beneficio: 'Ver a tiempo lo que podría demorar o encarecer la operación.', uso: 'Lee cada riesgo y lo que conviene hacer.', donde: '«Riesgos» en el menú.', requisito: 'cuenta' },
      { nombre: 'Escribanos y profesionales', beneficio: 'Tener a mano a tu escribano (o notario) y otros profesionales, o pedirle uno a VARA.', uso: 'Toca «Agregar» y carga nombre y contacto, o «Pedirle un escribano a VARA».', donde: '«Escribanos y profesionales» en el menú.', requisito: 'cuenta' },
      { nombre: 'VARA Visit', beneficio: 'Que alguien con experiencia te acompañe a visitar o muestre tu propiedad.', uso: 'Toca «Pedir una visita», elige qué necesitas, zona, día y hora. Ves el precio antes de confirmar.', donde: '«VARA Visit» en «Más».', requisito: 'cuenta' },
      { nombre: 'Ayuda (guía)', beneficio: 'Entender qué significa cada paso de la compra o la venta, en palabras simples.', uso: 'Busca un tema y abre la explicación.', donde: '«Ayuda», en «Más».', requisito: 'gratis' },
      { nombre: 'País y alertas', beneficio: 'Usar VARA con las reglas de tu país (Argentina o México).', uso: 'Elige el país y confirma.', donde: '«País y alertas» en «Más».', requisito: 'cuenta' },
      { nombre: 'Compartidas conmigo', beneficio: 'Ver una operación que otra persona compartió contigo (por ejemplo, tu pareja).', uso: 'Abre la operación de la lista. Si te llegó un enlace de invitación, ábrelo y acepta.', donde: '«Compartidas conmigo» en «Más».', requisito: 'beta' },
    ],
  },
  {
    id: 'f-ia',
    titulo: 'Con inteligencia artificial (en prueba)',
    intro: 'Funciones nuevas que estamos probando con un grupo de usuarios invitados. Pueden cambiar.',
    funciones: [
      { nombre: 'Asistente VARA', beneficio: 'Preguntar cualquier duda de tu operación (costos, plazos, papeles) y recibir una respuesta clara.', uso: 'Escribe tu pregunta y envíala; también puedes escuchar la respuesta.', donde: '«Asistente» en «Más», o el botón fijo «VARA AI» al pie del menú de la izquierda.', requisito: 'beta' },
      { nombre: 'Ayuda para negociar', beneficio: 'Preparar tu oferta o contraoferta con una estrategia, sin el conflicto de interés de una inmobiliaria.', uso: 'Carga tu objetivo y la posición de la otra parte, y mira la estrategia y la próxima jugada sugeridas.', donde: '«Negociación» en «Mi compra» o «Mi venta».', requisito: 'beta' },
      { nombre: 'Texto del aviso', beneficio: 'Un título y una descripción que venden mejor tu propiedad.', uso: 'Completa los datos de tu propiedad y pide el texto sugerido.', donde: '«Mi propiedad» en el menú.', requisito: 'beta' },
      { nombre: 'Revisar publicación', beneficio: 'Saber qué le falta a un aviso que ya publicaste para atraer más interesados.', uso: 'Pega el enlace o el texto de tu aviso y toca «Revisar».', donde: '«Publicación» en el menú (vendiendo).', requisito: 'beta' },
      { nombre: 'Fotos que venden', beneficio: 'Ver cómo quedaría un ambiente pintado, renovado o vacío.', uso: 'Elige una foto, cuenta qué quieres cambiar y toca «Pedir».', donde: '«Fotos y video» en el menú.', requisito: 'beta' },
    ],
  },
]

/** Artículos por problema (solución de problemas): qué pasa, por qué y cómo se arregla. */
export interface Problema { id: string; titulo: string; porQue: string; solucion: string[]; link?: { href: string; label: string } }

export const PROBLEMAS: Problema[] = [
  { id: 'no-lee-aviso', titulo: 'VARA no puede leer mi aviso', porQue: 'Algunos portales no dejan que otras páginas lean sus avisos.', solucion: ['Toca «Pegar el texto»: copia todo el texto del aviso y pégalo.', 'O toca «Cargar a mano» y escribe el precio y los metros.', 'Revisa los datos extraídos antes de seguir.'], link: { href: '/analizar', label: 'Ir a analizar' } },
  { id: 'no-tengo-link', titulo: 'No sé copiar el enlace (o no lo tengo)', porQue: 'En el celular el enlace está escondido en el botón «Compartir».', solucion: ['Abre el aviso y toca «Compartir» (flechita o tres puntitos unidos).', 'Toca «Copiar enlace».', 'Si no lo encuentras, usa «Pegar el texto» o «Cargar a mano».'], link: { href: '/como-usar#link', label: 'Ver cómo copiar un enlace' } },
  { id: 'sin-precio', titulo: 'El análisis dice «Sin precio publicado»', porQue: 'El aviso no trae el precio o VARA no lo pudo leer.', solucion: ['Baja hasta la parte donde VARA dice qué datos le faltan.', 'En «Precio», toca «Lo sé» y escríbelo.', 'El análisis se recalcula solo.'] },
  { id: 'sin-base', titulo: 'Dice «Todavía no tengo base para opinar»', porQue: 'Faltan avisos parecidos de la zona para comparar el precio. VARA necesita al menos 3.', solucion: ['Busca 2 o 3 avisos parecidos que hayas visto (misma zona, tamaño parecido).', 'Súmalos en «Sumar un aviso parecido», al final de la evidencia.', 'El rango aparece cuando hay al menos tres avisos que cumplen los criterios de comparación.'] },
  { id: 'no-encuentro-operacion', titulo: 'No encuentro mi operación', porQue: 'Si la creaste sin cuenta, queda guardada solo en ese navegador y ese dispositivo.', solucion: ['Toca «Mi compra» o «Mi venta» en el menú de la izquierda (en el celular, abajo).', 'Si cambiaste de celular o de navegador, entra con tu cuenta.', 'Para guardar futuras operaciones en tu cuenta, crea una cuenta: en «Inicio», arriba, toca «Crear cuenta» (donde dice «Guarda tu operación»).'] },
  { id: 'mail-cuenta', titulo: 'No me llegó el correo electrónico para confirmar mi cuenta', porQue: 'A veces el correo electrónico cae en «Spam» o «Promociones», o tarda unos minutos.', solucion: ['Revisa las carpetas «Spam» y «Promociones» de tu correo.', 'Si no está, vuelve a «Entrar» y prueba de nuevo.', 'Si te olvidaste la contraseña, toca «Me olvidé la contraseña» y te mandamos un enlace.'], link: { href: '/login', label: 'Ir a Entrar' } },
  { id: 'costo-distinto', titulo: 'Los gastos no coinciden con lo que me dijo el escribano', porQue: 'VARA estima los gastos con reglas y tasas públicas; el escribano los calcula con los datos exactos de tu operación (valuación, exenciones, honorarios pactados).', solucion: ['Vale lo que calcula el escribano.', 'Usa el detalle de VARA para preguntarle cada rubro: así entiendes la diferencia.', 'Cada gasto tiene su fuente en «¿Cuánta dinero podrías necesitar?».'] },
  { id: 'sin-acompanante', titulo: 'No hay acompañantes de VARA Visit en mi zona', porQue: 'VARA Visit está empezando y todavía no cubre todas las zonas.', solucion: ['En VARA Visit toca «Pedir una visita» y elige tu zona. Si no hay acompañantes, vas a ver «Avisame cuando haya cobertura aquí»: tócalo (necesitas tu cuenta).', 'Mientras tanto, usa el «Checklist de visita» para no olvidarte de nada.'], link: { href: '/vara-visit', label: 'Ir a VARA Visit' } },
  { id: 'mexico', titulo: 'Estoy en México y veo palabras de Argentina', porQue: 'VARA usa las palabras del país de tu operación o de tu aviso.', solucion: ['En «Más», abre «País y alertas» y elige México.', 'Los análisis de avisos de México ya usan notario, apartado y mantenimiento.', 'Si ves algo raro, cuéntanos en «Habla con una persona».'] },
  { id: 'perdi-datos', titulo: 'Se borró lo que había cargado', porQue: 'Sin cuenta, VARA guarda todo en tu navegador. Si borraste los datos del navegador, usaste una ventana privada o cambiaste de dispositivo, no está.', solucion: ['Crea una cuenta para guardar tu operación en la nube.', 'Si ya tenías cuenta, entra con el mismo correo electrónico.'] },
  { id: 'persona', titulo: 'Quiero que me ayude una persona', porQue: 'A veces es más fácil preguntarle a alguien.', solucion: ['En la página de inicio, completa «Habla con una persona». Te respondemos por correo electrónico.', 'Si necesitas escribano, toca «Pedirle un escribano a VARA» al final de tu análisis.'], link: { href: '/#contacto', label: 'Habla con una persona' } },
]
