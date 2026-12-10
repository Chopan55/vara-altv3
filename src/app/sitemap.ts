import type { MetadataRoute } from 'next'
import { SITEMAP_PATHS, SITE_URL } from '@/lib/site'

/** /sitemap.xml: solo páginas públicas, siempre con la dirección oficial. */
export default function sitemap(): MetadataRoute.Sitemap {
  return SITEMAP_PATHS.map(path => ({
    url: path === '/' ? SITE_URL : `${SITE_URL}${path}`,
    changeFrequency: path === '/' ? 'weekly' : 'monthly',
    priority: path === '/' ? 1 : 0.6,
  }))
}
