'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ArrowLeft, Info, AlertCircle, ChevronDown, ChevronRight, CreditCard, LineChart } from 'lucide-react'
import { VaraLogo } from '@/components/ui/VaraLogo'
import { formatPrice } from '@/lib/utils'
import { useVaraState } from '@/hooks/useVaraState'
import { useOperations } from '@/hooks/useOperations'
import { useJurisdiction } from '@/hooks/useJurisdiction'
import { generateChecklist, formatPercent, getProvinceListGrouped } from '@/lib/regulations'
import type { ProvinceCode } from '@/data/regulations/types'

const PROVINCE_GROUPS = getProvinceListGrouped()

interface CostosPanelProps {
  /** ID de la propiedad de la operación activa. Si se provee, busca esa propiedad específica (H12). */
  operationPropertyId?: string
}

export function CostosPanel({ operationPropertyId }: CostosPanelProps = {}) {
  const vara = useVaraState()
  const { journey } = useOperations()
  const isSeller = vara.loaded && journey === 'SELL'
  const j = useJurisdiction()
  const [selectedProvince, setSelectedProvince] = useState<string>(j.defaultProvinceCode)

  /*
   * Arranca en 0, no en 185.000.
   * Si se provee operationPropertyId, buscamos ESA propiedad específica (H12).
   * Si no tiene precio, pedimos el número al usuario en vez de usar otra propiedad.
   */
  const [propertyPrice, setPropertyPrice] = useState(0)
  const [priceFromProperty, setPriceFromProperty] = useState(false)
  const [noPropertyPrice, setNoPropertyPrice] = useState(false)

  useEffect(() => {
    let alive = true
    setPropertyPrice(0)
    setPriceFromProperty(false)
    setNoPropertyPrice(false)
    if (operationPropertyId) {
      // Buscar específicamente la propiedad de la operación (H12)
      import('@/lib/candidates/store')
        .then(m => m.loadCandidates())
        .then(list => {
          if (!alive) return
          const match = list.find(c => c.id === operationPropertyId)
          if (match && match.price > 0) {
            setPropertyPrice(match.price)
            setPriceFromProperty(true)
          } else {
            setNoPropertyPrice(true)
          }
        })
        .catch(() => { setNoPropertyPrice(true) })
    }
    return () => { alive = false }
  }, [operationPropertyId])

  const [buyerCommission, setBuyerCommission] = useState('')
  const [sellerCommission, setSellerCommission] = useState('')
  const [buyerVat, setBuyerVat] = useState(false)
  const [sellerVat, setSellerVat] = useState(false)
  const [buyerOther, setBuyerOther] = useState('')
  const [sellerOther, setSellerOther] = useState('')
  const valid = (v: string, max = Infinity) => v.trim() !== '' && Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) <= max
  const hasPrice = Number.isFinite(propertyPrice) && propertyPrice > 0
  const isArgentina = PROVINCE_GROUPS.find(g => g.country === 'AR')?.items.some(p => p.code === selectedProvince) === true

  const checklist = generateChecklist(selectedProvince as ProvinceCode, 'BUY_PROPERTY', hasPrice ? propertyPrice : 0, isArgentina ? 'AR' : 'MX')
  const { costs } = checklist

  const buyerCosts = [costs.stampTaxBuyer, costs.notaryFeeBuyer, costs.registryFee, costs.certificates]
  const sellerCosts = [costs.stampTaxSeller, costs.notaryFeeSeller]

  const commission = (v: string, vat: boolean) => valid(v, 100) ? propertyPrice * Number(v) / 100 * (vat ? 1.21 : 1) : 0
  const buyerExtra = commission(buyerCommission, buyerVat) + (valid(buyerOther) ? Number(buyerOther) : 0)
  const sellerExtra = commission(sellerCommission, sellerVat) + (valid(sellerOther) ? Number(sellerOther) : 0)
  const totalMinBuyer = costs.totalBuyer.min + buyerExtra
  const totalMaxBuyer = costs.totalBuyer.max + buyerExtra
  const totalMinSeller = costs.totalSeller.min + sellerExtra
  const totalMaxSeller = costs.totalSeller.max + sellerExtra
  const extraFields = [
    { label: 'Comisión comprador (%)', value: buyerCommission, set: setBuyerCommission, max: 100 },
    { label: 'Comisión vendedor (%)', value: sellerCommission, set: setSellerCommission, max: 100 },
    { label: 'Otros gastos comprador (USD)', value: buyerOther, set: setBuyerOther, max: undefined },
    { label: 'Otros gastos vendedor (USD)', value: sellerOther, set: setSellerOther, max: undefined },
  ]
  const incomplete = extraFields.some(f => !valid(f.value, f.max))

  return (
    <div className="">
      <header className="px-4 lg:px-6 pt-8 pb-3">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">{isSeller ? 'Neto estimado de venta' : 'Costos de compra'}</h1>
          <p className="text-sm text-slate-500 mt-1">
            {hasPrice
              ? `${priceFromProperty ? 'Tu propiedad' : 'Valor'}: ${formatPrice(propertyPrice)} · ${checklist.provinceName}`
              : `Poné el valor de la propiedad para calcular · ${checklist.provinceName}`}
          </p>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-4 space-y-4">

        {/* Precio de la propiedad */}
        <div className="bg-white rounded-2xl border border-slate-200/70 shadow-card p-4">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Valor de la propiedad (USD)</p>
          <input
            type="number"
            min={0}
            step={1000}
            value={hasPrice ? propertyPrice : ''}
            onChange={e => { setPropertyPrice(Number(e.target.value) || 0); setPriceFromProperty(false) }}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-brand-400"
            placeholder="Ej: 185000"
          />
          <p className="text-xs text-slate-400 mt-1.5">Ingresá el valor en dólares para obtener una estimación preliminar</p>
        </div>

        {/* Selector de provincia */}
        <div className="bg-white rounded-2xl border border-slate-200/70 shadow-card p-4">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">{j.subdivisionLabel} del inmueble</p>
          <div className="relative">
            <select
              value={selectedProvince}
              onChange={e => setSelectedProvince(e.target.value)}
              className="w-full appearance-none bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-brand-400 pr-8"
            >
              {PROVINCE_GROUPS.map(group => (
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
        </div>

        {/*
          Sin precio no hay nada que calcular. Antes esto mostraba
          "USD 0 – USD 0" con un 0% al lado, que se lee como un resultado.
        */}
        {noPropertyPrice && operationPropertyId && !hasPrice && (
          <div className="bg-amber-50 rounded-2xl border border-amber-200 p-4 text-center mb-2">
            <p className="text-sm font-semibold text-amber-800 mb-1">Ingresá el precio para calcular costos</p>
            <p className="text-xs text-amber-700">
              La propiedad de esta operación no tiene precio cargado. Ingresalo arriba para ver una estimación de los costos.
            </p>
          </div>
        )}
        {!hasPrice && (
          <div className="bg-white rounded-2xl border border-slate-200/70 shadow-card p-6 text-center">
            <p className="text-sm font-semibold text-slate-800 mb-1">Falta el valor de la propiedad</p>
            <p className="text-xs text-slate-400 leading-relaxed max-w-sm mx-auto">
              Poné el precio arriba y calculamos sellos, honorarios y gastos de
              registro con las tasas de referencia disponibles para la provincia que elijas.
            </p>
          </div>
        )}

        {hasPrice && !isArgentina && <div className="bg-amber-50 rounded-xl p-4 text-sm text-amber-800">No hay un motor tributario validado para esta jurisdicción. No se muestra un total para evitar una estimación engañosa.</div>}
        {hasPrice && isArgentina && (<>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <h2 className="font-semibold text-slate-800">Comisiones y gastos adicionales</h2>
          <p className="text-xs text-slate-600">Ingresá los importes acordados; si no corresponde, ingresá 0. Dejar vacío significa pendiente, no gratis. Otros gastos: impuestos sobre la venta, financiación, deudas y cancelaciones, sin repetir los conceptos detallados abajo.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {extraFields.map(f => <label key={f.label} className="text-xs text-slate-700">{f.label}
              <input type="number" min={0} max={f.max} step="any" value={f.value} onChange={e => f.set(e.target.value)} placeholder="Pendiente" className="block w-full bg-slate-50 border rounded-lg p-2 mt-1" />
            </label>)}
          </div>
          <label className="block text-sm"><input type="checkbox" checked={buyerVat} onChange={e => setBuyerVat(e.target.checked)} /> Agregar IVA 21% a comisión comprador, si corresponde</label>
          <label className="block text-sm"><input type="checkbox" checked={sellerVat} onChange={e => setSellerVat(e.target.checked)} /> Agregar IVA 21% a comisión vendedor, si corresponde</label>
          <p className="text-xs text-amber-800">Sellos, honorarios y registro: referencias sobre el precio, sin verificar base fiscal, tipo de cambio, exenciones, mínimos ni vigencia. Confirmar con escribano antes de decidir.</p>
          {incomplete && <p className="text-sm text-amber-800">Subtotal parcial: hay gastos pendientes o inválidos. No es un presupuesto completo.</p>}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-white rounded-xl border p-4"><p className="text-xs text-slate-500">Desembolso comprador {incomplete ? '(parcial)' : '(estimado)'}</p><p className="font-bold">{formatPrice(propertyPrice + totalMinBuyer)} – {formatPrice(propertyPrice + totalMaxBuyer)}</p></div>
          <div className="bg-white rounded-xl border p-4"><p className="text-xs text-slate-500">Neto vendedor {incomplete ? '(parcial)' : '(estimado)'}</p><p className="font-bold">{formatPrice(propertyPrice - totalMaxSeller)} – {formatPrice(propertyPrice - totalMinSeller)}</p></div>
        </div>
        {/* Resumen */}
        <div className="bg-slate-900 rounded-2xl p-5 text-white">
          <p className="text-sm font-medium opacity-60 mb-1">Gastos adicionales del comprador (estimación parcial)</p>
          <p className="text-3xl font-extrabold mb-0.5">
            {formatPrice(totalMinBuyer)} – {formatPrice(totalMaxBuyer)}
          </p>
          <p className="text-sm opacity-60">
            {(totalMinBuyer / propertyPrice * 100).toFixed(1)}% – {(totalMaxBuyer / propertyPrice * 100).toFixed(1)}% del valor de la propiedad
          </p>
          <div className="mt-3 pt-3 border-t border-white/10 flex items-center gap-2">
            <span className="text-xs opacity-50">Sellos {checklist.provinceName}:</span>
            <span className="text-xs font-semibold text-brand-400">{formatPercent(costs.stampTaxBuyer.minAmount / propertyPrice)} comprador</span>
          </div>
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
          <div className="px-5 py-3 flex justify-between text-sm"><span>Comisión e IVA + otros informados</span><strong>{formatPrice(buyerExtra)}</strong></div>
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
          <div className="px-5 py-3 flex justify-between text-sm"><span>Comisión e IVA + otros informados</span><strong>{formatPrice(sellerExtra)}</strong></div>
          <div className="px-5 py-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
            <p className="text-sm font-bold text-slate-700">Total estimado vendedor</p>
            <p className="text-sm font-bold text-brand-700">{formatPrice(totalMinSeller)} – {formatPrice(totalMaxSeller)}</p>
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
            Valores preliminares, no una liquidación. Clasificación histórica de la fuente (no confirma vigencia): <strong>{checklist.dataConfidence === 'VERIFIED' ? 'VERIFICADO' : checklist.dataConfidence === 'PARTIAL' ? 'PARCIAL' : 'ESTIMADO'}</strong>. Consultá con {j.professionalLabels.CLOSING_PROFESSIONAL.toLowerCase()} matriculado/a en {checklist.provinceName} para la liquidación exacta.
          </p>
        </div>

      </div>
    </div>
  )
}
