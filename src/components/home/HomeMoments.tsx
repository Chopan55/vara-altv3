import { Section } from '@/components/ui/Section'
import { Eyebrow } from '@/components/ui/Eyebrow'
import { LoopVideo } from '@/components/ui/LoopVideo'

/**
 * Tres escenas cortas de lo que VARA busca que se sienta: firmar tranquilo, recibir las llaves, mudarse.
 * Son videos ilustrativos generados con IA; se avisa en pantalla. Sin sonido ni texto adentro.
 */
const MOMENTS = [
  { id: 'escribano', title: 'Firmás tranquilo', body: 'Con tu escribano y cada papel explicado antes de la firma.', alt: 'Escena de ejemplo: un escribano revisa documentos con una pareja' },
  { id: 'llaves', title: 'Recibís las llaves', body: 'Sabés qué firmaste, cuánto pagaste y qué sigue.', alt: 'Escena de ejemplo: una mano entrega unas llaves a otra' },
  { id: 'mudanza', title: 'Te mudás contento', body: 'Una operación sin sobresaltos y sin comisión de inmobiliaria.', alt: 'Escena de ejemplo: una pareja se ríe entre cajas de mudanza' },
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
            <div className="relative aspect-video bg-slate-100" role="img" aria-label={m.alt}>
              <LoopVideo src={`/marketing/video/${m.id}.mp4`} poster={`/marketing/video/${m.id}.webp`} className="absolute inset-0 h-full w-full object-cover" />
            </div>
            <div className="p-5">
              <p className="font-display font-bold text-brand-900">{m.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">{m.body}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-center text-xs text-ink-soft">Videos ilustrativos generados con IA. Las personas no existen.</p>
    </Section>
  )
}
