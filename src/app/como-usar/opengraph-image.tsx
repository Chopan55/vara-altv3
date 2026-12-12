import { ogCard, OG_SIZE } from '@/lib/og/card'

export const alt = 'Cómo usar VARA, paso a paso y con fotos'
export const size = OG_SIZE
export const contentType = 'image/png'

export default function Image() {
  return ogCard({
    eyebrow: 'Cómo usar VARA',
    title: 'Comprá o vendé sin inmobiliaria, paso a paso',
    subtitle: 'Una guía con fotos para usar VARA aunque nunca hayas usado una aplicación así.',
  })
}
