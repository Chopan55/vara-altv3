'use client'
import { useState } from 'react'
import { TrendingUp } from 'lucide-react'
import { PRICE_BANDS, bandFor, maxRateFor } from '@/types/varaVisit'
import { formatVisitPrice } from '@/lib/varaVisit/pricing'

/**
 * Simulador de facturación para la landing de Visit Partners.
 *
 * Reglas (Pancho + revisión de Codex, 2026-12-04):
 * - Es una cuenta, no una promesa: dice «simulación» y «antes de impuestos y gastos».
 * - No muestra la comisión de VARA: todavía no está definida (el 15 % del borrador es una hipótesis).
 *   Lo único que calcula es visitas × tarifa.
 * - Moneda y montos: los de PRICE_BANDS (fuente única). La moneda final del piloto la define Pancho.
 */

const MIN_VISITS = 1
const MAX_VISITS = 40

/*
 * Las tarifas salen de las bandas publicadas (PRICE_BANDS), la misma fuente que usan el alta, la
 * reserva y el precio final. Antes este simulador tenía su propio rango en pesos y no coincidía con
 * las bandas en dólares del resto del producto. Si VARA cambia moneda o montos, cambia en un solo lugar.
 */
const CURRENCY = PRICE_BANDS[0].currency
const MIN_RATE = Math.min(...PRICE_BANDS.map(b => b.minPrice))
const MAX_RATE = Math.max(...PRICE_BANDS.map(b => maxRateFor(b.durationMinutes, 'ELITE')))
const DEFAULT_RATE = bandFor(60).defaultPrice
const money = (n: number) => formatVisitPrice(n, CURRENCY)

export function EarningsSimulator() {
  const [visits, setVisits] = useState(8)
  const [rate, setRate] = useState(DEFAULT_RATE)
  const gross = visits * rate

  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-6 text-white shadow-2xl backdrop-blur sm:p-8">
      <div className="grid gap-8 md:grid-cols-2">
        <div className="space-y-7">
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
              id="sim-rate" type="range" min={MIN_RATE} max={MAX_RATE} step={1} value={rate}
              onChange={e => setRate(Number(e.target.value))}
              className="mt-3 w-full accent-amber-300"
            />
            <p className="mt-1 text-xs text-slate-400">
              Tu tarifa real la definís dentro de las bandas que publica VARA:{' '}
              {PRICE_BANDS.map(b => `${b.durationMinutes} min ${money(b.minPrice)}–${b.maxPrice}`).join(' · ')}.
              Los niveles altos pueden cobrar un poco más.
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-center rounded-2xl bg-gradient-to-br from-emerald-400/20 to-teal-300/10 p-6 ring-1 ring-emerald-300/30">
          <p className="flex items-center gap-2 text-sm font-semibold text-emerald-200">
            <TrendingUp size={16} aria-hidden="true" /> Facturación bruta estimada
          </p>
          <p aria-live="polite" className="font-display mt-2 text-4xl font-black tracking-tight text-white tabular-nums sm:text-5xl">
            {money(gross)}
            <span className="ml-1 text-base font-semibold text-emerald-200">/ mes</span>
          </p>
          <p className="mt-3 text-xs leading-relaxed text-slate-300">
            Simulación: {visits} visitas × {money(rate)}. Es antes de impuestos, de la comisión de VARA y de tus gastos (traslados, tiempo).
            No es una promesa ni un ingreso garantizado: la cantidad de visitas depende de la demanda, tu zona, tu disponibilidad y tu nivel.
          </p>
        </div>
      </div>
    </div>
  )
}
