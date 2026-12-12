import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'
import { LegalPage } from '@/components/legal/LegalPage'

export const metadata: Metadata = pageMetadata({ path: '/terminos', title: 'Términos y condiciones', description: 'Las reglas para usar VARA: qué es, qué no es (no es inmobiliaria ni reemplaza al escribano) y qué aceptás al usarla.' })

export default function TerminosPage() {
  return (
    <LegalPage
      path="/terminos"
      title="Términos y Condiciones"
      intro="Estos términos explican cómo se usa VARA. Al crear una cuenta o usar la plataforma aceptás lo que sigue."
      sections={[
        { title: 'Qué es VARA', body: ['VARA es una plataforma de orientación para quien compra o vende una propiedad por su cuenta: analiza avisos, ordena documentos, sugiere preguntas y acompaña los pasos de la operación. No es una inmobiliaria, no intermedia en la operación y no cobra comisión sobre el precio de la propiedad.'] },
        { title: 'Orientación, no asesoramiento profesional', body: ['Lo que muestra VARA, incluidas las respuestas del asistente, es informativo. No constituye asesoramiento legal, contable, impositivo ni una tasación oficial. Antes de firmar o pagar, consultá con un escribano o un abogado.'] },
        { title: 'Tu cuenta', body: ['Tenés que darnos datos verdaderos y cuidar tu clave. Sos responsable de lo que se haga desde tu cuenta. Si notás un uso que no reconocés, avisanos enseguida.'] },
        { title: 'Uso permitido', body: ['Podés usar VARA para tus propias operaciones. No está permitido:'], list: ['subir contenido ilegal o de terceros sin su permiso;', 'intentar acceder a cuentas o datos de otras personas;', 'usar la plataforma para copiar masivamente datos o saturar el servicio;', 'hacerte pasar por otra persona o por un profesional que no sos.'] },
        { title: 'Planes y precios', body: ['Durante la beta privada la mayoría de las funciones son gratuitas y los planes que se muestran son una referencia: todavía no se cobran. Los servicios de terceros, como VARA Visit, tienen su propio precio, que se informa antes de contratarlos.'] },
        { title: 'Avisos y datos de portales', body: ['Cuando analizás el aviso de un portal inmobiliario, usamos el link o el texto que vos aportás. Los datos pertenecen a sus dueños y pueden cambiar o ser inexactos; VARA no garantiza que estén actualizados.'] },
        { title: 'Responsabilidad', body: ['Hacemos lo posible para que la información sea correcta, pero no garantizamos resultados ni que el servicio funcione sin interrupciones. En la medida que la ley lo permita, VARA no responde por decisiones tomadas solo en base a la información de la plataforma.'] },
        { title: 'Cambios y baja', body: ['Podemos actualizar estos términos; si el cambio es importante, te avisamos. Podés dejar de usar VARA y pedir la baja de tu cuenta cuando quieras.'] },
        { title: 'Ley aplicable', body: ['Estos términos se rigen por las leyes de la República Argentina. Para operaciones en México, también se respetan las normas de consumo y de datos personales que correspondan.'] },
      ]}
    />
  )
}
