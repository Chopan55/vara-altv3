import type { Metadata } from 'next'
import { breadcrumbJsonLd, pageMetadata } from '@/lib/seo'
import { JsonLd } from '@/components/seo/JsonLd'

export const metadata: Metadata = pageMetadata({
  path: '/vara-visit/postular',
  title: 'Postulate a VARA Visit como Visit Partner',
  absoluteTitle: true,
  description: 'Los Visit Partners muestran propiedades y acompañan visitas. Cada postulación la revisa una persona de VARA. Ingresos variables y sin exclusividad.',
})

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: 'VARA Visit', path: '/vara-visit' }, { name: 'Postularme', path: '/vara-visit/postular' }])} />
      {children}
    </>
  )
}
