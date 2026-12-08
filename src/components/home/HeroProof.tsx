import { ArrowUpRight, Check, CircleDollarSign, MessageCircleQuestion, Scale } from 'lucide-react'
import Link from 'next/link'

/** Mini resultado visible en el primer viewport: demuestra el producto sin pedir registro. */
export function HeroProof() {
  return (
    <div className="mx-auto mt-5 max-w-2xl rounded-2xl border border-brand-100 bg-white/90 p-4 text-left shadow-[0_14px_40px_rgba(50,52,132,0.10)] sm:p-5" aria-label="Ejemplo del resultado de VARA">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-brand-700">Mirá lo que encuentra VARA</p>
          <p className="mt-1 text-sm font-semibold text-brand-900">Una primera lectura del aviso, antes de decidir.</p>
        </div>
        <Link href="/analizar?ejemplo=1" className="hidden shrink-0 items-center gap-1 text-xs font-bold text-brand-700 hover:text-brand-900 sm:inline-flex">
          Ver ejemplo <ArrowUpRight size={14} aria-hidden="true" />
        </Link>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        <div className="rounded-xl bg-amber-50 p-3">
          <CircleDollarSign size={16} className="text-amber-700" aria-hidden="true" />
          <p className="mt-2 text-[11px] font-semibold text-slate-500">Costo real estimado</p>
          <p className="mt-0.5 text-sm font-extrabold text-slate-900">USD 153.721–155.115</p>
        </div>
        <div className="rounded-xl bg-brand-50 p-3">
          <Scale size={16} className="text-brand-700" aria-hidden="true" />
          <p className="mt-2 text-[11px] font-semibold text-slate-500">Frente al mercado</p>
          <p className="mt-0.5 flex items-center gap-1 text-sm font-extrabold text-brand-900"><Check size={14} aria-hidden="true" /> Dentro del rango</p>
        </div>
        <div className="rounded-xl bg-sky-50 p-3">
          <MessageCircleQuestion size={16} className="text-sky-700" aria-hidden="true" />
          <p className="mt-2 text-[11px] font-semibold text-slate-500">Primera pregunta</p>
          <p className="mt-0.5 text-sm font-extrabold text-slate-900">¿Qué incluyen las expensas?</p>
        </div>
      </div>
      <Link href="/analizar?ejemplo=1" className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:underline sm:hidden">
        Ver el análisis completo <ArrowUpRight size={14} aria-hidden="true" />
      </Link>
    </div>
  )
}
