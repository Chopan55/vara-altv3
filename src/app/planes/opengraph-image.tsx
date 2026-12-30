import { ogCard, OG_SIZE } from '@/lib/og/card'

export const alt = 'Planes de VARA: precios de referencia durante la beta, sin cobro'
export const size = OG_SIZE
export const contentType = 'image/png'

export default function Image() {
  return ogCard({
    eyebrow: 'Planes',
    title: 'Analizar un aviso es gratis. Los planes, sin cobro durante la beta.',
    subtitle: 'Precios de referencia en pesos argentinos o mexicanos. VARA no cobra un porcentaje de la propiedad.',
  })
}
