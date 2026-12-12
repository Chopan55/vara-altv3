import type { Metadata } from 'next'
import { breadcrumbJsonLd, pageMetadata, serviceJsonLd } from '@/lib/seo'
import { JsonLd } from '@/components/seo/JsonLd'
import VaraVisitPage from './VaraVisitPage'

const description = 'Una persona verificada de la red de VARA te acompaña o muestra la visita, con checklist y reporte. Servicio pago, en piloto por zonas.'

// La metadata va acá y no en el layout: el layout la heredarían /vara-visit/postular y /solicitar.
export const metadata: Metadata = pageMetadata({
  path: '/vara-visit',
  title: 'VARA Visit: acompañamiento en visitas a propiedades',
  description,
  ownImage: true,
})

export default function Page() {
  return (
    <>
      <JsonLd data={serviceJsonLd({
        name: 'VARA Visit',
        serviceType: 'Acompañamiento en visitas a propiedades',
        description: `${description} El precio final se ve completo antes de confirmar.`,
        path: '/vara-visit',
      })} />
      <JsonLd data={breadcrumbJsonLd([{ name: 'VARA Visit', path: '/vara-visit' }])} />
      <VaraVisitPage />
    </>
  )
}
