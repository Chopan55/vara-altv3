import { FaroAvatar } from '@/components/ai/FaroAvatar'
import { NightGlow } from '@/components/ui/NightGlow'

/** Banner oscuro con humor medido: el único de la portada. */
export function LlavecitaBanner() {
  return (
    <section aria-label="Faro, asistente de VARA" className="px-5 py-6 md:px-8">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 relative isolate overflow-hidden rounded-[2rem] bg-night px-6 py-8 text-center text-white sm:flex-row sm:text-left md:px-10">
        <NightGlow />
        <FaroAvatar size={128} />
        <div>
          <p className="font-display text-2xl font-extrabold leading-tight text-balance md:text-3xl">Soy Faro. Las decisiones las tomás vos.</p>
          <p className="mt-2 text-slate-300">VARA te ayuda a preparar los documentos y las preguntas. La revisión legal corresponde a tu escribano o notario.</p>
        </div>
      </div>
    </section>
  )
}
