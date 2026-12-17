import type { Metadata } from 'next'
import { Inter, Fraunces } from 'next/font/google'
import { SITE_URL } from '@/lib/site'
import { siteJsonLd } from '@/lib/seo'
import { JsonLd } from '@/components/seo/JsonLd'
import './globals.css'
import { AppShell } from '@/components/layout/AppShell'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { FunnelBeacon } from '@/components/layout/FunnelBeacon'
import { GuidedJourneyDock } from '@/components/guidance/GuidedJourneyDock'

// Dos tipografías: Fraunces para títulos de carácter e Inter para todo lo demás (los títulos de producto usan Inter en negrita).
// Tipografías propias del sitio (se sirven desde VARA: sin pedidos a Google y con menos salto de letra).
// Antes se pedían con un @import del CSS que se descartaba al empaquetar: nunca se cargaban.
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })
const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-fraunces', display: 'swap' })

const defaultTitle = 'VARA: comprá o vendé sin inmobiliaria en Argentina y México'
const description = 'Analizá un aviso gratis, conocé el costo total de comprar, entendé documentos y riesgos, y avanzá con tu escribano. Sin comisión inmobiliaria.'

export const metadata: Metadata = {
  // Dirección oficial: canonical e imagen para compartir salen absolutas desde acá (ver lib/site.ts).
  metadataBase: new URL(SITE_URL),
  title: { default: defaultTitle, template: '%s · VARA' },
  description,
  openGraph: { siteName: 'VARA', title: defaultTitle, description, type: 'website', locale: 'es_AR' },
  twitter: { card: 'summary_large_image', title: defaultTitle, description },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${inter.variable} ${fraunces.variable}`}>
      <body className="bg-[var(--background)] text-slate-900 min-h-screen">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[9999] focus:rounded-lg focus:bg-brand-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:outline-none"
        >
          Saltar al contenido principal
        </a>
        {/* Organization + WebSite para buscadores e IA (una vez por página). */}
        <JsonLd data={siteJsonLd()} />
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
