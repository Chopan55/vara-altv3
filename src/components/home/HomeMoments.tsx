import Image from 'next/image'
import { Section } from '@/components/ui/Section'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { LoopVideo } from '@/components/ui/LoopVideo'

/**
 * Lo que VARA busca que se sienta al final: una sola escena (la puerta que se abre) y tres momentos en texto.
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
      <div className="on-night mx-auto grid max-w-6xl overflow-hidden rounded-[2rem] bg-brand-950 text-white lg:grid-cols-2">
        <div className="relative aspect-[4/5]" role="img" aria-label="Una puerta de madera se abre y sale luz">
          <Image src="/marketing/portada/puerta.webp" alt="" fill unoptimized sizes="(min-width: 1024px) 576px, 100vw" className="object-cover" />
          <LoopVideo src="/marketing/portada/puerta.mp4" loop={false} className="absolute inset-0 h-full w-full object-cover" />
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
