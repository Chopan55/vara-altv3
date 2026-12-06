import Image from 'next/image'
import { Reveal } from '@/components/ui/Reveal'

/**
 * Comentarios de EJEMPLO. Las personas, los nombres y los textos son inventados y las caras se generaron con IA.
 * No son clientes reales: el cartel de la sección lo dice a la vista. Cuando haya opiniones reales, se reemplazan.
 */
const VOICES = [
  {
    name: 'Laura', role: 'Compra su primer depto', img: '/marketing/ia/laura.webp', alt: 'Retrato de ejemplo de una mujer sonriendo, generado con IA',
    quote: 'Me daba pánico equivocarme con los papeles. VARA me los ordenó y me dejó las preguntas listas para el escribano. Llegué más tranquila.',
  },
  {
    name: 'Martín', role: 'Vende su casa', img: '/marketing/ia/martin.webp', alt: 'Retrato de ejemplo de un hombre sonriendo, generado con IA',
    quote: 'Pude comparar ofertas sin que nadie tenga interés en que cierre rápido. Me sentí acompañado, no empujado.',
  },
  {
    name: 'Ana y Diego', role: 'Se mudan con sus hijos', img: '/marketing/ia/ana-diego.webp', alt: 'Foto de ejemplo de una familia con dos chicos, generada con IA',
    quote: 'Éramos cuatro cabezas distintas mirando avisos. VARA nos ayudó a ordenar qué nos gustaba a cada uno y a decidir juntos, sin pelearnos.',
  },
  {
    name: 'Marta', role: 'Vende para mudarse más cerca de su familia', img: '/marketing/ia/marta.webp', alt: 'Retrato de ejemplo de una mujer sonriendo, generado con IA',
    quote: 'Yo no sé nada de internet y me explicaron todo paso a paso. Quería saber qué venía después, y lo tenía claro.',
  },
  {
    name: 'Gonzalo', role: 'Recibe las llaves de su primer depto', img: '/marketing/ia/gonzalo.webp', alt: 'Retrato de ejemplo de un hombre joven con unas llaves, generado con IA',
    quote: 'Nadie en mi familia había comprado antes. Cada paso tenía su explicación y yo sabía qué firmaba y por qué.',
  },
  {
    name: 'Rosa y Carlos', role: 'Pasan de casa a depto', img: '/marketing/ia/rosa-carlos.webp', alt: 'Retrato de ejemplo de una pareja mayor sonriendo, generado con IA',
    quote: 'La casa nos quedó grande. Queríamos algo más cómodo y que no nos apuren. Nos ayudaron a ir a nuestro ritmo.',
  },
  {
    name: 'Julieta', role: 'Vende para comprar más grande', img: '/marketing/ia/julieta.webp', alt: 'Retrato de ejemplo de una mujer joven sonriendo, generado con IA',
    quote: 'Vender y comprar a la vez me tenía mareada. Ver las dos operaciones juntas, con lo que faltaba de cada una, me ordenó la cabeza.',
  },
  {
    name: 'Nicolás', role: 'Vende y compra a la vez', img: '/marketing/ia/nicolas.webp', alt: 'Retrato de ejemplo de un hombre sonriendo, generado con IA',
    quote: 'Lo que más valoré fue la claridad: qué papeles faltaban, qué podía esperar y qué le tenía que preguntar al escribano.',
  },
]

export function ExampleVoices() {
  return (
    <section id="ejemplos" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-14 md:px-8">
      <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">Cómo se siente</p>
      <h2 className="font-display mt-2 text-3xl font-extrabold text-brand-900 text-balance md:text-4xl">Comprar o vender, sin los nervios.</h2>
      <p className="mt-3 max-w-2xl text-ink-soft">Así queremos que se sienta usar VARA. Estos son escenarios de ejemplo, no opiniones de clientes reales.</p>
      <p className="mt-3 inline-block rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-800">Ejemplos ilustrativos · personas y textos inventados · caras generadas con IA</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {VOICES.map((v, i) => (
          <Reveal key={v.name} delay={i * 100}>
            <figure className="flex h-full flex-col rounded-2xl border border-line bg-white p-5 shadow-sm">
              <blockquote className="flex-1 text-[15px] leading-relaxed text-brand-900">“{v.quote}”</blockquote>
              <figcaption className="mt-5 flex items-center gap-3">
                <Image src={v.img} alt={v.alt} width={72} height={72} className="h-[72px] w-[72px] rounded-full object-cover ring-2 ring-brand-100" />
                <span>
                  <span className="block text-sm font-bold text-brand-900">{v.name}</span>
                  <span className="block text-xs text-ink-soft">{v.role}</span>
                </span>
              </figcaption>
            </figure>
          </Reveal>
        ))}
      </div>
      <p className="mt-4 text-sm text-ink-soft">Ejemplos ilustrativos: las personas y los comentarios son inventados y las caras fueron generadas con IA. No son clientes reales.</p>
    </section>
  )
}
