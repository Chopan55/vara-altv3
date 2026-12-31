import { Section } from '@/components/ui/Section'
import { Eyebrow } from '@/components/ui/Eyebrow'
import Image from 'next/image'
import './portada.css'

/**
 * Tres escenas cortas de lo que VARA busca que se sienta: firmar tranquilo, recibir las llaves, mudarse.
 * Miniaturas con un acercamiento lento. Sin personas y sin Faro: él aparece solo en el hero, su video y su presentación.
 */
const MOMENTS = [
  { id: 'firma', title: 'Firmás tranquilo', body: 'Con tu escribano y cada papel explicado antes de la firma.', alt: 'Una escritura con sello, una llave y una casa en miniatura' },
  { id: 'llaves', title: 'Recibís las llaves', body: 'Sabés qué firmaste, cuánto pagaste y qué sigue.', alt: 'Una llave dorada y un edificio en miniatura con las luces prendidas' },
  { id: 'casa', title: 'Te mudás contento', body: 'Con los papeles en orden y sabiendo qué sigue.', alt: 'La entrada de un edificio con cajas de mudanza, una lámpara y una planta' },
] as const

export function HomeMoments() {
  return (
    <Section width="wide">
      <div className="mx-auto max-w-2xl text-center">
        <Eyebrow>Lo que buscamos</Eyebrow>
        <h2 className="font-display mt-4 text-3xl font-extrabold leading-[1.08] text-brand-900 text-balance md:text-4xl">
          Que llegues al final de la operación con calma.
        </h2>
      </div>
      <ul className="mx-auto mt-10 grid max-w-6xl gap-5 md:grid-cols-3">
        {MOMENTS.map(m => (
          <li key={m.id} className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-white">
            <div className="relative aspect-square overflow-hidden bg-brand-950">
              <Image src={`/marketing/portada/momento-${m.id}.webp`} alt={m.alt} fill unoptimized sizes="(min-width: 768px) 380px, 100vw" className="portada-acerca object-cover object-bottom" />
            </div>
            <div className="p-5">
              <p className="font-display font-bold text-brand-900">{m.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">{m.body}</p>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  )
}
