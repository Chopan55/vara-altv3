/**
 * Dirección oficial de VARA. Todo lo que se publica para buscadores y redes
 * (canonical, sitemap, robots, imagen para compartir) usa esta.
 */
export const SITE_URL = 'https://itsvara.com'
export const SITE_HOST = 'itsvara.com'

/**
 * Direcciones viejas de Vercel que todavía muestran la web de producción.
 * Se redirigen (308) a itsvara.com para no tener contenido duplicado.
 * Solo estas, exactas: los previews de Vercel (vara-ar-git-…, vara-ar-<hash>…) NO se tocan.
 */
export const LEGACY_HOSTS = new Set(['vara-ar.vercel.app', 'vara-altv3-woad.vercel.app'])

/**
 * Si el pedido llegó por una dirección vieja, devuelve a dónde redirigirlo; si no, null.
 * /api/ queda afuera a propósito: los crons de Vercel y llamadas de terceros
 * (por ejemplo MercadoLibre) pueden seguir usando la dirección vieja sin romperse.
 */
export function legacyRedirectTarget(host: string | null | undefined, pathname: string, search: string): string | null {
  const h = (host ?? '').toLowerCase().split(':')[0]
  if (!LEGACY_HOSTS.has(h)) return null
  if (pathname === '/api' || pathname.startsWith('/api/')) return null
  return `${SITE_URL}${pathname}${search}`
}

/** Páginas públicas que tiene sentido que Google indexe (todas visibles sin cuenta). */
export const SITEMAP_PATHS = [
  '/',
  '/analizar',
  '/como-usar',
  '/guia',
  '/planes',
  '/vara-por-dentro',
  '/vara-visit',
  '/vara-visit/partners',
  '/vara-visit/postular',
  '/calidad',
  '/seguridad',
  '/privacidad',
  '/terminos',
  '/cookies',
] as const
