import { ogCard, OG_SIZE } from '@/lib/og/card'

export const alt = 'VARA Visit: una persona verificada te acompaña a visitar la propiedad'
export const size = OG_SIZE
export const contentType = 'image/png'

export default function Image() {
  return ogCard({
    eyebrow: 'VARA Visit',
    title: 'Alguien con experiencia te acompaña a visitar la propiedad',
    subtitle: 'Persona verificada, checklist y reporte. Servicio pago, en piloto por zonas.',
  })
}
