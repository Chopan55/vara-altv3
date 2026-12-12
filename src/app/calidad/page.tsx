import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'
import { LegalPage } from '@/components/legal/LegalPage'

export const metadata: Metadata = pageMetadata({ path: '/calidad', title: 'Políticas de calidad', description: 'Cómo cuida VARA la calidad de lo que te muestra (costos, comparables y documentos) y de los servicios que ofrece.' })

export default function CalidadPage() {
  return (
    <LegalPage
      path="/calidad"
      title="Políticas de Calidad"
      intro="VARA te acompaña a comprar o vender una propiedad. Para que puedas confiar en lo que ves, nos comprometemos con estas reglas de trabajo."
      sections={[
        { title: 'Información clara y con su origen', body: ['Cada número o conclusión que mostramos dice de dónde sale: del aviso que cargaste, de los documentos que subiste o de datos de mercado. Cuando falta información, lo decimos en lugar de completarla con suposiciones.'] },
        { title: 'Lo que hace la inteligencia artificial', body: ['La IA lee avisos y documentos, ordena la información y sugiere preguntas y alertas. Puede equivocarse. Sus resultados son una orientación, no un dictamen, y conviene verificarlos con los documentos originales.'] },
        { title: 'Siempre con un profesional', body: ['VARA no reemplaza al escribano, al abogado ni al agrimensor. Ellos tienen la última palabra sobre la escritura, los títulos y los aspectos legales. Nosotros te ayudamos a llegar mejor preparado y con las preguntas correctas.'] },
        { title: 'Servicios de terceros', body: ['Los profesionales y los Visit Partners que se ofrecen en la plataforma pasan por un proceso de alta y de capacitación antes de atender. Aun así, cada servicio lo presta el profesional que elegís, y vos decidís si lo contratás.'] },
        { title: 'Mejora continua', body: ['Revisamos los errores que nos reportan, probamos los cambios antes de publicarlos y medimos el uso para mejorar. Si encontrás algo incorrecto, avisanos desde el asistente de VARA y lo corregimos.'] },
      ]}
    />
  )
}
