import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'
import { LegalPage } from '@/components/legal/LegalPage'
import { CookieSettingsButton } from '@/components/layout/CookieSettings'

export const metadata: Metadata = pageMetadata({ path: '/cookies', title: 'Política de cookies', description: 'Qué guarda VARA en tu navegador y cómo cambiarlo.' })

export default function CookiesPage() {
  return (
    <>
      <LegalPage
      path="/cookies"
        title="Política de Cookies"
        intro="Las cookies y el almacenamiento local son pequeños datos que el sitio guarda en tu navegador. VARA los usa para que la plataforma funcione y, si lo permitís, para medir cómo se usa."
        sections={[
          { title: 'Necesarios (siempre activos)', body: ['Sin estos, VARA no funciona. No se pueden desactivar:'], list: ['mantener tu sesión iniciada;', 'recordar tu operación activa, tu país y tus preferencias de pantalla;', 'guardar tu elección de cookies;', 'prevenir abusos al canjear una invitación a la beta (un identificador del dispositivo, aparte del de medición).'] },
          { title: 'Medición de uso (opcional)', body: ['Guardamos un identificador al azar en tu navegador y registramos pasos generales (por ejemplo «visitó» o «analizó un aviso») y por qué medio llegaste (por ejemplo un buscador o una red social), sin tu nombre, mail ni contenido. Nos sirve para saber qué mejorar. Si lo apagás, borramos ese identificador y dejamos de medir.'] },
          { title: 'Lo que no usamos', body: ['VARA no usa cookies de publicidad ni de seguimiento entre sitios.'] },
          { title: 'Cómo cambiar tu elección', body: ['Podés cambiarla cuando quieras desde el botón de abajo o desde «Configurar cookies» al pie de cualquier página. También podés borrar los datos del sitio desde tu navegador; en ese caso se cierra tu sesión.'] },
        ]}
      />
      <div className="bg-white pb-16 text-center"><CookieSettingsButton variant="primary" /></div>
    </>
  )
}
