/** Rutas de marketing, documentación y entrada que no exponen datos de cuenta. */
const PUBLIC_EXACT = new Set([
  '/',
  '/login',
  '/onboarding',
  '/analizar',
  '/como-usar',
  '/guia',
  '/compartido',
  '/labs',
  '/planes',
  '/vara-por-dentro',
  '/vara-visit',
  '/calidad',
  '/terminos',
  '/privacidad',
  '/seguridad',
  '/cookies',
  '/preguntas-frecuentes',
  '/guias',
  '/ar',
  '/mx',
  '/vara-visit/partners',
  '/vara-visit/postular',
  '/partner/entrar',
  '/admin/entrar',
  '/auth/callback',
  '/auth/nueva-clave',
])

/**
 * Archivos para buscadores, IA y redes: sin esto el filtro los mandaba al login
 * (robots.txt, sitemap.xml y llms.txt devolvían la pantalla «Entrar»).
 */
const CRAWLER_FILES = new Set([
  '/robots.txt',
  '/sitemap.xml',
  '/llms.txt',
  '/manifest.webmanifest',
  '/favicon.ico',
])

/** Íconos que genera Next desde src/app (icon.svg y similares). */
const APP_ICON = /^\/(?:icon|apple-icon)[^/]*$/

/**
 * Imagen para compartir de una página (…/opengraph-image, …/twitter-image). Es pública solo si
 * la página de arriba lo es: así una ruta privada con parámetro (por ejemplo /propiedades/[id])
 * no se abre sin sesión por llamarse «opengraph-image».
 */
const SHARE_IMAGE = /^(.*)\/(?:opengraph|twitter)-image[^/]*$/

/**
 * Archivos de public/ por extensión: en la raíz o en las carpetas de public/ que existen hoy.
 * Acotado a propósito: una ruta privada con parámetro que termina en «.png» no pasa.
 */
const STATIC_FILE = /^\/(?:(?:manual|marketing|vara)\/.+|[^/]+)\.(?:svg|png|jpe?g|webp|gif|ico|txt|xml|webmanifest|mp4|webm|pdf)$/i

/** Rutas con un código o flujo propio que no usan la cuenta principal. */
const PUBLIC_PREFIXES = ['/visit/', '/invitacion/', '/visitador/', '/casos/', '/guias/']

/** Invitación a la beta (/beta/<código>): la ve quien todavía no tiene cuenta. /beta/canjear sí pide sesión. */
const BETA_PREFIX = '/beta/'
const BETA_PRIVATE = new Set(['/beta/canjear'])

/** Demo y producto operativo sí requieren una sesión válida. */
export function isPublicPath(pathname: string): boolean {
  if (CRAWLER_FILES.has(pathname) || APP_ICON.test(pathname) || STATIC_FILE.test(pathname)) return true
  const share = SHARE_IMAGE.exec(pathname)
  if (share) return isPublicPath(share[1] || '/')
  if (pathname.startsWith(BETA_PREFIX)) return !BETA_PRIVATE.has(pathname.replace(/\/+$/, ''))
  return PUBLIC_EXACT.has(pathname) || PUBLIC_PREFIXES.some(prefix => pathname.startsWith(prefix))
}

/** A qué pantalla de entrada manda el filtro: el portal de partners y el panel de administración tienen la suya. */
export function loginPathFor(pathname: string): string {
  if (pathname === '/partner' || pathname.startsWith('/partner/')) return '/partner/entrar'
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return '/admin/entrar'
  return '/login'
}
