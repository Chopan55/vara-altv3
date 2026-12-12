import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'
import { LegalPage } from '@/components/legal/LegalPage'

export const metadata: Metadata = pageMetadata({ path: '/seguridad', title: 'Política de seguridad', description: 'Cómo protege VARA tus datos y tus documentos.' })

export default function SeguridadPage() {
  return (
    <LegalPage
      path="/seguridad"
      title="Políticas de Seguridad"
      intro="Cuidar tus datos es parte del servicio. Esto es lo que hacemos y lo que te pedimos a vos."
      sections={[
        { title: 'Lo que hacemos', body: [], list: ['Cada cuenta ve solo sus propios datos: el acceso está restringido a nivel de la base de datos, no solo en la pantalla.', 'La comunicación con VARA va cifrada (HTTPS).', 'Las claves no se guardan en texto: las gestiona un servicio de autenticación especializado.', 'Los documentos que subís se guardan en un espacio privado de tu cuenta.', 'Las funciones de IA y las herramientas internas están limitadas a cuentas autorizadas, con topes de uso para evitar abusos.', 'Revisamos el código y probamos los cambios antes de publicarlos.'] },
        { title: 'Lo que te pedimos', body: [], list: ['Usá una clave larga y distinta a la de otros sitios.', 'No compartas tu clave ni los links privados de tu operación.', 'Desconfiá de mensajes que se hagan pasar por VARA para pedirte datos o dinero: no te pedimos claves ni transferencias por chat o mail.'] },
        { title: 'Si pasa algo', body: ['Si detectamos un incidente que afecte tus datos, te avisamos y tomamos medidas para contenerlo. Si descubrís una falla de seguridad, escribinos desde el asistente de VARA antes de hacerla pública; la revisamos con prioridad.'] },
        { title: 'Límites', body: ['Ningún sistema es invulnerable. Hacemos lo razonable para proteger tu información y mejoramos estas medidas con el tiempo.'] },
      ]}
    />
  )
}
