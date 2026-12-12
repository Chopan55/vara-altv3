import { serializeJsonLd } from '@/lib/seo'

/** Datos estructurados para buscadores e IA. El contenido sale escapado (ver serializeJsonLd). */
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />
}
