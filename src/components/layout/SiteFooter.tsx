'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { CookieSettingsButton } from '@/components/layout/CookieSettings'

export const FOOTER_LINKS = [
  { href: '/preguntas-frecuentes', label: 'Preguntas frecuentes' },
  { href: '/guias', label: 'Guías' },
  { href: '/ar', label: 'Argentina' },
  { href: '/mx', label: 'México' },
  { href: '/calidad', label: 'Políticas de Calidad' },
  { href: '/terminos', label: 'Términos y Condiciones' },
  { href: '/privacidad', label: 'Políticas de Privacidad' },
  { href: '/seguridad', label: 'Políticas de Seguridad' },
  { href: '/cookies', label: 'Política de Cookies' },
] as const

/** Pantallas que ocupan todo el alto (el partner en la puerta de una casa): ahí no va pie de página. */
export function footerHidden(pathname: string): boolean {
  return pathname.startsWith('/visit/') || pathname.startsWith('/beta/')
}

/** Pie de página de todo el sitio, con las políticas y la configuración de cookies. */
export function SiteFooter() {
  const pathname = usePathname()
  if (footerHidden(pathname)) return null
  return (
    // pb-40: ni la barra de abajo ni el botón «Hablar con VARA» tapan los links.
    <footer className="bg-night px-5 pb-40 pt-6 lg:pb-16">
      <nav aria-label="Políticas y cookies" className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-brand-200">
        {FOOTER_LINKS.map(l => <Link key={l.href} href={l.href} className="hover:text-white hover:underline">{l.label}</Link>)}
        <CookieSettingsButton />
      </nav>
      <p className="mt-3 text-center text-xs text-brand-300">© VARA</p>
    </footer>
  )
}
