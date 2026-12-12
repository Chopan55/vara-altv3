import { ogCard, OG_SIZE } from '@/lib/og/card'

export const alt = 'Analizá un aviso gratis con VARA: costo total y precio frente a avisos parecidos'
export const size = OG_SIZE
export const contentType = 'image/png'

export default function Image() {
  return ogCard({
    eyebrow: 'Analizar un aviso',
    title: 'Pegá el link del aviso y mirá cuánto cuesta de verdad',
    subtitle: 'Costo total con gastos, precio frente a avisos parecidos y qué preguntar. Gratis y sin cuenta.',
  })
}
