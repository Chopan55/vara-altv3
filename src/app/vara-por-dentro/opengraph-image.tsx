import { ogCard, OG_SIZE } from '@/lib/og/card'

export const alt = 'Todo lo que hace VARA para comprar o vender sin inmobiliaria'
export const size = OG_SIZE
export const contentType = 'image/png'

export default function Image() {
  return ogCard({
    eyebrow: 'Todo lo que hace VARA',
    title: 'Comprá o vendé sin inmobiliaria en Argentina y México',
    subtitle: 'Costo total, precio frente a avisos parecidos, documentos, VARA Visit y el camino hasta la escritura.',
  })
}
