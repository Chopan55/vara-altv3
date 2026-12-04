/** Textos de pantalla fijos: el servidor sólo acepta exactamente estos (nunca texto libre del navegador). */
export const GENERIC_CONTEXT = 'El usuario está navegando VARA.'
export const OPERATION_CONTEXT = 'El usuario está viendo el detalle de su operación.'

export const PAGE_CONTEXT: Record<string, string> = {
  '/dashboard': 'El usuario está en su panel de inicio viendo sus operaciones activas.',
  '/costos': 'El usuario está calculando costos de escrituración y gastos de compraventa.',
  '/dinero': 'El usuario está revisando sus costos y presupuesto para avanzar con la operación.',
  '/propiedades': 'El usuario está gestionando sus propiedades importadas.',
  '/propiedades/': 'El usuario está viendo el detalle de una propiedad guardada.',
  '/visitas': 'El usuario está usando el checklist de visita de propiedades.',
  '/visitas-vendedor': 'El usuario está gestionando solicitudes de visita de una propiedad publicada.',
  '/publicar': 'El usuario está cargando o preparando la publicación de su propiedad.',
  '/ofertas': 'El usuario está revisando ofertas recibidas sobre su propiedad.',
  '/vara-labs': 'El usuario está en VARA Labs explorando herramientas de negociación.',
  '/labs': 'El usuario está viendo las herramientas disponibles de VARA Labs.',
  '/negociacion': 'El usuario está en el módulo de negociación inteligente.',
  '/negociacion/cadena': 'El usuario está revisando la cadena de mensajes de una negociación.',
  '/acciones': 'El usuario está en el centro de acciones viendo todas sus tareas pendientes urgentes.',
  '/alertas': 'El usuario está revisando alertas y riesgos de sus operaciones.',
  '/estado-operacion': 'El usuario está consultando el estado general de su operación.',
  '/preparar-venta': 'El usuario está preparando los pasos y documentos para vender.',
  '/precio-venta': 'El usuario está trabajando en la estrategia de precio de venta.',
  '/mi-busqueda': 'El usuario está definiendo qué propiedad y condiciones está buscando.',
  '/comparar': 'El usuario está comparando propiedades para decidir cuál revisar primero.',
  '/profesionales': 'El usuario está buscando profesionales disponibles dentro de VARA.',
  '/configuracion': 'El usuario está ajustando sus preferencias de cuenta en VARA.',
  '/recorrido-ia': 'El usuario está siguiendo el recorrido guiado de VARA para preparar una publicación.',
}

export function getPageContext(pathname: string): string {
  const match = Object.entries(PAGE_CONTEXT)
    .filter(([prefix]) => pathname === prefix || pathname.startsWith(prefix + '/') || (prefix.endsWith('/') && pathname.startsWith(prefix)))
    .sort(([a], [b]) => b.length - a.length)[0]
  if (match) return match[1]
  if (pathname.startsWith('/operacion/')) {
    return OPERATION_CONTEXT
  }
  return GENERIC_CONTEXT
}


export const ALLOWED_PAGE_CONTEXTS: ReadonlySet<string> = new Set([...Object.values(PAGE_CONTEXT), GENERIC_CONTEXT, OPERATION_CONTEXT])
