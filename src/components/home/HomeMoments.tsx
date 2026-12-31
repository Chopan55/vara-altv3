import Image from 'next/image'
import { Section } from '@/components/ui/Section'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { NightGlow } from '@/components/ui/NightGlow'

/**
 * Lo que VARA busca que se sienta al final: una sola escena (la casa propia, moderna) y tres momentos en texto.
 * Una imagen, no tres: las miniaturas parecidas entre sí se leían como fotos repetidas.
 */
const MOMENTS = [
  { title: 'Firmás tranquilo', body: 'Con tu escribano y cada papel explicado antes de la firma.' },
  { title: 'Recibís las llaves', body: 'Sabés qué firmaste, cuánto pagaste y qué sigue.' },
  { title: 'Te mudás contento', body: 'Con los papeles en orden y sabiendo qué sigue.' },
] as const

export function HomeMoments() {
  return (
    <Section width="wide">
      <div className="on-night relative isolate mx-auto grid max-w-6xl overflow-hidden rounded-[2rem] bg-brand-950 text-white lg:grid-cols-2">
        <NightGlow />
        <div className="relative aspect-square">
          <Image src="/marketing/portada/3d/casa.webp" alt="Una casa moderna con las luces prendidas, jardín y pileta" fill unoptimized sizes="(min-width: 1024px) 576px, 100vw" className="portada-flota object-contain p-6 sm:p-10" />
        </div>
        <div className="flex flex-col justify-center p-7 sm:p-10 lg:p-14">
          <div><Eyebrow tone="light">Lo que buscamos</Eyebrow></div>
          <h2 className="font-display mt-4 text-3xl font-extrabold leading-[1.08] text-balance md:text-4xl">
            Que llegues al final de la operación con calma.
          </h2>
          <ul className="mt-8 divide-y divide-white/15">
            {MOMENTS.map(m => (
              <li key={m.title} className="py-5">
                <p className="font-display text-lg font-bold">{m.title}</p>
                <p className="mt-1 leading-relaxed text-slate-300">{m.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  )
}
