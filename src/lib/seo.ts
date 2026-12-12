import type { Metadata } from 'next'
import { COUNTRY_PATHS, SITE_NAME, SITE_URL, absoluteUrl } from '@/lib/site'

/**
 * Metadata de una página pública: título, descripción, canonical, Open Graph y Twitter propios.
 * Antes todas heredaban el og:title y la og:description de la portada.
 * Imagen para compartir: las páginas clave tienen su propio opengraph-image.tsx (Next lo prioriza);
 * el resto usa la de la portada. Hay que nombrarla: si no, al definir openGraph en la página se pierde.
 */
const DEFAULT_IMAGE = { url: '/opengraph-image', width: 1200, height: 630, alt: 'VARA: comprá o vendé tu propiedad sin inmobiliaria y sin pagar comisión' }

/** Versiones por país de la portada: hreflang en /, /ar y /mx (x-default es la portada general). */
export const COUNTRY_ALTERNATES = COUNTRY_PATHS

export function pageMetadata({ path, title, description, socialTitle, absoluteTitle = false, ownImage = false, locale = 'es_AR', languages }: {
  path: string
  /** Título de la pestaña. Se le suma « · VARA» salvo que absoluteTitle sea true. */
  title: string
  description: string
  /** Título para WhatsApp, redes y buscadores de IA (por defecto, el mismo). */
  socialTitle?: string
  absoluteTitle?: boolean
  /** true si la página tiene su propio opengraph-image.tsx: así no se lo pisa la imagen de la portada. */
  ownImage?: boolean
  /** Locale de Open Graph (es_AR por defecto; es_MX en /mx). */
  locale?: 'es_AR' | 'es_MX'
  /** hreflang: versiones de la misma página en otros países. */
  languages?: Record<string, string>
}): Metadata {
  const images = ownImage ? {} : { images: [DEFAULT_IMAGE] }
  const twitterImages = ownImage ? {} : { images: [DEFAULT_IMAGE.url] }
  const shareTitle = socialTitle ?? (absoluteTitle ? title : `${title} · ${SITE_NAME}`)
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: languages ? { canonical: path, languages } : { canonical: path },
    openGraph: { title: shareTitle, description, url: path, type: 'website', locale, siteName: SITE_NAME, ...images },
    twitter: { card: 'summary_large_image', title: shareTitle, description, ...twitterImages },
  }
}

/** Páginas de acceso o privadas: que no se indexen ni se sigan sus links. */
export const NO_INDEX: Metadata['robots'] = { index: false, follow: false }

/* ---------- Datos estructurados (JSON-LD) ---------- */

export const ORGANIZATION_ID = `${SITE_URL}/#organization`
export const WEBSITE_ID = `${SITE_URL}/#website`

const DESCRIPTION = 'Plataforma para comprar o vender una propiedad sin inmobiliaria en Argentina y México: costo total, precio frente a avisos parecidos, documentos, riesgos y consulta para el escribano o notario. Sin comisión inmobiliaria.'

/** Organization + WebSite: van en el layout raíz, una sola vez por página. */
export function siteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': ORGANIZATION_ID,
        name: SITE_NAME,
        url: SITE_URL,
        logo: { '@type': 'ImageObject', url: `${SITE_URL}/icon.svg` },
        description: DESCRIPTION,
        areaServed: [{ '@type': 'Country', name: 'Argentina' }, { '@type': 'Country', name: 'México' }],
        // TODO(Pancho): sumar `sameAs` con los perfiles reales de VARA (Instagram, LinkedIn, X…) cuando existan.
        // TODO(Pancho): sumar `contactPoint` con el mail de contacto real cuando exista. Hoy el sitio no muestra ninguno.
      },
      {
        '@type': 'WebSite',
        '@id': WEBSITE_ID,
        name: SITE_NAME,
        url: SITE_URL,
        inLanguage: 'es',
        publisher: { '@id': ORGANIZATION_ID },
      },
    ],
  }
}

/** Migas de pan: Inicio › … › página actual. */
export function breadcrumbJsonLd(trail: { name: string; path: string }[]) {
  const items = [{ name: 'Inicio', path: '/' }, ...trail]
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: absoluteUrl(it.path) })),
  }
}

/** Un servicio de VARA, sin precio (no hay precios reales cobrados todavía). */
export function serviceJsonLd({ name, description, path, serviceType, areaServed }: { name: string; description: string; path: string; serviceType: string; areaServed?: string }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name,
    description,
    serviceType,
    url: absoluteUrl(path),
    provider: { '@id': ORGANIZATION_ID },
    ...(areaServed ? { areaServed: { '@type': 'Country', name: areaServed } } : {}),
  }
}

/** Article para las guías: autor y editor VARA, fechas reales de revisión y fuentes como citas. */
export function articleJsonLd({ title, description, path, reviewed, sources, inLanguage }: { title: string; description: string; path: string; reviewed: string; sources: { label: string; url: string }[]; inLanguage: string }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: title,
    description,
    inLanguage,
    datePublished: reviewed,
    dateModified: reviewed,
    url: absoluteUrl(path),
    mainEntityOfPage: absoluteUrl(path),
    author: { '@id': ORGANIZATION_ID },
    publisher: { '@id': ORGANIZATION_ID },
    image: `${SITE_URL}/opengraph-image`,
    citation: sources.map(s => ({ '@type': 'CreativeWork', name: s.label, url: s.url })),
  }
}

/** FAQPage: solo en la página donde las preguntas se ven completas, con el mismo texto. */
export function faqJsonLd(items: { q: string; a: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  }
}

/**
 * Serializa para <script type="application/ld+json">: escapa «<», «>», «&» y los separadores
 * de línea U+2028/U+2029 para que un texto nunca pueda cerrar el script (inyección).
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}
