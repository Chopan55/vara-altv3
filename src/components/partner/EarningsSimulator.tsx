'use client'
import { useState } from 'react'
import { TrendingUp } from 'lucide-react'
import {
  VISIT_MARKETS, PRICES_PENDING_CONFIRMATION, VARA_COMMISSION_RATE, TIER_PRICE_PREMIUM,
  bandsFor, bandFor, maxRateFor, payoutSplit, tierLabel,
  type VisitMarketCurrency, type PartnerTier,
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
 * - El nivel solo cambia el tope de la tarifa (TIER_PRICE_PREMIUM). No hay bandas por zona todavía:
 *   el selector es por país, no por barrio.
 * - Impuestos: no se estiman. Dependen del régimen de cada persona y no hay dato confiable.
 */

const VISITS_PER_WEEK = [1, 2, 3, 4, 6, 8, 10]
/** Un mes = 4 semanas. Redondea para abajo a propósito (un mes tiene un poco más de 4 semanas). */
const WEEKS_PER_MONTH = 4
const COMMISSION_PCT = `${Math.round(VARA_COMMISSION_RATE * 100)}%`
const TIERS: PartnerTier[] = ['VERIFIED', 'PRO', 'EXPERT', 'ELITE']

function rangeFor(currency: VisitMarketCurrency, tier: PartnerTier) {
  const bands = bandsFor(currency)
  const min = Math.min(...bands.map(b => b.minPrice))
  const max = Math.max(...bands.map(b => maxRateFor(b.durationMinutes, tier, currency)))
  // Paso redondo según la escala de la moneda: de a $1.000 en ARS, de a $10 en MXN.
  const step = max >= 10_000 ? 1_000 : 10
  return { bands, min, max, step, def: bandFor(60, currency).defaultPrice }
}

export function EarningsSimulator() {
  const [currency, setCurrency] = useState<VisitMarketCurrency>(VISIT_MARKETS[0].currency)
  const [tier, setTier] = useState<PartnerTier>('VERIFIED')
  const [perWeek, setPerWeek] = useState(2)
  const [rate, setRate] = useState(() => rangeFor(VISIT_MARKETS[0].currency, 'VERIFIED').def)
  const r = rangeFor(currency, tier)
  const safeRate = Math.min(Math.max(rate, r.min), r.max)
  const money = (n: number) => formatVisitPrice(n, currency)
  const monthly = perWeek * WEEKS_PER_MONTH
  const split = payoutSplit(monthly * safeRate)
  const conservative = payoutSplit(Math.floor(monthly / 2) * safeRate)

  function pickMarket(c: VisitMarketCurrency) {
    setCurrency(c)
    setRate(rangeFor(c, tier).def)
  }

  const chip = (active: boolean) =>
    'rounded-xl px-3 py-2 text-sm font-semibold ring-1 transition-colors ' +
    (active ? 'bg-white text-slate-900 ring-white' : 'bg-white/5 text-slate-200 ring-white/20 hover:bg-white/10')

  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-6 text-white shadow-2xl backdrop-blur sm:p-8">
      <div className="grid gap-8 md:grid-cols-2">
        <div className="space-y-6">
          <fieldset>
            <legend className="text-sm font-semibold text-slate-200">País donde trabajás</legend>
            <div className="mt-2 flex gap-2">
              {VISIT_MARKETS.map(m => (
                <button key={m.country} type="button" aria-pressed={currency === m.currency}
                  onClick={() => pickMarket(m.currency)} className={chip(currency === m.currency) + ' flex-1'}>
                  {m.label} <span className="font-normal opacity-70">({m.currency})</span>
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold text-slate-200">Visitas por semana</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {VISITS_PER_WEEK.map(n => (
                <button key={n} type="button" aria-pressed={perWeek === n} onClick={() => setPerWeek(n)}
                  className={chip(perWeek === n) + ' min-w-11 tabular-nums'}>
                  {n}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-slate-400">Elegís cuántas aceptar y cuándo. VARA no te asigna un mínimo.</p>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold text-slate-200">Tu nivel</legend>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {TIERS.map(t => (
                <button key={t} type="button" aria-pressed={tier === t} onClick={() => setTier(t)}
                  className={chip(tier === t) + ' px-1 text-xs sm:text-sm'}>
                  {tierLabel(t)}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-slate-400">
              {TIER_PRICE_PREMIUM[tier] > 1
                ? `Puede cobrar hasta un ${Math.round((TIER_PRICE_PREMIUM[tier] - 1) * 100)}% por encima del tope de la banda.`
                : 'Cobra dentro de la banda base. Los niveles se ganan con visitas, calificaciones y puntualidad.'}
            </p>
          </fieldset>

          <div>
            <label htmlFor="sim-rate" className="flex items-baseline justify-between text-sm font-semibold text-slate-200">
              Tu tarifa por visita
              <span className="text-2xl font-extrabold text-white tabular-nums">{money(safeRate)}</span>
            </label>
            <input
              id="sim-rate" type="range" min={r.min} max={r.max} step={r.step} value={safeRate}
              onChange={e => setRate(Number(e.target.value))}
              className="mt-3 w-full accent-amber-300"
            />
            <p className="mt-1 text-xs text-slate-400">
              Bandas de VARA: {r.bands.map(b => `${b.durationMinutes} min ${formatBandRange(b.minPrice, b.maxPrice, currency)}`).join(' · ')}.
              {PRICES_PENDING_CONFIRMATION && ' Montos de referencia, todavía no definitivos.'}
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-center gap-4">
          <div className="rounded-2xl bg-gradient-to-br from-emerald-400/20 to-teal-300/10 p-6 ring-1 ring-emerald-300/30">
            <p className="flex items-center gap-2 text-sm font-semibold text-emerald-200">
              <TrendingUp size={16} aria-hidden="true" /> Lo que te queda por mes (estimado)
            </p>
            <p aria-live="polite" className="font-display mt-2 text-4xl font-black tracking-tight text-white tabular-nums sm:text-5xl">
              {money(split.partner)}
              <span className="ml-1 text-base font-semibold text-emerald-200">/ mes</span>
            </p>
            <dl className="mt-4 space-y-1.5 text-sm tabular-nums">
              <div className="flex justify-between gap-3 text-slate-200">
                <dt>Pagan los clientes ({monthly} visitas × {money(safeRate)})</dt><dd>{money(split.total)}</dd>
              </div>
              <div className="flex justify-between gap-3 text-slate-300">
                <dt>VARA retiene {COMMISSION_PCT}</dt><dd>− {money(split.vara)}</dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-white/15 pt-1.5 font-semibold text-white">
                <dt>VARA te transfiere</dt><dd>{money(split.partner)}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/15">
            <p className="text-sm font-semibold text-slate-200">Escenario conservador</p>
            <p className="mt-1 text-xs text-slate-400">
              Si llegan la mitad de las visitas ({Math.floor(monthly / 2)} por mes): te quedan{' '}
              <strong className="text-white tabular-nums">{money(conservative.partner)}</strong>.
            </p>
          </div>

          <p className="rounded-2xl border border-amber-200/40 bg-amber-200/10 p-4 text-xs leading-relaxed text-amber-50">
            <strong className="font-bold">Es una simulación, no una promesa.</strong> Está calculada con {WEEKS_PER_MONTH} semanas por mes,
            antes de impuestos y de tus gastos (traslados, tiempo). La cantidad de visitas depende de la demanda, tu zona,
            tu disponibilidad y tu nivel: VARA no garantiza visitas ni montos.
          </p>
        </div>
      </div>
    </div>
  )
}
