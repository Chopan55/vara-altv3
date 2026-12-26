import { readListingNumber } from './scrape/pastedNumbers'
import type { MarketCountry, MoneyCurrency } from '@/lib/geo'
import type { ScrapedData, ScrapeResult } from '@/app/api/scrape-property/route'

/**
 * Carga manual de una propiedad, para cuando no hay link o el portal bloquea la
 * lectura. Produce el mismo resultado que la importación, así se guarda y se
 * compara igual que cualquier otra. Solo se informa lo que la persona escribió.
 */
export interface ManualForm {
  country?: MarketCountry
  title: string
  price: string
  currency: MoneyCurrency
  address: string
  neighborhood: string
  city: string
  totalM2: string
  rooms: string
  bedrooms: string
  bathrooms: string
}

export const EMPTY_MANUAL: ManualForm = {
  title: '', price: '', currency: 'USD', address: '', neighborhood: '', city: '', totalM2: '', rooms: '', bedrooms: '', bathrooms: '',
}

const num = (v: string, country: MarketCountry = 'AR'): number | undefined =>
  readListingNumber(v.trim().replace(/\s*(?:m\s*[²2]|mts?|metros?)$/i, '').trim(), country)
const txt = (v: string): string | undefined => v.trim() || undefined

export function buildManualData(f: ManualForm): ScrapedData {
  const country = f.country ?? (f.currency === 'MXN' ? 'MX' : 'AR')
  const d: ScrapedData = {
    title: txt(f.title), price: num(f.price, country), currency: f.currency, address: txt(f.address),
    neighborhood: txt(f.neighborhood), city: txt(f.city), totalM2: num(f.totalM2, country),
    rooms: num(f.rooms), bedrooms: num(f.bedrooms), bathrooms: num(f.bathrooms),
  }
  return Object.fromEntries(Object.entries(d).filter(([, v]) => v !== undefined)) as ScrapedData
}

/** Qué datos clave todavía no están, en palabras de la persona. */
export function missingManual(d: ScrapedData): string[] {
  const out: string[] = []
  if (!d.price) out.push('precio')
  if (!d.totalM2) out.push('superficie')
  if (!d.address && !d.neighborhood && !d.city) out.push('ubicación')
  if (!d.rooms && !d.bedrooms) out.push('ambientes')
  return out
}

/** Con precio o ubicación alcanza para empezar; el resto se completa después. */
export function canSubmitManual(d: ScrapedData): boolean {
  return Boolean(d.price || d.address || d.neighborhood || d.city || d.title)
}

export function manualToResult(f: ManualForm): ScrapeResult {
  const data = buildManualData(f)
  return { status: 'success', url: '', portal: null, method: 'paste', data, photos: [], missingFields: missingManual(data) }
}

/** Carga mínima de /analizar cuando no se pudo leer el aviso. */
export interface QuickForm {
  kind: 'Departamento' | 'Casa' | 'PH' | 'Terreno'
  neighborhood: string
  rooms: string
  m2: string
  price: string
  currency: MoneyCurrency
  country: MarketCountry
}

export const EMPTY_QUICK: QuickForm = {
  kind: 'Departamento', neighborhood: '', rooms: '', m2: '', price: '', currency: 'USD', country: 'AR',
}

export function canSubmitQuick(f: QuickForm): boolean {
  return Boolean(f.neighborhood.trim() && (num(f.price, f.country) || num(f.m2, f.country)))
}

export function quickToResult(f: QuickForm, url: string): ScrapeResult {
  const land = f.kind === 'Terreno'
  const neighborhood = f.neighborhood.trim()
  const base = buildManualData({
    ...EMPTY_MANUAL, country: f.country, neighborhood, price: f.price, currency: f.currency,
    // En México se cargan recámaras, que son dormitorios; en Argentina, ambientes.
    rooms: land || f.country === 'MX' ? '' : f.rooms, bedrooms: !land && f.country === 'MX' ? f.rooms : '', totalM2: f.m2,
    title: [f.kind, !land && f.rooms.trim() ? `${f.rooms.trim()} ${f.country === 'MX' ? 'rec.' : 'amb.'}` : '', neighborhood ? `en ${neighborhood}` : '']
      .filter(Boolean).join(' '),
  })
  const { totalM2, ...rest } = base
  // En un terreno la superficie es la del lote; en el resto se piden los m² cubiertos.
  const data: ScrapedData = { ...rest, country: f.country, propertyType: f.kind, ...(totalM2 ? (land ? { totalM2 } : { coveredM2: totalM2 }) : {}) }
  const missingFields = missingManual({ ...data, totalM2 })
  return { status: missingFields.length ? 'partial' : 'success', url, portal: null, method: 'paste', data, photos: [], missingFields }
}
