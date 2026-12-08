import { useId } from 'react'
import { FAQS, type Faq } from '@/lib/faq/faq'
import { FaqList } from '@/components/home/FaqList'

/**
 * Preguntas frecuentes de una página pública. Reusa las respuestas ya escritas a mano en `FAQS`
 * (no hay texto nuevo): cada página elige las que más frenan a quien está ahí.
 */
export function PageFaq({ questions, title = 'Preguntas frecuentes', className = 'mt-12' }: { questions: string[]; title?: string; className?: string }) {
  const items = questions.map(q => FAQS.find(f => f.q === q)).filter((f): f is Faq => Boolean(f))
  const titleId = useId()
  if (items.length === 0) return null
  return (
    <section aria-labelledby={titleId} className={className}>
      <h2 id={titleId} className="text-lg font-extrabold text-slate-900">{title}</h2>
      <FaqList items={items} className="mt-4" />
    </section>
  )
}
