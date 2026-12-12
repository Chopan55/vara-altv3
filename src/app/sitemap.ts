import type { MetadataRoute } from 'next'
import { COUNTRY_PATHS, SITEMAP_ENTRIES, absoluteUrl } from '@/lib/site'

/**
 * /sitemap.xml: solo páginas públicas, siempre con la dirección oficial.
 * lastModified solo donde hay una fecha real (casos: fecha de copia del aviso). En el resto no: el deploy no guarda la fecha real de cada página y una fecha
 * inventada (la del build) le enseña a Google a ignorarla.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(Object.entries(COUNTRY_PATHS).map(([k, p]) => [k, absoluteUrl(p)]))
  return SITEMAP_ENTRIES.map(e => ({
    url: absoluteUrl(e.path),
    changeFrequency: e.changeFrequency,
    priority: e.priority,
    ...(e.lastModified ? { lastModified: e.lastModified } : {}),
    // hreflang de la portada y sus versiones por país.
    ...(e.countryAlternates ? { alternates: { languages } } : {}),
  }))
}
