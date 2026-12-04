'use client'

import { useEffect } from 'react'
import { useBrowserValue } from '@/hooks/useHydrated'
import Link from 'next/link'
import { ExternalLink, Check, TriangleAlert } from 'lucide-react'
import { Glyph } from '@/components/ui/Glyph'
import { decodeShared, type SharedAnalysis } from '@/lib/analysis/share'
import { sharedCost } from '@/lib/analysis/sharedCost'
import { sellerQuestions } from '@/lib/analysis/sellerQuestions'
import { trackFunnel } from '@/lib/funnel/track'
import { rangeText } from '@/components/buy-v3/Highlights'
import { CONFIDENCE_TEXT, POSITION_TEXT, money, moneyK } from '@/components/buy-v3/format'

/**
 * Vista de un análisis compartido.
 *
 * El contenido viaja en el fragmento de la URL (`#d=…`): no pasa por ningún
 * servidor ni se guarda. Es entrada no confiable: `decodeShared` la valida y
 * acá todo se muestra como texto.
 */
export default function CompartidoPage() {
  // undefined = todavía no se leyó el fragmento (solo existe en el navegador).
  const data = useBrowserValue<SharedAnalysis | null | undefined>(() => {
    const m = window.location.hash.match(/[#&]d=([A-Za-z0-9_-]+)/)
    return m ? decodeShared(m[1]) : null
  }, undefined)

  // Un link compartido que se abre bien es la vuelta del círculo: alguien nuevo ve VARA.
  const opened = data !== undefined && data !== null
  useEffect(() => { if (opened) trackFunnel('shared_view') }, [opened])

  // El "noindex" está en el layout (metadata): no se indexan links compartidos.

  if (data === undefined) {
    return <div className="mx-auto mt-24 h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-slate-500" />
  }

  if (data === null) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16">
        <h1 className="text-xl font-semibold text-slate-900">Este link no se pudo abrir</h1>
        <p className="mt-2 text-slate-600">Puede estar incompleto o ser de una versión anterior. Pedile a quien te lo mandó que lo comparta de nuevo.</p>
      </main>
    )
  }

  const cost = sharedCost(data)
  const questions = sellerQuestions({ country: data.country ?? 'AR', hasCommonCharges: data.common })

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      <p className="mb-5 rounded-xl bg-slate-100 px-3 py-2 text-xs text-slate-600">
        Te compartieron este análisis. VARA lo armó a partir de un aviso publicado; nunca te va a pedir plata ni datos por un link.
      </p>
      <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">Análisis de VARA</p>
      <h1 className="mt-1 text-2xl font-semibold text-slate-900">{data.title}</h1>
      {data.where && <p className="text-slate-500">{data.where}</p>}
      {data.price && <p className="mt-1 font-medium text-slate-800">{money(data.price.a, data.price.c)}</p>}

      {cost?.totalRange && (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Lo que se paga en total</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
            {rangeText(cost.totalRange.min, cost.totalRange.max, cost.totalRange.currency)}
          </p>
          <ul className="mt-3 space-y-1 text-sm text-slate-600">
            {cost.lines.filter(l => l.kind === 'ESTIMATED' && l.min !== null && l.max !== null).map(l => (
              <li key={l.id} className="flex justify-between gap-3">
                <span>{l.label}</span>
                <span className="shrink-0 tabular-nums">{rangeText(l.min!, l.max!, l.currency)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-slate-500">
            Calculado por VARA sobre el precio publicado. {cost.assumptions.slice(0, 2).join(' ')}
          </p>
        </section>
      )}

      <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
        <p className="text-xl font-semibold leading-snug text-slate-900">{data.headline}</p>
        <p className="mt-3 text-slate-700">{data.priceText}</p>
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          <span className="rounded-full bg-slate-100 px-3 py-1">Precio publicado: {POSITION_TEXT[data.position]}</span>
          <span className="rounded-full bg-slate-100 px-3 py-1">Confianza: {CONFIDENCE_TEXT[data.confidence]}</span>
          {data.range && (
            <span className="rounded-full bg-slate-100 px-3 py-1">
              Rango comparable: {moneyK(data.range.lo, data.range.c)} – {moneyK(data.range.hi, data.range.c).replace(`${data.range.c} `, '')}
            </span>
          )}
        </div>
        <p className="mt-3 text-xs text-slate-500">Son precios pedidos en avisos publicados, no precios de venta.</p>
      </div>

      <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
        <h2 className="text-base font-semibold text-slate-900">Preguntale esto al vendedor sí o sí</h2>
        <ol className="mt-3 space-y-3">
          {questions.map((q, i) => (
            <li key={q.id} className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">{i + 1}</span>
              <div>
                <p className="text-sm font-medium text-slate-900">{q.question}</p>
                <p className="text-xs text-slate-500">{q.why}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {data.matches.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold text-slate-900">Avisos con los que se comparó</h2>
          <ul className="mt-3 space-y-2">
            {data.matches.map((m, i) => (
              <li key={i} className="rounded-xl border border-slate-200 bg-white">
                <details className="p-4">
                  <summary className="cursor-pointer list-none">
                    <span className="font-semibold text-slate-900">{m.price && m.cur ? money(m.price, m.cur) : 'Sin precio'}</span>
                    <span className="text-sm text-slate-500"> · {[m.where, m.beds ? `${m.beds} dorm.` : null, m.cov ? `${m.cov} m² cub.` : null].filter(Boolean).join(' · ')}</span>
                    <span className="float-right text-sm font-semibold text-brand-700">{m.score}</span>
                  </summary>
                  <ul className="mt-3 space-y-1 text-sm text-slate-700">
                    {m.reasons.map(r => <li key={r} className="flex items-start gap-1.5"><Glyph icon={Check} tone="ok" size={14} className="mt-0.5" />{r}</li>)}
                    {m.diffs.map(r => <li key={r} className="text-amber-700 flex items-start gap-1.5"><Glyph icon={TriangleAlert} tone="warn" size={14} className="mt-0.5" />{r}</li>)}
                    {m.fresh && <li className="text-slate-500">{m.fresh}</li>}
                  </ul>
                  {m.url && (
                    <a href={m.url} target="_blank" rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline">
                      Ver el aviso en {m.src || 'el portal'} <ExternalLink size={12} />
                    </a>
                  )}
                </details>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.checks.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold text-slate-900">Qué miraría antes de avanzar</h2>
          <ul className="mt-3 space-y-2">
            {data.checks.map(c => (
              <li key={c.title} className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="font-medium text-slate-900">{c.title}</p>
                <p className="mt-1 text-sm text-slate-600">{c.reason}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.missing.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold text-slate-900">Qué falta confirmar</h2>
          <p className="mt-2 text-slate-700">{data.missing.join(', ')}.</p>
          {data.question && <p className="mt-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-800">{data.question}</p>}
        </section>
      )}

      <div className="mt-12 rounded-2xl bg-slate-900 p-6 text-center text-white">
        <p className="text-lg font-semibold">¿Estás mirando otra propiedad?</p>
        <p className="mt-1 text-sm text-slate-300">Pegá el link del aviso y en segundos ves cuánto sale de verdad. Gratis y sin cuenta.</p>
        <Link href="/analizar?ref=share" className="mt-4 inline-block rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-100">
          Analizar un aviso
        </Link>
      </div>
    </main>
  )
}
