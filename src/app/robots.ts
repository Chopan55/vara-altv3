import type { MetadataRoute } from 'next'
import { NAMED_BOTS, ROBOTS_DISALLOW, SITE_HOST, SITE_URL } from '@/lib/site'

/**
 * /robots.txt: todo lo público abierto a todos los bots, incluidos los de IA; solo se cierran
 * las áreas privadas. Los bots con nombre llevan su propio bloque porque un bot que encuentra
 * su nombre ignora el bloque «*»: por eso repiten las mismas reglas.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: ROBOTS_DISALLOW },
      { userAgent: NAMED_BOTS, allow: '/', disallow: ROBOTS_DISALLOW },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_HOST,
  }
}
