'use client'
import { useState, useEffect } from 'react'
import { Info, AlertCircle, ChevronDown } from 'lucide-react'
import { formatPrice } from '@/lib/utils'
import { useVaraState } from '@/hooks/useVaraState'
import { useOperations } from '@/hooks/useOperations'
import { useJurisdiction } from '@/hooks/useJurisdiction'
import { generateChecklist, formatPercent, getProvinceListGrouped, resolveProvinceCode, getRegulation, countryOfProvince, primaryHomeCapArs } from '@/lib/regulations'
import type { ProvinceCode } from '@/data/regulations/types'
import type { CountryCode } from '@/types'
import { markJourneyStepDone } from '@/hooks/useGuidedJourney'

const PROVINCE_GROUPS = getProvinceListGrouped()

interface CostosPanelProps {
  /** ID de la propiedad de la operación activa. Si se provee, busca esa propiedad específica (H12). */
  operationPropertyId?: string
  /** Provincia de esta operación. Si está, no se usa la de otra operación abierta. */
  provinceCode?: string
  /** Precio en dólares de esta operación. Si está, no se reemplaza por otra propiedad. */
  priceUSD?: number
  /** Comprás o vendés en esta operación. Si está, no se usa el recorrido de otra. */
  role?: 'BUY' | 'SELL'
  countryCode?: CountryCode | null
}

export function CostosPanel({ operationPropertyId, provinceCode, priceUSD, role, countryCode }: CostosPanelProps = {}) {
  const vara = useVaraState()
  const { journey, activeOperation } = useOperations()
  const isSeller = vara.loaded && (role ? role === 'SELL' : journey === 'SELL')
  // País y jurisdicción de esta operación; sin eso, la operación activa; si no hay, el mercado por defecto.
  const country = countryCode !== undefined ? countryCode : (activeOperation?.country ?? null)
  const j = useJurisdiction(country)
  const opProvinceCode = activeOperation?.province ? resolveProvinceCode(activeOperation.province, country) : null
  const [chosenProvince, setSelectedProvince] = useState<string | null>(null)
  const selectedProvince = chosenProvince ?? provinceCode ?? opProvinceCode ?? j.defaultProvinceCode

  /*
   * Arranca en 0, no en 185.000.
   * Si se provee operationPropertyId, buscamos ESA propiedad específica (H12).
   * Si no tiene precio, pedimos el número al usuario en vez de usar otra propiedad.
   */
  const seededPrice = priceUSD != null && priceUSD > 0 ? priceUSD : 0
  const [propertyPrice, setPropertyPrice] = useState(seededPrice)
  const [priceFromProperty, setPriceFromProperty] = useState(seededPrice > 0)
  const [noPropertyPrice, setNoPropertyPrice] = useState(false)
  const [primaryHome, setPrimaryHome] = useState(false)
  const [arsPerUsdText, setArsPerUsdText] = useState('')

  useEffect(() => {
    if (seededPrice > 0) return
    let alive = true
    if (operationPropertyId) {
      // Buscar específicamente la propiedad de la operación (H12)
      import('@/lib/candidates/store')
        .then(m => m.loadCandidates())
        .then(list => {
          if (!alive) return
          const match = list.find(c => c.id === operationPropertyId)
          if (match && match.price > 0 && match.currency === 'USD') {
            setPropertyPrice(match.price)
            setPriceFromProperty(true)
          } else {
            setNoPropertyPrice(true)
          }
        })
        .catch(() => { setNoPropertyPrice(true) })
    } else {
      import('@/lib/candidates/store')
        .then(m => m.loadCandidates())
        .then(list => {
          if (!alive) return
          const withPrice = list.find(c => c.price > 0 && c.currency === 'USD' && c.status !== 'DISCARDED')
          if (withPrice) {
            setPropertyPrice(withPrice.price)
            setPriceFromProperty(true)
          }
        })
        .catch(() => { /* sin propiedad cargada, el usuario pone el número */ })
    }
    return () => { alive = false }
  }, [operationPropertyId, seededPrice])

  const hasPrice = propertyPrice > 0

  const arsPerUsd = Number(arsPerUsdText.replace(',', '.'))
  const cabaHome = selectedProvince === 'CABA' && primaryHome
  const checklist = generateChecklist(selectedProvince as ProvinceCode, 'BUY_PROPERTY', propertyPrice, country, {
    primaryHome: cabaHome,
    arsPerUsd: arsPerUsd > 0 ? arsPerUsd : undefined,
  })
  const { costs } = checklist

  const buyerCosts = [costs.stampTaxBuyer, costs.notaryFeeBuyer, costs.registryFee, costs.certificates]
  // Un impuesto que la parte vendedora no paga (p. ej. el ISAI en México) no se lista en cero.
  const sellerCosts = [costs.stampTaxSeller, costs.notaryFeeSeller].filter(c => c.maxAmount > 0 || !hasPrice || Boolean(c.notes))
  const isMXProvince = countryOfProvince(selectedProvince) === 'MX'
  const registryIsEstimate = getRegulation(selectedProvince, country).registryFee.rate == null
  const cabaCap = primaryHomeCapArs(getRegulation('CABA'))
  const cabaCapLabel = cabaCap ? `$${cabaCap.toLocaleString('es-AR')}` : 'el tope de la norma'

  const totalMinBuyer = costs.totalBuyer.min
  const totalMaxBuyer = costs.totalBuyer.max
  const hero = isSeller ? costs.totalSeller : costs.totalBuyer
  const heroStamp = isSeller ? costs.stampTaxSeller : costs.stampTaxBuyer

  return (
    <div className="">
      <header className="px-4 lg:px-6 pt-8 pb-3">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">{isSeller ? 'Tus gastos al vender' : 'Costos de compra'}</h2>
          <p className="text-sm text-slate-500 mt-1">
            {hasPrice
              ? `${priceFromProperty ? 'Tu propiedad' : 'Valor'}: ${formatPrice(propertyPrice)} · ${checklist.provinceName}`
              : `Poné el valor de la propiedad para calcular · ${checklist.provinceName}`}
          </p>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-4 space-y-4">

        {/* Precio de la propiedad */}
        <div data-tour="buy-money" className="bg-white rounded-2xl border border-slate-200/70 shadow-card p-4">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Valor de la propiedad (USD)</p>
          <input
            type="number"
            min={0}
            step={1000}
            value={hasPrice ? propertyPrice : ''}
            onChange={e => { const v = Number(e.target.value); const next = Number.isFinite(v) && v > 0 ? v : 0; setPropertyPrice(next); setPriceFromProperty(false); if (next > 0) markJourneyStepDone('buy-money') }}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-brand-400"
            placeholder="Ej: 185000"
          />
          <p className="text-xs text-slate-400 mt-1.5">Ingresá el valor en dólares. El resultado es una estimación: la liquidación la hace el {j.professionalLabels.CLOSING_PROFESSIONAL.toLowerCase()}.</p>
        </div>

        {/* Selector de provincia */}
        <div className="bg-white rounded-2xl border border-slate-200/70 shadow-card p-4">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">{j.subdivisionLabel} del inmueble</p>
          <div className="relative">
            <select
              aria-label={`${j.subdivisionLabel} del inmueble`}
              value={selectedProvince}
              onChange={e => setSelectedProvince(e.target.value)}
              className="w-full appearance-none bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-brand-400 pr-8"
            >
              {PROVINCE_GROUPS.filter(g => !country || g.country === country).map(group => (
                <optgroup key={group.country} label={group.label}>
                  {group.items.map(p => (
                    <option key={p.code} value={p.code}>{p.displayName}</option>
                  ))}
                </optgroup>
              ))}
            </select>
            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
          {checklist.dataConfidence !== 'VERIFIED' && (
            <p className="text-xs text-amber-600 mt-2 flex items-center gap-1">
              <AlertCircle size={11} /> Datos {checklist.dataConfidence === 'ESTIMATED' ? 'estimados' : 'parciales'} — verificar con {j.professionalLabels.CLOSING_PROFESSIONAL.toLowerCase()} local
            </p>
          )}
          {selectedProvince === 'CABA' && (
            <div className="mt-3 space-y-2">
              <label className="flex items-start gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={primaryHome}
                  onChange={e => setPrimaryHome(e.target.checked)}
                />
                <span>Es vivienda única, familiar y de ocupación permanente</span>
              </label>
              {primaryHome && (
                <div>
                  <label htmlFor="ars-per-usd" className="text-[11px] font-semibold text-slate-500 block mb-1">
                    Cuántos pesos vale un dólar
                  </label>
                  <input
                    id="ars-per-usd"
                    type="number"
                    min={0}
                    inputMode="decimal"
                    value={arsPerUsdText}
                    onChange={e => setArsPerUsdText(e.target.value)}
                    placeholder="Lo ponés vos"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-brand-400"
                  />
                  <p className="text-xs text-slate-400 mt-1.5">
                    {arsPerUsd > 0
                      ? `Con este número, en CABA los sellos se calculan solo sobre lo que pasa de ${cabaCapLabel}.`
                      : 'Sin este número no descontamos la exención: los sellos siguen sobre todo el precio.'}
                    {' '}El escribano confirma si te corresponde.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/*
          Sin precio no hay nada que calcular. Antes esto mostraba
          "USD 0 – USD 0" con un 0% al lado, que se lee como un resultado.
        */}
        {noPropertyPrice && operationPropertyId && !hasPrice && (
          <div className="bg-amber-50 rounded-2xl border border-amber-200 p-4 text-center mb-2">
            <p className="text-sm font-semibold text-amber-800 mb-1">Ingresá el precio para calcular costos</p>
            <p className="text-xs text-amber-700">
              La propiedad de esta operación no tiene precio cargado. Ingresalo arriba para ver los costos reales.
            </p>
          </div>
        )}
        {!hasPrice && (
          <div className="bg-white rounded-2xl border border-slate-200/70 shadow-card p-6 text-center">
            <p className="text-sm font-semibold text-slate-800 mb-1">Falta el valor de la propiedad</p>
            <p className="text-xs text-slate-400 leading-relaxed max-w-sm mx-auto">
              Poné el precio arriba y calculamos {j.transferTaxLabel === 'Impuesto de sellos' ? 'sellos' : 'impuestos'}, honorarios y gastos de
              registro con las tasas vigentes de la jurisdicción que elijas.
            </p>
          </div>
        )}

        {hasPrice && !vara.loaded && (
          <div className="bg-white rounded-2xl border border-slate-200/70 shadow-card p-6 text-center">
            <p className="text-sm text-slate-500">Viendo si estás comprando o vendiendo, para mostrar el número que corresponde.</p>
          </div>
        )}

        {hasPrice && vara.loaded && (<>
        {/* Resumen */}
        <div className="bg-slate-900 rounded-2xl p-5 text-white">
          <p className="text-sm font-medium opacity-60 mb-1">{isSeller ? 'Tus gastos estimados como vendedor' : 'Costo total estimado para el comprador'}</p>
          <p className="text-3xl font-extrabold mb-0.5">
            {formatPrice(hero.min)} – {formatPrice(hero.max)}
          </p>
          <p className="text-sm opacity-60">
            {hero.percentMin.toFixed(1)}% – {hero.percentMax.toFixed(1)}% del valor de la propiedad
          </p>
          <p className="text-xs opacity-70 mt-2 leading-relaxed">
            Aproximado. Puede cambiar: los honorarios se negocian y las exenciones dependen del caso.
          </p>
          {isSeller && (
            <p className="text-xs opacity-70 mt-2 leading-relaxed">
              No es lo que te queda en el bolsillo. No incluye comisión inmobiliaria, deudas del inmueble ni impuestos que esta cuenta no calcula.
            </p>
          )}
          {heroStamp.maxAmount > 0 ? (
            <div className="mt-3 pt-3 border-t border-white/10 flex items-center gap-2">
              <span className="text-xs opacity-50">{isMXProvince ? 'ISAI' : 'Sellos'} {checklist.provinceName}:</span>
              <span className="text-xs font-semibold text-brand-400">
                {formatPercent(heroStamp.minAmount / propertyPrice)}
                {heroStamp.maxAmount > heroStamp.minAmount && ` – ${formatPercent(heroStamp.maxAmount / propertyPrice)}`} {isSeller ? 'vendedor' : 'comprador'}
              </span>
            </div>
          ) : (
            <p className="text-xs opacity-70 mt-3 pt-3 border-t border-white/10">
              {heroStamp.notes
                ? heroStamp.notes
                : `${isMXProvince ? 'ISAI' : 'Sellos'}: no corresponde a ${isSeller ? 'quien vende' : 'quien compra'} en esta cuenta.`}
            </p>
          )}
        </div>

        {/* Comprador */}
        <div className="bg-white rounded-2xl border border-slate-200/70 shadow-card overflow-hidden">
          <div className="px-5 py-3 bg-slate-50 border-b border-slate-100">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Gastos del comprador</p>
          </div>
          {buyerCosts.map((cost, i) => (
            <div key={i} className={`px-5 py-4 ${i < buyerCosts.length - 1 ? 'border-b border-slate-50' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <p className="text-sm font-medium text-slate-800">{cost.label}</p>
                  {cost.notes && <p className="text-xs text-slate-400 mt-0.5">{cost.notes}</p>}
                  <p className="text-xs text-slate-300 mt-0.5">Fuente: {cost.source}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  {cost.minAmount === cost.maxAmount
                    ? <p className="text-sm font-bold text-slate-900">{formatPrice(cost.minAmount, cost.currency)}</p>
                    : <>
                        <p className="text-xs text-slate-400">desde</p>
                        <p className="text-sm font-bold text-slate-900">{formatPrice(cost.minAmount, cost.currency)}</p>
                        <p className="text-xs text-slate-400">hasta {formatPrice(cost.maxAmount, cost.currency)}</p>
                      </>
                  }
                </div>
              </div>
            </div>
          ))}
          <div className="px-5 py-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
            <p className="text-sm font-bold text-slate-700">Total estimado</p>
            <p className="text-sm font-bold text-brand-700">{formatPrice(totalMinBuyer)} – {formatPrice(totalMaxBuyer)}</p>
          </div>
        </div>

        {/* Vendedor */}
        <div className="bg-white rounded-2xl border border-slate-200/70 shadow-card overflow-hidden">
          <div className="px-5 py-3 bg-slate-50 border-b border-slate-100">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Gastos del vendedor</p>
          </div>
          {sellerCosts.map((cost, i) => (
            <div key={i} className={`px-5 py-4 ${i < sellerCosts.length - 1 ? 'border-b border-slate-50' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <p className="text-sm font-medium text-slate-800">{cost.label}</p>
                  {cost.notes && <p className="text-xs text-slate-400 mt-0.5">{cost.notes}</p>}
                </div>
                <p className="text-sm font-bold text-slate-900 ml-3">
                  {cost.minAmount === cost.maxAmount
                    ? formatPrice(cost.minAmount, cost.currency)
                    : `${formatPrice(cost.minAmount, cost.currency)} – ${formatPrice(cost.maxAmount, cost.currency)}`}
                </p>
              </div>
            </div>
          ))}
          <div className="px-5 py-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
            <p className="text-sm font-bold text-slate-700">Total estimado vendedor</p>
            <p className="text-sm font-bold text-brand-700">{formatPrice(costs.totalSeller.min)} – {formatPrice(costs.totalSeller.max)}</p>
          </div>
        </div>

        </>)}

        {/* Advertencias específicas de la provincia */}
        {checklist.warnings.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200/70 shadow-card p-4 space-y-2">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-1">Particularidades de {checklist.provinceName}</p>
            {checklist.warnings.slice(0, 3).map((w, i) => (
              <div key={i} className="flex gap-2">
                <Info size={12} className="text-slate-400 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-slate-600">{w}</p>
              </div>
            ))}
          </div>
        )}

        {/* Disclaimer */}
        <div className="flex gap-2 bg-amber-50 rounded-2xl p-4">
          <Info size={16} className="text-amber-500 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-amber-700 leading-relaxed">
            Son gastos aproximados. Pueden variar porque los honorarios del {j.professionalLabels.CLOSING_PROFESSIONAL.toLowerCase()} se negocian{isMXProvince ? ' y' : ', porque quién paga los impuestos de la escritura se acuerda entre las partes, y'} porque las exenciones dependen del caso. Certificados y gestiones son un rango, no un presupuesto. No incluye la comisión de la inmobiliaria ni deudas del inmueble.{' '}
            {checklist.dataConfidence === 'VERIFIED'
              ? `La tasa de sellos de ${checklist.provinceName} sale de una fuente oficial.`
              : checklist.dataConfidence === 'PARTIAL'
                ? `Parte de los datos de sellos de ${checklist.provinceName} está a confirmar.`
                : `La tasa de sellos de ${checklist.provinceName} es una estimación. Confirmala antes de tomarla en serio.`}{' '}
            {registryIsEstimate ? 'La inscripción en el Registro es una estimación. ' : ''}
            {cabaHome && arsPerUsd > 0
              ? `En CABA, la vivienda única usa el tipo de cambio que ingresaste y el tope de ${cabaCapLabel}.`
              : isMXProvince
                ? ''
                : 'Las exenciones no se descuentan salvo que, en CABA, marques vivienda única y pongas el tipo de cambio.'}{' '}
            La liquidación la hace un/a {j.professionalLabels.CLOSING_PROFESSIONAL.toLowerCase()} de {checklist.provinceName}.
          </p>
        </div>

      </div>
    </div>
  )
}
