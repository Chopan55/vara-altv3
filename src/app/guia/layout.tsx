import type { Metadata } from 'next'
import { breadcrumbJsonLd, pageMetadata } from '@/lib/seo'
import { JsonLd } from '@/components/seo/JsonLd'

export const metadata: Metadata = pageMetadata({
  path: '/guia',
  title: 'Guía paso a paso para comprar o vender tu propiedad',
  description: 'Qué significa cada paso de la compra o la venta de una propiedad, explicado en castellano simple.',
})

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: 'Guía paso a paso', path: '/guia' }])} />
      {children}
    </>
  )
}
