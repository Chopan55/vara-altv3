/**
 * Dirección oficial de VARA. Todo lo que se publica para buscadores, IA y redes
 * (canonical, sitemap, robots, llms.txt, imagen para compartir) usa esta.
 */
export const SITE_URL = 'https://itsvara.com'
export const SITE_HOST = 'itsvara.com'
export const SITE_NAME = 'VARA'

/** Dirección absoluta de una ruta del sitio ('/' → https://itsvara.com). */
export const absoluteUrl = (path: string) => (path === '/' ? SITE_URL : `${SITE_URL}${path}`)

import { EXAMPLES } from '@/data/exampleListing'
import { GUIDES } from '@/data/guides'

type SitemapEntry = { path: string; changeFrequency: 'weekly' | 'monthly' | 'yearly'; priority: number; lastModified?: string; countryAlternates?: boolean }

/** hreflang de la portada y sus versiones por país (igual que COUNTRY_ALTERNATES en seo.ts). */
export const COUNTRY_PATHS = { 'es-AR': '/ar', 'es-MX': '/mx', 'x-default': '/' } as const

/**
 * Páginas públicas que tiene sentido que buscadores e IA indexen (todas visibles sin cuenta).
 * Sin URLs con parámetros, sin login ni entradas de partners o admin.
 * Al sumar una página pública nueva, agregala acá y en `PUBLIC_EXACT` (lib/auth/routeAccess.ts).
 */
export const SITEMAP_ENTRIES: SitemapEntry[] = [
  { path: '/', changeFrequency: 'weekly', priority: 1, countryAlternates: true },
  { path: '/ar', changeFrequency: 'weekly', priority: 0.9, countryAlternates: true },
  { path: '/mx', changeFrequency: 'weekly', priority: 0.9, countryAlternates: true },
  { path: '/analizar', changeFrequency: 'monthly', priority: 0.9 },
  { path: '/planes', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/vara-por-dentro', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/vara-visit', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/como-usar', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/preguntas-frecuentes', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/guia', changeFrequency: 'monthly', priority: 0.6 },
  { path: '/vara-visit/partners', changeFrequency: 'monthly', priority: 0.5 },
  { path: '/vara-visit/postular', changeFrequency: 'monthly', priority: 0.4 },
  { path: '/labs', changeFrequency: 'monthly', priority: 0.4 },
  { path: '/calidad', changeFrequency: 'yearly', priority: 0.3 },
  { path: '/seguridad', changeFrequency: 'yearly', priority: 0.3 },
  { path: '/privacidad', changeFrequency: 'yearly', priority: 0.2 },
  { path: '/terminos', changeFrequency: 'yearly', priority: 0.2 },
  { path: '/cookies', changeFrequency: 'yearly', priority: 0.2 },
  { path: '/guias', changeFrequency: 'monthly', priority: 0.7 },
  // Guías: la fecha es la de la última revisión del texto.
  ...GUIDES.map(g => ({ path: `/guias/${g.slug}`, changeFrequency: 'monthly' as const, priority: 0.7, lastModified: g.reviewed })),
  // Casos reales: la fecha es la real, la de la copia del aviso.
  ...EXAMPLES.map(e => ({ path: `/casos/${e.id}`, changeFrequency: 'monthly' as const, priority: 0.6, lastModified: e.copiedAt })),
]

/**
 * Áreas que no son contenido público: cuentas, operaciones, paneles, API y entradas.
 * robots.txt las bloquea para todos los bots. Lo que no está acá ni es público
 * igual queda protegido por el filtro de login (proxy.ts); esto solo evita que los bots lo intenten.
 */
export const ROBOTS_DISALLOW = [
  '/api/', '/auth/', '/login', '/onboarding', '/admin', '/partner', '/beta/', '/visit/', '/visitador',
  '/invitacion', '/invitaciones', '/compartido', '/compartida', '/vara-visit/solicitar',
  '/dashboard', '/operacion', '/acciones', '/alertas', '/asistente', '/comparar', '/configuracion', '/costos',
  '/dinero', '/empezar', '/escritura', '/estado-operacion', '/financiamiento', '/fotos-venta', '/interesados',
  '/mi-busqueda', '/mi-situacion', '/mis-visitas', '/negociacion', '/ofertas', '/perfil', '/precio-venta',
  '/precios', '/preparar-venta', '/profesionales', '/property-pack', '/propiedades', '/publicar', '/recorrido-ia',
  '/revisar-publicacion', '/trust-passport', '/visitas', '/visitas-vendedor', '/workflows', '/inteligencia-cruzada',
  '/banco-demo', '/demo', '/design-system', '/vara-labs', '/vara-pro', '/video-presentacion',
]

/**
 * Bots que nombramos explícitamente. Decisión de producto: las IA pueden leer el contenido
 * público (queremos que citen a VARA); solo se les cierra lo privado, igual que a todos.
 */
export const NAMED_BOTS = [
  'Googlebot', 'Bingbot', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot',
  'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot', 'Applebot-Extended',
]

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
