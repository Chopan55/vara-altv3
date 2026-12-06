import type { Metadata } from 'next'
import { Inter, Plus_Jakarta_Sans, Fraunces } from 'next/font/google'
import './globals.css'
import { AppShell } from '@/components/layout/AppShell'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { FunnelBeacon } from '@/components/layout/FunnelBeacon'
import { GuidedJourneyDock } from '@/components/guidance/GuidedJourneyDock'

// Tipografías propias del sitio (se sirven desde VARA: sin pedidos a Google y con menos salto de letra).
// Antes se pedían con un @import del CSS que se descartaba al empaquetar: nunca se cargaban.
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })
// Jakarta llega hasta el peso 800: el «font-black» (900) se muestra como 800.
const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], weight: ['600', '700', '800'], variable: '--font-jakarta', display: 'swap' })
const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-fraunces', display: 'swap' })

const description = 'Comprá o vendé tu propiedad sin inmobiliaria y sin pagar comisión: costo total con gastos, precio frente a avisos parecidos, qué preguntar y cada paso hasta la escritura, con tu escribano o uno que te recomendemos.'

export const metadata: Metadata = {
  title: { default: 'VARA — Comprá y vendé a tu manera', template: '%s · VARA' },
  description,
  openGraph: { siteName: 'VARA', title: 'Comprá o vendé tu propiedad sin inmobiliaria y sin pagar comisión', description, type: 'website', locale: 'es_AR' },
  twitter: { card: 'summary_large_image', title: 'Comprá o vendé tu propiedad sin inmobiliaria y sin pagar comisión', description },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${inter.variable} ${jakarta.variable} ${fraunces.variable}`}>
      <body className="bg-[var(--background)] text-slate-900 min-h-screen">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[9999] focus:rounded-lg focus:bg-brand-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:outline-none"
        >
          Saltar al contenido principal
        </a>
        <FunnelBeacon />
        <AppShell>
          {children}
        </AppShell>
        <SiteFooter />
        <GuidedJourneyDock />
      </body>
    </html>
  )
}
