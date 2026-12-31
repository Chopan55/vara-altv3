import Image from 'next/image'
import { PastelCard, type PastelTone } from '@/components/ui/PastelCard'
import './portada.css'

/** Lo que sigue después del análisis, hasta la escritura. En celular se desliza; en compu entran las cuatro. */
const STEPS: { img: string; tone: PastelTone; title: string; body: string }[] = [
  { img: 'visita', tone: 'mint', title: 'Preparás la visita', body: 'Llevás la lista de qué mirar. Si querés, VARA Visit te acompaña.' },
  { img: 'papeles', tone: 'lilac', title: 'Revisás los papeles', body: 'Sabés qué pedir y qué preguntarle a tu escribano o notario.' },
  { img: 'oferta', tone: 'sand', title: 'Armás la oferta', body: 'Con argumentos y el precio de avisos parecidos a la vista.' },
  { img: 'escritura', tone: 'sky', title: 'Escriturás', body: 'Sabés cuánto dinero llevar al cierre y qué documentos hacen falta.' },
]

export function HomeSteps() {
  return (
    <section aria-labelledby="pasos" className="pb-2 pt-14 md:pt-20">
      <div className="mx-auto max-w-6xl px-5">
        <h2 id="pasos" className="font-display text-3xl font-extrabold tracking-tight text-brand-900 text-balance md:text-4xl">Y sigue con vos hasta la escritura.</h2>
        <p className="mt-3 max-w-2xl text-ink-soft">También acompaña a quien vende. La revisión legal la hace tu escribano o notario.</p>
      </div>
      <ul tabIndex={0} aria-label="Pasos de una compra" className="portada-riel mx-auto mt-8 flex max-w-6xl snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-4 lg:grid lg:grid-cols-4">
        {STEPS.map(s => (
          <PastelCard as="li" key={s.img} tone={s.tone} className={`flex w-[78%] max-w-xs shrink-0 snap-start flex-col p-3 lg:w-auto ${s.img === 'oferta' ? '!bg-amber-100' : ''}`}>
            <div className="px-3 pb-5 pt-3">
              <h3 className="font-display text-xl font-bold text-ink">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink">{s.body}</p>
            </div>
            <div className="relative mt-auto aspect-square overflow-hidden rounded-[1.25rem] bg-brand-900">
              <Image src={`/marketing/portada/${s.img}.webp`} alt="" fill unoptimized sizes="300px" className="object-cover object-bottom" />
            </div>
          </PastelCard>
        ))}
      </ul>
    </section>
  )
}
