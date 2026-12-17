import type { Metadata } from 'next'
import { breadcrumbJsonLd, pageMetadata } from '@/lib/seo'
import { JsonLd } from '@/components/seo/JsonLd'

export const metadata: Metadata = pageMetadata({
  // Canonical sin parámetros: /analizar?ejemplo=… y ?url=… no se indexan por separado.
  path: '/analizar',
  title: 'Analizá un aviso gratis: costo total y precio',
  description: 'Pegá el link de un aviso de Argentina o México y mirá el costo total con gastos, el precio frente a avisos parecidos y qué preguntar. Gratis y sin cuenta.',
  ownImage: true,
})

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: 'Analizar un aviso', path: '/analizar' }])} />
      {children}
    </>
  )
}
