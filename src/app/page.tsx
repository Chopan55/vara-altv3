import { Archivo, Geist_Mono } from 'next/font/google'
import { PortadaShell } from '@/components/portada/motion'
import { PortadaHero } from '@/components/portada/PortadaHero'
import { SinCorazonadas } from '@/components/portada/SinCorazonadas'
import { LoQueVesAdentro } from '@/components/portada/LoQueVesAdentro'
import { VideoFachada } from '@/components/portada/VideoFachada'
import { Preguntas } from '@/components/portada/Preguntas'
import { Cierre } from '@/components/portada/Cierre'
import '@/components/portada/portada.css'

/**
 * Portada «Medida» (maqueta: docs/marca/maqueta-portada-medida.html).
 * Método de anyone.com: producto en movimiento, una idea por bloque, antes/después, video con fachada, preguntas.
 * Los bloques anteriores siguen en components/home y /vara-por-dentro; acá solo se dejaron de usar.
 */
const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--font-archivo', display: 'swap' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono', display: 'swap' })

export default function LandingPage() {
  return (
    <main id="main-content" tabIndex={-1} className={`${archivo.variable} ${geistMono.variable}`}>
      <PortadaShell>
        <PortadaHero />
        <SinCorazonadas />
        <LoQueVesAdentro />
        <VideoFachada />
        <Preguntas />
        <Cierre links={[['Todo lo que hace Vara', '/vara-por-dentro'], ['Cómo usar Vara', '/como-usar'], ['Soy Visit Partner', '/partner/entrar']]} />
      </PortadaShell>
    </main>
  )
}
