import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { HOME_MEASUREMENT as M, num } from '@/data/homeMeasurement'
import { formatCopiedAt } from '@/data/exampleListing'
import { priceHeadline } from '@/lib/analysis/priceHeadline'

// Escala de la regla: del aviso parecido más barato al más caro, con aire a cada lado.
const SCALE_MIN = 100_000
const SCALE_MAX = 215_000
const pos = (v: number) => `${Math.min(100, Math.max(0, ((v - SCALE_MIN) / (SCALE_MAX - SCALE_MIN)) * 100))}%`

/**
 * Tarjeta de la portada: la medición real de un aviso, en código (no una captura).
 * Sigue las piezas de la marca Medida: Veredicto (palabra + cifra + qué hacer), Regla (un punto por
 * aviso parecido, la mediana en tinta y el aviso medido en menta oscura) y Cifras (etiqueta a la izquierda,
 * número a la derecha). Toda la tarjeta abre el análisis completo.
 * Color del aviso: diseño Noche. Sobre fondo claro la menta #6ee7b7 no se lee, por eso emerald-600/700.
 */
export function HomeMeasurement() {
  const copied = formatCopiedAt(M.example.copiedAt)
  const pct = Math.abs(M.differencePct)
  return (
    <figure data-hide-sticky-cta className="mx-auto mt-14 max-w-2xl md:mt-20">
      <Link href={`/casos/${M.example.id}`}
        aria-label={`Ver la medición completa del aviso de ${M.where}: ${M.currency} ${num(M.asking)}, ${pct} % por debajo de la mediana de ${M.comparables.length} avisos parecidos`}
        className="group block rounded-[var(--radius-card)] border border-line bg-white p-4 text-left transition hover:border-brand-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-600 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-xs text-ink-soft">
          <span className="font-semibold text-ink">{M.where}</span>
          <span>{M.facts}</span>
        </div>

        {/* Veredicto: la palabra, la cifra y qué hacer */}
        <p className="mt-4 inline-flex items-center gap-2 rounded-md bg-[#e8effb] px-2 py-1 text-xs font-semibold text-[#1d5fd1]">
          <span className="h-2 w-2 rounded-full bg-[#1d5fd1]" aria-hidden="true" />
          Abajo de la zona
        </p>
        <p className="font-display mt-2 text-2xl font-extrabold leading-tight text-ink text-balance sm:text-3xl">
          {priceHeadline({ differencePct: M.differencePct, sampleSize: M.comparables.length })}
        </p>
        <p className="mt-2 text-sm text-ink-soft">
          Antes de ofertar, pregunta por qué: el aviso no dice {M.missing}, y eso puede explicar la diferencia.
        </p>

        {/* Regla: dónde cae este aviso entre los parecidos */}
        <div className="mt-8" aria-hidden="true">
          <div className="relative h-10">
            <span className="absolute bottom-full mb-1 -translate-x-1/2 whitespace-nowrap font-mono text-[11px] font-semibold text-emerald-700" style={{ left: pos(M.asking) }}>
              Este aviso {num(M.asking)}
            </span>
            <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-slate-300" />
            <span className="absolute top-1/2 h-3 -translate-y-1/2 rounded-sm bg-slate-200" style={{ left: pos(M.bandLow), right: `calc(100% - ${pos(M.bandHigh)})` }} />
            {M.comparables.map(c => (
              <span key={c} className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-slate-500" style={{ left: pos(c) }} />
            ))}
            <span className="absolute top-1 bottom-1 w-0.5 -translate-x-1/2 bg-ink" style={{ left: pos(M.median) }} />
            <span className="absolute inset-y-0 w-1 -translate-x-1/2 rounded-sm bg-emerald-600" style={{ left: pos(M.asking) }} />
          </div>
          <div className="relative mt-1 h-4 font-mono text-[11px] text-ink-soft">
            <span className="absolute left-0 hidden sm:inline">{num(M.comparables[0])}</span>
            <span className="absolute -translate-x-1/2 whitespace-nowrap font-semibold text-ink" style={{ left: pos(M.median) }}>mediana {num(M.median)}</span>
            <span className="absolute right-0 hidden sm:inline">{num(M.comparables[M.comparables.length - 1])}</span>
          </div>
        </div>
        <p className="mt-2 text-xs text-ink-soft">
          Cada punto es un aviso parecido de la zona, en {M.currency}. Son precios pedidos, no de venta.
        </p>

        {/* Cifras */}
        <dl className="mt-5 divide-y divide-line border-y border-line text-sm">
          <div className="flex items-baseline justify-between gap-3 py-2.5">
            <dt className="text-ink-soft">Precio publicado</dt>
            <dd className="font-mono font-semibold tabular-nums text-ink">{M.currency} {num(M.asking)}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-3 py-2.5">
            <dt className="text-ink-soft">Mediana de los parecidos</dt>
            <dd className="font-mono tabular-nums text-ink">{M.currency} {num(M.median)}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-3 py-2.5">
            <dt className="text-ink-soft">Total con gastos de compra <span className="whitespace-nowrap">(estimado)</span></dt>
            <dd className="whitespace-nowrap text-right font-mono tabular-nums text-ink">{M.currency} {num(M.totalMin)}–{num(M.totalMax)}</dd>
          </div>
        </dl>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p className="text-xs text-ink-soft">Confianza baja: hubo que ampliar la búsqueda a barrios vecinos.</p>
          <span className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand-700 group-hover:underline">
            Ver los {M.comparables.length} avisos y el análisis <ArrowRight size={15} aria-hidden="true" />
          </span>
        </div>
      </Link>
      <figcaption className="mt-3 text-xs text-ink-soft">
        Análisis real de VARA sobre un aviso de {M.example.portal} copiado el {copied}. Puede que ya no esté publicado. Es una referencia para negociar, no una tasación.
      </figcaption>
    </figure>
  )
}
