/**
 * «Todo lo que VARA hace por vos»: las funciones que se muestran en Inicio.
 * Las cifras salen de la base de conocimiento; tests/varaFunctions.test.ts las compara con ella.
 * Los casos reales son pocos (knowledge/casesAr.ts): no anunciar experiencias de negociación como volumen.
 */
export interface VaraFunction { title: string; what: string; gain: string; href: string; image: string }

export const VARA_FUNCTIONS: VaraFunction[] = [
  { title: 'Analizar un aviso', what: 'Pegas el aviso y ves el costo total estimado y el precio frente a avisos parecidos.', gain: 'Sabes cuánta plata necesitas antes de ofertar.', href: '/analizar', image: '/marketing/funciones/analizar.jpg' },
  { title: 'Comparar propiedades', what: 'Pone hasta 3 propiedades lado a lado según lo que más te importa.', gain: 'Eliges con criterio propio, no a ojo.', href: '/comparar', image: '/marketing/funciones/comparar.jpg' },
  { title: 'Preguntas para el vendedor', what: 'Te arma lo que conviene preguntar antes de entregar dinero.', gain: 'Detectas problemas antes de señar.', href: '/analizar', image: '/marketing/funciones/preguntas.jpg' },
  { title: 'Costos y dinero', what: 'Estima impuestos y gastos según tu provincia o estado.', gain: 'Evitas sorpresas al firmar.', href: '/dinero', image: '/marketing/funciones/dinero.jpg' },
  { title: 'Negociar', what: 'Ordena ofertas y contraofertas y te ayuda a preparar cada conversación.', gain: 'Llegas con argumentos y sin apuro.', href: '/negociacion', image: '/marketing/funciones/negociar.jpg' },
  { title: 'Checklist de visita', what: 'Una lista de qué mirar y qué preguntar en cada visita.', gain: 'No te olvidas de nada importante.', href: '/visitas', image: '/marketing/funciones/checklist.jpg' },
  { title: 'Consulta para tu escribano o notario', what: 'Junta lo que ya se detectó en un mensaje listo para enviar.', gain: 'Aprovechas mejor la consulta profesional.', href: '/profesionales', image: '/marketing/funciones/escribano.jpg' },
  { title: 'Publicar tu propiedad', what: 'Te guía para preparar, revisar y publicar tu aviso.', gain: 'Vendes sin perder el control de tu publicación.', href: '/publicar', image: '/marketing/funciones/publicar.jpg' },
  { title: 'VARA Visit', what: 'Una persona verificada te acompaña o muestra tu propiedad.', gain: 'Tienes ayuda presencial solo cuando la necesitas.', href: '/vara-visit', image: '/marketing/funciones/visit.jpg' },
]

export const VARA_CONTENT = {
  AR: { total: 145, risk: 67, architect: 35, decor: 29, process: 14, laws: 15, lawExamples: 'Código Civil y Comercial, Ley 17.801 del Registro de la Propiedad y Ley 24.240 de defensa del consumidor' },
  MX: { total: 131, risk: 53, architect: 36, decor: 29, process: 13, laws: 15, lawExamples: 'Código Civil Federal, Ley Federal de Protección al Consumidor y NOM-247-SE-2021' },
} as const
