import type { MetadataRoute } from 'next'
import { SITEMAP_ENTRIES, absoluteUrl } from '@/lib/site'

/**
 * /sitemap.xml: solo páginas públicas, siempre con la dirección oficial.
 * Sin lastModified: el deploy no guarda la fecha real de cada página y una fecha
 * inventada (la del build) le enseña a Google a ignorarla.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return SITEMAP_ENTRIES.map(e => ({ url: absoluteUrl(e.path), changeFrequency: e.changeFrequency, priority: e.priority }))
}
