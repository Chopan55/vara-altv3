import Image from 'next/image'

/** Banner oscuro con humor medido: el único de la portada. */
export function LlavecitaBanner() {
  return (
    <section aria-label="Llavecita" className="px-5 py-6 md:px-8">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 rounded-[var(--radius-panel)] bg-night px-6 py-8 text-center text-white sm:flex-row sm:text-left md:px-10">
        <Image src="/vara/llavecita/pulgar.jpg" alt="Llavecita con el pulgar arriba" width={140} height={140} className="size-28 shrink-0 rounded-[var(--radius-panel)] md:size-32" />
        <div>
          <p className="font-display text-2xl font-extrabold leading-tight text-balance md:text-3xl">Las decisiones las tomás vos.</p>
          <p className="mt-2 text-brand-200">VARA te ayuda a preparar los documentos y las preguntas. La revisión legal corresponde a tu escribano o notario.</p>
        </div>
      </div>
    </section>
  )
}
