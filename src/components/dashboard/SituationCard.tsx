'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { MessageCircleHeart } from 'lucide-react'
import { EMPTY_CONTEXT, hasCore } from '@/lib/clientContext'
import { loadClientContext } from '@/lib/supabase/clientContext'

/**
 * Invitación corta a contar la situación personal. Solo aparece si la persona tiene cuenta, la base lo permite
 * y todavía no contó por qué hace la operación ni qué le preocupa. Nunca bloquea nada.
 */
export function SituationCard({ operationId }: { operationId: string }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    let alive = true
    void loadClientContext(operationId).then(r => { if (alive) setShow(r.status === 'ok' && !hasCore(r.context ?? EMPTY_CONTEXT)) })
    return () => { alive = false }
  }, [operationId])
  if (!show) return null
  return (
    <section className="flex items-start gap-3 rounded-2xl border border-brand-100 bg-brand-50/60 p-4">
      <MessageCircleHeart size={20} className="mt-0.5 flex-shrink-0 text-brand-600" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <h2 className="text-sm font-bold text-slate-900">Cuéntanos tu situación</h2>
        <p className="mt-0.5 text-sm text-slate-600">Si quieres, dedica dos minutos a contarle a Faro qué te preocupa y qué es importante para ti. Así podrá adaptar sus recomendaciones.</p>
        <Link href="/mi-situacion" className="mt-2 inline-block text-sm font-semibold text-brand-700 underline">Completar Mi situación</Link>
      </div>
    </section>
  )
}
