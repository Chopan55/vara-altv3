'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { parseAmount } from '@/lib/scrape/parseText'
import type { listingCaptureFacts } from '@/lib/scrape/listingCaptureFacts'

/** Estilo común de los botones secundarios: cómodos de tocar y con foco visible. */
export const SECONDARY_BTN = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600'

type CaptureFacts = ReturnType<typeof listingCaptureFacts>

export interface ManualListing {
  price: number
  currency: 'USD' | 'ARS' | 'MXN'
  title?: string
  totalM2?: number
  rooms?: number
  bathrooms?: number
  coveredM2?: number
  bedrooms?: number
  where?: string
  /** Foto para reconocer la publicación, como imagen incrustada. */
  photo?: string
}

/** Último recurso: cinco datos a mano. Con eso ya hay costo total y preguntas. */
export function ManualForm({ mx, onSubmit, capture, disabled = false, actionLabel = 'Analizar con estos datos' }: {
  mx: boolean; onSubmit: (m: ManualListing) => void; capture?: CaptureFacts; disabled?: boolean; actionLabel?: string
}) {
  const currencies = capture ? (['USD', 'ARS', 'MXN'] as const) : mx ? (['MXN', 'USD'] as const) : (['USD', 'ARS'] as const)
  const recognizedCurrency = currencies.find(value => value === capture?.currency)
  const [price, setPrice] = useState(String(capture?.price ?? ''))
  const [currency, setCurrency] = useState<ManualListing['currency'] | ''>(capture ? recognizedCurrency ?? '' : currencies[0])
  const [title, setTitle] = useState(capture?.title ?? '')
  const [total, setTotal] = useState(String(capture?.totalM2 ?? ''))
  const [rooms, setRooms] = useState(String(capture?.rooms ?? ''))
  const [baths, setBaths] = useState(String(capture?.bathrooms ?? ''))
  const [m2, setM2] = useState(String(capture?.coveredM2 ?? ''))
  const [beds, setBeds] = useState(String(capture?.bedrooms ?? ''))
  const [where, setWhere] = useState(capture?.where ?? '')
  // Al sumar otra captura se completa solo lo vacío: lo que la persona ya corrigió no se pisa.
  const [seen, setSeen] = useState(capture)
  if (capture && capture !== seen) {
    setSeen(capture)
    const fill = (value: string, set: (v: string) => void, next?: string | number) => { if (!value.trim() && next !== undefined) set(String(next)) }
    // Precio y moneda van juntos: una moneda leída en otra captura no se le pone a un precio ya cargado.
    if (!price.trim() && capture.price !== undefined) { setPrice(String(capture.price)); setCurrency(recognizedCurrency ?? '') }
    else if (!currency && recognizedCurrency && capture.price === parseAmount(price)) setCurrency(recognizedCurrency)
    fill(title, setTitle, capture.title)
    fill(total, setTotal, capture.totalM2)
    fill(rooms, setRooms, capture.rooms)
    fill(baths, setBaths, capture.bathrooms)
    fill(m2, setM2, capture.coveredM2)
    fill(beds, setBeds, capture.bedrooms)
    fill(where, setWhere, capture.where)
  }
  const toNum = (s: string) => /^[\d.,]+$/.test(s.trim()) ? parseAmount(s) : undefined
  const p = toNum(price)
  const needed = [...(p ? [] : ['el precio']), ...(currency ? [] : ['la moneda'])]
  const useful = [...(toNum(total) || toNum(m2) ? [] : ['los metros']), ...(where.trim() ? [] : [mx ? 'la colonia' : 'el barrio'])]
  /** Lo que la captura no mostró se marca, para encontrarlo de un vistazo. */
  const edge = (empty: boolean) => (capture && empty ? 'border-amber-500 bg-amber-50' : 'border-slate-500 bg-white')
  return (
    <form className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2"
      onSubmit={e => {
        e.preventDefault()
        if (p && currency && !disabled) onSubmit({
          price: p, currency, coveredM2: toNum(m2), bedrooms: toNum(beds), where: where.trim() || undefined,
          title: title.trim() || undefined, totalM2: toNum(total), rooms: toNum(rooms), bathrooms: toNum(baths),
        })
      }}>
      {capture && <label className="min-w-0 text-sm text-slate-600 sm:col-span-2">Título
        <input value={title} maxLength={140} onChange={e => setTitle(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-500 px-3 py-2 text-sm min-h-11" />
      </label>}
      <label className="min-w-0 text-sm text-slate-600 sm:col-span-2">Precio publicado
        <div className="mt-1 flex gap-2">
          <select value={currency} onChange={e => setCurrency(e.target.value as ManualListing['currency'])} aria-label="Moneda"
            required className={cn('rounded-lg border px-2 py-2 text-sm min-h-11', edge(!currency))}>
            {capture && <option value="">Moneda</option>}
            {currencies.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <input aria-label="Precio publicado" value={price} onChange={e => setPrice(e.target.value)} inputMode="decimal" required placeholder={mx ? '4500000' : '185000'}
            className={cn('min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm min-h-11', edge(!p))} />
        </div>
      </label>
      {capture && (
        <div className="grid grid-cols-3 gap-2 sm:col-span-2">
          {([
            ['m² totales', total, setTotal], ['Ambientes', rooms, setRooms], ['Baños', baths, setBaths],
          ] as const).map(([label, value, set]) => (
            <label key={label} className="min-w-0 text-sm text-slate-600">{label}
              <input value={value} onChange={e => set(e.target.value)} inputMode="decimal"
                className="mt-1 min-h-11 w-full rounded-lg border border-slate-500 px-3 py-2 text-sm" />
            </label>
          ))}
        </div>
      )}
      <label className="min-w-0 text-sm text-slate-600">{mx ? 'Colonia o ciudad' : 'Barrio o ciudad'}
        <input value={where} onChange={e => setWhere(e.target.value)} placeholder={mx ? 'Polanco, CDMX' : 'Palermo, CABA'}
          className={cn('mt-1 w-full rounded-lg border px-3 py-2 text-sm min-h-11', edge(!where.trim()))} />
      </label>
      <label className="min-w-0 text-sm text-slate-600">{mx ? 'm² construidos' : 'm² cubiertos'}
        <input value={m2} onChange={e => setM2(e.target.value)} inputMode="numeric"
          className="mt-1 w-full rounded-lg border border-slate-500 px-3 py-2 text-sm min-h-11" />
      </label>
      <label className="min-w-0 text-sm text-slate-600">{mx ? 'Recámaras' : 'Dormitorios'}
        <input value={beds} onChange={e => setBeds(e.target.value)} inputMode="numeric"
          className="mt-1 w-full rounded-lg border border-slate-500 px-3 py-2 text-sm min-h-11" />
      </label>
      {capture && (
        <p role="status" className={cn('text-sm sm:col-span-2', needed.length ? 'font-medium text-amber-900' : 'text-slate-600')}>
          {needed.length
            ? `Falta ${needed.join(' y ')}. Complétalo aquí o suma otra captura donde se vea.`
            : useful.length ? `Ya puedes seguir. Si sabes ${useful.join(' y ')}, el análisis sale mejor.` : 'Está todo. Revisa y sigue.'}
        </p>
      )}
      <button type="submit" disabled={!p || !currency || disabled}
        className="rounded-full bg-brand-700 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50 sm:col-span-2 sm:justify-self-start">
        {actionLabel}
      </button>
    </form>
  )
}
