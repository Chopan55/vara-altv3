import { useId } from 'react'
import Link from 'next/link'
import { FAQS, type Faq } from '@/lib/faq/faq'
import { FaqList } from '@/components/home/FaqList'

/**
 * Preguntas frecuentes de una página pública. Reusa las respuestas ya escritas a mano en `FAQS`
 * (no hay texto nuevo): cada página elige las que más frenan a quien está ahí y linkea a todas.
 * Sin FAQPage acá: ese dato estructurado va solo en /preguntas-frecuentes.
 */
export function PageFaq({ questions, title = 'Preguntas frecuentes', className = 'mt-12' }: { questions: string[]; title?: string; className?: string }) {
  const items = questions.map(q => FAQS.find(f => f.q === q)).filter((f): f is Faq => Boolean(f))
  const titleId = useId()
  if (items.length === 0) return null
  return (
    <section aria-labelledby={titleId} className={className}>
      <h2 id={titleId} className="text-lg font-extrabold text-slate-900">{title}</h2>
      <FaqList items={items} className="mt-4" />
      <p className="mt-4 text-sm">
        <Link href="/preguntas-frecuentes" className="font-semibold text-brand-700 hover:underline">Ver todas las preguntas</Link>
      </p>
    </section>
  )
}
