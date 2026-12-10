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
  '/vara-visit/partners',
  '/vara-visit/postular',
  '/partner/entrar',
  '/admin/entrar',
  '/auth/callback',
  '/auth/nueva-clave',
  // Para buscadores: sin esto el filtro los mandaba al login con código 200.
  '/robots.txt',
  '/sitemap.xml',
])

/** Rutas con un código o flujo propio que no usan la cuenta principal. */
const PUBLIC_PREFIXES = ['/visit/', '/invitacion/', '/visitador/']

/** Invitación a la beta (/beta/<código>): la ve quien todavía no tiene cuenta. /beta/canjear sí pide sesión. */
const BETA_PREFIX = '/beta/'
const BETA_PRIVATE = new Set(['/beta/canjear'])

/** Demo y producto operativo sí requieren una sesión válida. */
export function isPublicPath(pathname: string): boolean {
  if (pathname.startsWith(BETA_PREFIX)) return !BETA_PRIVATE.has(pathname.replace(/\/+$/, ''))
  return PUBLIC_EXACT.has(pathname) || PUBLIC_PREFIXES.some(prefix => pathname.startsWith(prefix))
}

/** A qué pantalla de entrada manda el filtro: el portal de partners y el panel de administración tienen la suya. */
export function loginPathFor(pathname: string): string {
  if (pathname === '/partner' || pathname.startsWith('/partner/')) return '/partner/entrar'
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return '/admin/entrar'
  return '/login'
}
