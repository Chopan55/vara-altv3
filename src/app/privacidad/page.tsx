import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'
import { LegalPage } from '@/components/legal/LegalPage'

export const metadata: Metadata = pageMetadata({ path: '/privacidad', title: 'Política de privacidad', description: 'Qué datos usa VARA, para qué y cómo los cuidamos.' })

export default function PrivacidadPage() {
  return (
    <LegalPage
      path="/privacidad"
      title="Políticas de Privacidad"
      intro="Tu operación inmobiliaria incluye datos personales y económicos. Acá explicamos qué guardamos, para qué lo usamos y qué podés hacer con tus datos."
      sections={[
        { title: 'Qué datos guardamos', body: ['Según lo que uses de VARA:'], list: ['tu nombre, mail y teléfono, si creás una cuenta;', 'los datos de tu operación: propiedades, precios, notas, preguntas y avances;', 'los documentos y los textos que subís para analizar;', 'lo que contás en «Mi situación» y en el chat, que es opcional y sirve para que el asistente te aconseje mejor;', 'datos técnicos básicos de uso, sin datos personales (ver Política de Cookies).'] },
        { title: 'Para qué los usamos', body: ['Para darte el servicio: analizar avisos y documentos, mostrarte tu operación, responder en el asistente y avisarte de lo importante. También para mejorar el producto con estadísticas agregadas. No vendemos tus datos ni los usamos para publicidad de terceros.'] },
        { title: 'Quién más interviene', body: ['Para funcionar usamos proveedores que procesan datos por cuenta de VARA: alojamiento y base de datos (Vercel y Supabase) y servicios de inteligencia artificial (por ejemplo OpenAI y Google) para leer textos y responder. Solo les enviamos lo necesario para cada función. Si pedís un servicio con un profesional (escribano, Visit Partner), compartimos con esa persona los datos que hacen falta para atenderte.'] },
        { title: 'Cuánto tiempo los guardamos', body: ['Mientras tu cuenta esté activa. Si pedís la baja, borramos tus datos, salvo lo que la ley nos obligue a conservar.'] },
        { title: 'Tus derechos', body: ['Podés acceder a tus datos, corregirlos, pedir que los borremos u oponerte a su uso. Desde tu perfil podés editar tus datos y eliminar tu cuenta. Para cualquier otro pedido, escribinos desde el asistente de VARA.', 'En Argentina, la Agencia de Acceso a la Información Pública es el órgano de control de la ley de protección de datos personales (Ley 25.326), y recibe denuncias de quien considere que sus derechos no se respetaron.'] },
        { title: 'Menores de edad', body: ['VARA está pensada para personas mayores de 18 años.'] },
        { title: 'Cambios', body: ['Si cambiamos esta política de forma importante, te lo avisamos en la plataforma.'] },
      ]}
    />
  )
}
