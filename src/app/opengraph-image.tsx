import { ogCard, OG_SIZE } from '@/lib/og/card'

export const alt = 'VARA: comprar o vender tu propiedad con claridad y control'
export const size = OG_SIZE
export const contentType = 'image/png'

export default function Image() {
  return ogCard({
    eyebrow: 'Comprar y vender a tu manera',
    title: 'Comprar o vender tu propiedad con claridad y control',
    subtitle: 'Con el link del aviso: costo total, precio frente a avisos parecidos y qué preguntar antes de avanzar.',
  })
}
