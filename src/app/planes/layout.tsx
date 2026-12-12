import type { Metadata } from 'next'
import { breadcrumbJsonLd, pageMetadata } from '@/lib/seo'
import { JsonLd } from '@/components/seo/JsonLd'

export const metadata: Metadata = pageMetadata({
  path: '/planes',
  title: 'Planes y precios de referencia (beta sin cobro)',
  description: 'Analizar un aviso es gratis y sin cuenta. Mirá los precios de referencia de los planes en pesos argentinos o mexicanos: durante la beta no se cobran.',
  ownImage: true,
})

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: 'Planes', path: '/planes' }])} />
      {children}
    </>
  )
}
