'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ArrowLeft, Info, AlertCircle, ChevronDown, ChevronRight, CreditCard, LineChart } from 'lucide-react'
import { VaraLogo } from '@/components/ui/VaraLogo'
import { formatPrice } from '@/lib/utils'
import { useVaraState } from '@/hooks/useVaraState'
import { useOperations } from '@/hooks/useOperations'
import { useJurisdiction } from '@/hooks/useJurisdiction'
import { generateChecklist, getProvinceListGrouped } from '@/lib/regulations'
import { estimateOrdinaryStamp2026 } from '@/lib/stampRules2026'
import { commission, summarizeCosts } from '@/lib/transactionCostMath'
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
  const valid = (v: string, max = 1_000_000_000_000) => v.trim() !== '' && Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) <= max
  const hasPrice = Number.isFinite(propertyPrice) && propertyPrice > 0 && propertyPrice <= 1_000_000_000_000
  const isArgentina = PROVINCE_GROUPS.find(g => g.country === 'AR')?.items.some(p => p.code === selectedProvince) === true

  const checklist = generateChecklist(selectedProvince as ProvinceCode, isSeller ? 'SELL_PROPERTY' : 'BUY_PROPERTY', hasPrice ? propertyPrice : 0, isArgentina ? 'AR' : 'MX')
  const { costs } = checklist

  // Until the legal engine is independently validated, use explicit quotes only.
  const [stampDate, setStampDate] = useState('')
  const [fx, setFx] = useState('')
  const [fiscal, setFiscal] = useState('')
  const [vir, setVir] = useState('')
  const [share, setShare] = useState('50')
  const [ordinary, setOrdinary] = useState(false)
  const supportedStamp = selectedProvince === 'CABA' || selectedProvince === 'BUENOS_AIRES'
  const stamp = supportedStamp && hasPrice && valid(fx) && Number(fx)>0 && valid(fiscal) && Number(fiscal)>0 && valid(vir) && valid(share,100)
    ? estimateOrdinaryStamp2026({ jurisdiction: selectedProvince as 'CABA' | 'BUENOS_AIRES', date: stampDate, priceUSD: propertyPrice, fxARSperUSD: Number(fx), fiscalBaseARS: Number(fiscal), virARS: Number(vir), buyerShare: Number(share)/100, ordinaryNonExemptSaleConfirmed: ordinary })
    : null
  const [quotes, setQuotes] = useState<Record<string, string>>({})
  const buyerCosts = [costs.stampTaxBuyer, costs.notaryFeeBuyer, costs.registryFee, costs.certificates]
  const sellerCosts = [costs.stampTaxSeller, costs.notaryFeeSeller]
  const quoteKey = (side: string, i: number) => (operationPropertyId ?? 'manual') + ':' + selectedProvince + ':' + propertyPrice + ':' + side + ':' + i
  const amount = (v: string | undefined) => v !== undefined && valid(v) ? { min: Number(v), max: Number(v) } : null
  const buyerComm = hasPrice ? commission(propertyPrice, valid(buyerCommission, 100) ? Number(buyerCommission) : null, buyerVat ? 21 : 0) : null
  const sellerComm = hasPrice ? commission(propertyPrice, valid(sellerCommission, 100) ? Number(sellerCommission) : null, sellerVat ? 21 : 0) : null
  const buyerOtherAmount = amount(buyerOther)
  const sellerOtherAmount = amount(sellerOther)
  const buyerExtra = (buyerComm?.min ?? 0) + (buyerOtherAmount?.min ?? 0)
  const sellerExtra = (sellerComm?.min ?? 0) + (sellerOtherAmount?.min ?? 0)
  const summary = summarizeCosts({
    price: hasPrice ? propertyPrice : 1,
    buyer: [...buyerCosts.map((_, i) => i === 0 && stamp ? { min: stamp.buyerUSD, max: stamp.buyerUSD } : amount(quotes[quoteKey('buyer', i)])), buyerComm, buyerOtherAmount],
    seller: [...sellerCosts.map((_, i) => i === 0 && stamp ? { min: stamp.sellerUSD, max: stamp.sellerUSD } : amount(quotes[quoteKey('seller', i)])), sellerComm, sellerOtherAmount],
  })
  const totalMinBuyer = summary.buyer.min
  const totalMaxBuyer = summary.buyer.max
  const totalMinSeller = summary.seller.min
  const totalMaxSeller = summary.seller.max
  const quoteInput = (side: string, i: number) => {
    if (i === 0 && stamp) return <strong>{formatPrice(side === 'buyer' ? stamp.buyerUSD : stamp.sellerUSD)} (estimado)</strong>
    const key = quoteKey(side, i)
    return <label className="block text-xs text-slate-600">Importe presupuestado (USD)
      <input type="number" min={0} max={1000000000000} step="any" placeholder="Pendiente"
        value={quotes[key] ?? ''} onChange={e => setQuotes(q => ({ ...q, [key]: e.target.value }))}
        className="block w-full border rounded-lg p-2 mt-1" />
    </label>
  }
  const extraFields = [
    { label: 'Comisión comprador (%)', value: buyerCommission, set: setBuyerCommission, max: 100 },
    { label: 'Comisión vendedor (%)', value: sellerCommission, set: setSellerCommission, max: 100 },
    { label: 'Otros gastos comprador (USD)', value: buyerOther, set: setBuyerOther, max: undefined },
    { label: 'Otros gastos vendedor (USD)', value: sellerOther, set: setSellerOther, max: undefined },
  ]
  const incomplete = !summary.complete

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
              Poné el precio arriba y cargá los gastos presupuestados para tu operación.
            </p>
          </div>
        )}

        {hasPrice && !isArgentina && <div className="bg-amber-50 rounded-xl p-4 text-sm text-amber-800">No hay un motor tributario validado para esta jurisdicción. No se muestra un total para evitar una estimación engañosa.</div>}
        {hasPrice && isArgentina && (<>
        {supportedStamp && <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <h2 className="font-semibold">Simular Sellos 2026</h2>
          <p className="text-xs text-slate-600">Solo compraventa ordinaria sin exenciones, créditos por boleto ni tratamientos especiales. Confirmá la base fiscal y el cambio aplicables con tu escribano. En CABA, cambio vendedor BNA del día hábil anterior.</p>
          <label className="block text-sm">Fecha del acto<input type="date" value={stampDate} onChange={e=>setStampDate(e.target.value)} className="block border rounded-lg p-2"/></label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {([{ label:'Tipo de cambio fiscal (ARS/USD)', value:fx,set:setFx },{label:'Valuación fiscal aplicable / ajustada (ARS)',value:fiscal,set:setFiscal},{label:'VIR (ARS; 0 solo si no aplica)',value:vir,set:setVir},{label:'Porcentaje de Sellos a cargo del comprador',value:share,set:setShare}]).map(f=><label key={f.label} className="text-xs">{f.label}<input type="number" min={0} step="any" value={f.value} onChange={e=>f.set(e.target.value)} className="block w-full border rounded-lg p-2"/></label>)}
          </div>
          <label className="block text-sm"><input type="checkbox" checked={ordinary} onChange={e=>setOrdinary(e.target.checked)}/> Confirmo que es una operación ordinaria sin beneficios ni pagos previos imputables</label>
          {stamp ? <div className="text-sm space-y-1"><p>Base: ARS {stamp.taxableBase.toLocaleString('es-AR')} · tasa: {(stamp.rate*100).toFixed(1)}%</p><p>Sellos total: ARS {stamp.totalARS.toLocaleString('es-AR')}</p><a href={stamp.rule.source} target="_blank" rel="noreferrer" className="underline">{stamp.rule.article}</a><p className="text-xs">Estimación; verificar con escribano. Reemplaza el importe manual mientras esté activa.</p></div> : <p className="text-xs text-amber-800">Sin datos completos o fuera de alcance: ingresá el presupuesto de Sellos manualmente.</p>}
        </div>}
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
          <p className="text-xs text-amber-800">Ingresá los importes de escribanía, registro y certificados según presupuesto profesional; Sellos admite simulación en casos habilitados. No se aplican porcentajes automáticos sin verificar la base fiscal, exenciones y vigencia.</p>
          {incomplete && <p className="text-sm text-amber-800">Subtotal parcial: hay gastos pendientes o inválidos. No es un presupuesto completo.</p>}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-white rounded-xl border p-4"><p className="text-xs text-slate-500">Desembolso comprador {summary.buyer.pending ? '(parcial)' : '(según datos ingresados)'}</p><p className="font-bold">{formatPrice(summary.buyerOutlay.min)} – {formatPrice(summary.buyerOutlay.max)}</p></div>
          <div className="bg-white rounded-xl border p-4"><p className="text-xs text-slate-500">Neto vendedor {summary.seller.pending ? '(antes de gastos pendientes)' : '(según datos ingresados)'}</p><p className="font-bold">{formatPrice(summary.sellerNet.min)} – {formatPrice(summary.sellerNet.max)}</p></div>
        </div>
        {/* Resumen */}
        <div className="bg-slate-900 rounded-2xl p-5 text-white">
          <p className="text-sm font-medium opacity-60 mb-1">Gastos informados del comprador</p>
          <p className="text-3xl font-extrabold mb-0.5">
            {formatPrice(totalMinBuyer)} – {formatPrice(totalMaxBuyer)}
          </p>
          <p className="text-sm opacity-60">
            {(totalMinBuyer / propertyPrice * 100).toFixed(1)}% – {(totalMaxBuyer / propertyPrice * 100).toFixed(1)}% del valor de la propiedad
          </p>
          <p className="text-xs mt-3 opacity-70">Conceptos pendientes comprador: {summary.buyer.pending}</p>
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
            <p className="text-sm font-bold text-slate-700">Subtotal comprador</p>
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
                {quoteInput('seller', i)}
              </div>
            </div>
          ))}
          <div className="px-5 py-3 flex justify-between text-sm"><span>Comisión e IVA + otros informados</span><strong>{formatPrice(sellerExtra)}</strong></div>
          <div className="px-5 py-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
            <p className="text-sm font-bold text-slate-700">Subtotal vendedor</p>
            <p className="text-sm font-bold text-brand-700">{formatPrice(totalMinSeller)} – {formatPrice(totalMaxSeller)}</p>
          </div>
        </div>

        </>)}

        {/* Advertencias específicas de la provincia */}
        {false && checklist.warnings.length > 0 && (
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
            Resultados según importes ingresados, no una liquidación fiscal. Consultá con {j.professionalLabels.CLOSING_PROFESSIONAL.toLowerCase()} matriculado/a en {checklist.provinceName} para la liquidación exacta.
          </p>
        </div>

      </div>
    </div>
  )
}
