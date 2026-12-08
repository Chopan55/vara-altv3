import Image from 'next/image'

/** Banner oscuro con humor medido: el único de la portada. */
export function LlavecitaBanner() {
  return (
    <section aria-label="Clavi, guía de VARA" className="px-5 py-6 md:px-8">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 rounded-[var(--radius-panel)] border border-cream-line bg-cream-card px-6 py-8 text-center text-brand-900 shadow-[0_18px_40px_rgba(38,42,86,0.08)] sm:flex-row sm:text-left md:px-10">
        <Image src="/vara/clavi.png" alt="Clavi, la guía de VARA" width={160} height={160} className="vara-avatar-float size-28 shrink-0 object-contain drop-shadow-[0_12px_18px_rgba(38,42,86,0.18)] md:size-32" />
        <div>
          <p className="font-display text-2xl font-extrabold leading-tight text-balance md:text-3xl">Te marco el camino. Las decisiones, vos.</p>
          <p className="mt-2 text-ink-soft">Tu escribano tiene la última palabra y VARA te deja los papeles y las preguntas listas.</p>
        </div>
      </div>
    </section>
  )
}
