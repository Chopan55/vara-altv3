import Link from 'next/link'
import Image from 'next/image'
import { LoopVideo } from '@/components/ui/LoopVideo'
import { HOME_TOUR as T, miles } from '@/data/homeTour'
import './portada.css'

/**
 * Faro ilumina el barrio y te mira. Se reproduce una vez cada vez que entra en pantalla y queda en el último cuadro.
 * Alrededor, dos datos reales del caso Palermo. La escena es ilustrativa, creada con IA.
 */
export function HeroScene() {
  return (
    <div className="relative mx-auto w-full max-w-[30rem]">
      <div className="portada-escena relative aspect-[4/5]" role="img" aria-label="Faro, la guía de VARA, ilumina las casas de un barrio">
        <Image src="/marketing/portada/faro-barrio.webp" alt="" fill unoptimized preload sizes="(min-width: 1024px) 480px, 100vw" className="object-cover" />
        <LoopVideo src="/marketing/portada/faro-barrio.mp4" loop={false} className="absolute inset-0 h-full w-full object-cover" />
      </div>
      <Link href={T.caseHref} aria-label={`Ver el caso real de ${T.place}`} className="group absolute inset-x-0 bottom-[7%] block">
        <span className="portada-flota ml-1 block w-fit rounded-2xl bg-white px-4 py-3 text-ink shadow-2xl sm:-ml-4">
          <span className="block text-xs text-ink-soft">Precio publicado</span>
          <span className="block text-lg font-extrabold tabular-nums">USD {miles(T.asking)}</span>
        </span>
        <span className="portada-flota portada-flota--b -mt-3 ml-auto mr-1 block w-fit rounded-2xl bg-brand-900 px-4 py-3 text-white shadow-2xl ring-1 ring-white/15 sm:-mr-4">
          <span className="block text-xs text-slate-300">Total para comprar, estimado</span>
          <span className="block text-lg font-extrabold tabular-nums">USD {miles(T.totalMin)} a {miles(T.totalMax)}</span>
        </span>
        <span className="mt-3 block text-center text-xs text-slate-300 group-hover:underline">Caso real en {T.place}. Aviso copiado el {T.copied}.</span>
      </Link>
    </div>
  )
}
