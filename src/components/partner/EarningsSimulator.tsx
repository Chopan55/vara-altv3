'use client'
import { useState } from 'react'
import { TrendingUp } from 'lucide-react'
import {
  VISIT_MARKETS, PRICES_PENDING_CONFIRMATION, VARA_COMMISSION_RATE,
  bandsFor, bandFor, maxRateFor, payoutSplit, type VisitMarketCurrency,
} from '@/types/varaVisit'
import { formatVisitPrice, formatBandRange } from '@/lib/varaVisit/pricing'

/**
 * Simulador de facturación para la landing de Visit Partners.
 *
 * Reglas (Pancho + revisión de Codex, 2026-12-04; modelo de cobro 2026-12-12):
 * - Es una cuenta, no una promesa: dice «simulación» y «antes de impuestos y gastos».
 * - Muestra lo que paga el cliente, el 5% que retiene VARA y lo que le queda al partner
 *   (VARA_COMMISSION_RATE y payoutSplit, la misma fuente que el resto del producto).
 * - Moneda por país: ARS en Argentina, MXN en México. Montos de PRICE_BANDS_BY_CURRENCY,
 *   provisorios hasta que Pancho los confirme (PRICES_PENDING_CONFIRMATION).
 */

const MIN_VISITS = 1
const MAX_VISITS = 40
const COMMISSION_PCT = `${Math.round(VARA_COMMISSION_RATE * 100)}%`

function rangeFor(currency: VisitMarketCurrency) {
  const bands = bandsFor(currency)
  const min = Math.min(...bands.map(b => b.minPrice))
  const max = Math.max(...bands.map(b => maxRateFor(b.durationMinutes, 'ELITE', currency)))
  // Paso redondo según la escala de la moneda: de a $1.000 en ARS, de a $10 en MXN.
  const step = max >= 10_000 ? 1_000 : 10
  return { bands, min, max, step, def: bandFor(60, currency).defaultPrice }
}

export function EarningsSimulator() {
  const [currency, setCurrency] = useState<VisitMarketCurrency>(VISIT_MARKETS[0].currency)
  const [visits, setVisits] = useState(8)
  const [rate, setRate] = useState(() => rangeFor(VISIT_MARKETS[0].currency).def)
  const r = rangeFor(currency)
  const money = (n: number) => formatVisitPrice(n, currency)
  const split = payoutSplit(visits * rate)

  function pickMarket(c: VisitMarketCurrency) {
    setCurrency(c)
    setRate(rangeFor(c).def)
  }

  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-6 text-white shadow-2xl backdrop-blur sm:p-8">
      <div className="grid gap-8 md:grid-cols-2">
        <div className="space-y-7">
          <div role="radiogroup" aria-label="País donde trabajás" className="flex gap-2">
            {VISIT_MARKETS.map(m => (
              <button key={m.country} type="button" role="radio" aria-checked={currency === m.currency}
                onClick={() => pickMarket(m.currency)}
                className={
                  'flex-1 rounded-xl px-3 py-2 text-sm font-semibold ring-1 transition-colors ' +
                  (currency === m.currency
                    ? 'bg-white text-slate-900 ring-white'
                    : 'bg-white/5 text-slate-200 ring-white/20 hover:bg-white/10')
                }>
                {m.label} <span className="font-normal opacity-70">({m.currency})</span>
              </button>
            ))}
          </div>
          <div>
            <label htmlFor="sim-visits" className="flex items-baseline justify-between text-sm font-semibold text-slate-200">
              Visitas que aceptás por mes
              <span className="text-2xl font-extrabold text-white tabular-nums">{visits}</span>
            </label>
            <input
              id="sim-visits" type="range" min={MIN_VISITS} max={MAX_VISITS} step={1} value={visits}
              onChange={e => setVisits(Number(e.target.value))}
              className="mt-3 w-full accent-amber-300"
            />
            <p className="mt-1 text-xs text-slate-400">Elegís cuántas aceptar y cuándo. VARA no te asigna un mínimo.</p>
          </div>
          <div>
            <label htmlFor="sim-rate" className="flex items-baseline justify-between text-sm font-semibold text-slate-200">
              Tu tarifa por visita (ejemplo)
              <span className="text-2xl font-extrabold text-white tabular-nums">{money(rate)}</span>
            </label>
            <input
              id="sim-rate" type="range" min={r.min} max={r.max} step={r.step} value={rate}
              onChange={e => setRate(Number(e.target.value))}
              className="mt-3 w-full accent-amber-300"
            />
            <p className="mt-1 text-xs text-slate-400">
              Tu tarifa real la definís dentro de las bandas que publica VARA:{' '}
              {r.bands.map(b => `${b.durationMinutes} min ${formatBandRange(b.minPrice, b.maxPrice, currency)}`).join(' · ')}.
              Los niveles altos pueden cobrar un poco más.
              {PRICES_PENDING_CONFIRMATION && ' Montos de referencia, todavía no definitivos.'}
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-center rounded-2xl bg-gradient-to-br from-emerald-400/20 to-teal-300/10 p-6 ring-1 ring-emerald-300/30">
          <p className="flex items-center gap-2 text-sm font-semibold text-emerald-200">
            <TrendingUp size={16} aria-hidden="true" /> Lo que te queda por mes (estimado)
          </p>
          <p aria-live="polite" className="font-display mt-2 text-4xl font-black tracking-tight text-white tabular-nums sm:text-5xl">
            {money(split.partner)}
            <span className="ml-1 text-base font-semibold text-emerald-200">/ mes</span>
          </p>
          <dl className="mt-4 space-y-1.5 text-sm tabular-nums">
            <div className="flex justify-between gap-3 text-slate-200">
              <dt>Pagan los clientes ({visits} × {money(rate)})</dt><dd>{money(split.total)}</dd>
            </div>
            <div className="flex justify-between gap-3 text-slate-300">
              <dt>VARA retiene {COMMISSION_PCT}</dt><dd>− {money(split.vara)}</dd>
            </div>
            <div className="flex justify-between gap-3 border-t border-white/15 pt-1.5 font-semibold text-white">
              <dt>VARA te transfiere</dt><dd>{money(split.partner)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs leading-relaxed text-slate-300">
            El cliente le paga la visita a VARA; VARA retiene el {COMMISSION_PCT} y te transfiere el resto. Es antes de impuestos y de tus gastos (traslados, tiempo).
            No es una promesa ni un ingreso garantizado: la cantidad de visitas depende de la demanda, tu zona, tu disponibilidad y tu nivel.
          </p>
        </div>
      </div>
    </div>
  )
}
