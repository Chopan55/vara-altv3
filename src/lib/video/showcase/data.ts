/**
 * Video 3D del análisis: qué se cuenta y cuándo.
 *
 * Módulo puro (sin navegador ni three.js). Todo número sale de `PropertyAnalysis`: el video no calcula precios,
 * los muestra. Los valores de cada aviso se piden al mismo motor con los mismos datos, así las torres y la
 * banda siempre coinciden. Si la confianza es baja lo dice, y si no hay base para comparar no muestra ni banda ni %.
 */
import { flattenSubject } from '@/lib/analysis/normalize'
import { calculatePrice } from '@/lib/analysis/priceIntelligence'
import type { Confidence, ListingCurrency, PropertyAnalysis, PropertyKind, Verdict } from '@/lib/analysis/types'
import { CONFIDENCE_TEXT, KIND_TEXT, VERDICT_STYLE, money } from '@/components/buy-v3/format'
import { listingHighlights } from './highlights'

export interface Tower { value: number; subject: boolean }
export interface ShowcaseFact { value: string; label: string }

export interface ShowcaseData {
  kind: PropertyKind
  place: string
  title: string
  portal: string
  price: string | null
  facts: ShowcaseFact[]
  /** Lo que el aviso destaca, textual del aviso. Vacío = esa escena no va. */
  highlights: string[]
  /** Avisos revisados y cuántos entraron al rango. */
  reviewed: number
  used: number
  currency: ListingCurrency
  /** Ordenadas de menor a mayor. Incluye la propiedad si tiene precio comparable. Vacías si no hay banda. */
  towers: Tower[]
  /** Los precios están llevados a esta superficie; null si se muestran tal como se publicaron. */
  sizedTo: number | null
  band: { low: number; high: number; median: number } | null
  /** «18,2 %» y para qué lado. null si no hay base. */
  difference: { text: string; side: 'por debajo' | 'por encima' | 'en línea'; inRange: boolean } | null
  stats: string[]
  confidence: Confidence
  confidenceText: string
  confidenceReason: string | null
  verdict: Verdict
  verdictLabel: string
  headline: string
  pending: string
  date: string
}

const localeOf = (c: ListingCurrency) => (c === 'MXN' ? 'es-MX' : 'es-AR')
/** «215k»: rótulo corto de cada torre. */
export const shortPrice = (n: number, c: ListingCurrency) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toLocaleString(localeOf(c), { maximumFractionDigits: 2 })}M` : `${Math.round(n / 1000).toLocaleString(localeOf(c))}k`

export function buildShowcase(a: PropertyAnalysis): ShowcaseData {
  const f = flattenSubject(a.subjectProperty, new Date(a.generatedAt))
  const mx = a.subjectProperty.country === 'MX'
  const p = a.pricePositioning
  const ask = p.subjectAskingPrice
  const band = p.comparableListingRange
  const currency = ask?.currency ?? band?.currency ?? (mx ? 'MXN' : 'USD')
  const calc = calculatePrice({
    subjectPrice: f.price, subjectCurrency: f.currency, subjectCoveredArea: f.coveredArea, comparables: a.comparableEvidence.matches,
  })
  const n = calc.used.length
  const sized = !!f.coveredArea && calc.used.some((c, i) => c.listing.price !== calc.usedValues[i])

  // Sin banda no hay torres: mostrar uno o dos precios al lado ya sugiere una comparación que no se sostiene.
  const towers: Tower[] = band ? calc.usedValues.map(value => ({ value, subject: false })) : []
  if (band && ask) towers.push({ value: ask.amount, subject: true })
  towers.sort((x, y) => x.value - y.value || Number(y.subject) - Number(x.subject))

  const facts: ShowcaseFact[] = []
  const add = (v: number | undefined, label: string, one = label) => { if (v) facts.push({ value: v.toLocaleString(mx ? 'es-MX' : 'es-AR'), label: v === 1 ? one : label }) }
  add(f.coveredArea, mx ? 'm² construidos' : 'm² cubiertos')
  if (!f.coveredArea) add(f.totalArea, 'm² totales')
  add(f.landArea, 'm² de terreno')
  add(f.bedrooms, mx ? 'recámaras' : 'dormitorios', mx ? 'recámara' : 'dormitorio')
  add(f.bathrooms, 'baños', 'baño')
  if (f.ageYears === 0) facts.push({ value: '0', label: 'a estrenar' })
  else add(f.ageYears, 'años', 'año')

  let difference: ShowcaseData['difference'] = null
  if (band && ask && p.differencePct !== null) {
    const pct = p.differencePct
    const line = Math.abs(pct) < 1
    difference = {
      text: line ? 'En línea' : `${Math.abs(pct).toLocaleString(localeOf(currency), { maximumFractionDigits: 1 })} %`,
      side: line ? 'en línea' : pct < 0 ? 'por debajo' : 'por encima',
      inRange: p.position === 'WITHIN',
    }
  }

  const stats: string[] = []
  if (band && ask) {
    const dearer = calc.usedValues.filter(v => v > ask.amount).length
    const cheaper = calc.usedValues.filter(v => v < ask.amount).length
    const size = sized ? ', a igual tamaño' : ''
    stats.push(dearer >= cheaper ? `Pide menos que ${dearer} de ${n} avisos${size}` : `Pide más que ${cheaper} de ${n} avisos${size}`)
    const areas = calc.used.map(c => c.listing.coveredArea).filter((x): x is number => !!x)
    if (f.coveredArea && areas.length === n) {
      const smaller = areas.filter(x => x < f.coveredArea!).length
      const bigger = areas.filter(x => x > f.coveredArea!).length
      stats.push(smaller >= bigger ? `Tiene más superficie que ${smaller} de ${n}` : `Tiene menos superficie que ${bigger} de ${n}`)
    }
  }
  const total = a.estimatedTransactionCost.totalRange
  if (total) {
    const round = (x: number) => Math.round(x / 100) * 100
    stats.push(`Con gastos, estimado: ${money(round(total.min), total.currency)} a ${round(total.max).toLocaleString(localeOf(total.currency))}`)
  }

  const place = [f.community, f.neighborhood, f.city].filter((x, i, all): x is string => !!x && all.indexOf(x) === i).slice(0, 2).join(', ')
  const kind = f.kind ?? 'other'
  // La primera razón es el conteo de avisos, que el video ya muestra: con base débil interesa la que la bajó.
  const reasons = p.confidenceReasons
  return {
    kind,
    place: place || (mx ? 'México' : 'Argentina'),
    title: `${KIND_TEXT[kind]}${f.bedrooms ? ` de ${f.bedrooms} ${mx ? (f.bedrooms === 1 ? 'recámara' : 'recámaras') : (f.bedrooms === 1 ? 'dormitorio' : 'dormitorios')}` : ''}`,
    portal: a.subjectProperty.source,
    price: ask ? money(ask.amount, ask.currency) : null,
    facts: facts.slice(0, 4),
    highlights: listingHighlights([f.title, f.description].filter(Boolean).join('. ')),
    reviewed: a.comparableEvidence.retrieval.afterDedup,
    used: n,
    currency,
    towers,
    sizedTo: sized ? f.coveredArea! : null,
    band: band ? { low: band.low, high: band.high, median: band.median } : null,
    difference,
    stats,
    confidence: p.confidence,
    confidenceText: `Confianza ${CONFIDENCE_TEXT[p.confidence].toLowerCase()}`,
    confidenceReason: (p.confidence === 'INSUFFICIENT' ? reasons[0] : reasons[1]) ?? null,
    verdict: a.conclusion.verdict,
    verdictLabel: VERDICT_STYLE[a.conclusion.verdict].label,
    headline: a.conclusion.headline,
    pending: a.conclusion.unknown,
    date: new Date(a.generatedAt).toLocaleDateString(mx ? 'es-MX' : 'es-AR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: mx ? 'America/Mexico_City' : 'America/Argentina/Buenos_Aires' }),
  }
}

// ───────────────────────── Guion ─────────────────────────

export type SceneId = 'title' | 'facts' | 'highlights' | 'scan' | 'compare' | 'number' | 'nobase' | 'verdict' | 'outro'
export interface Scene { id: SceneId; start: number; end: number }

/** Escenas en orden. Sin base para comparar, el lugar del número lo ocupa la explicación de por qué no hay. */
export function planScenes(d: ShowcaseData): { scenes: Scene[]; duration: number } {
  const plan: [SceneId, number][] = [['title', 3.4], ['facts', 4.8]]
  if (d.highlights.length) plan.push(['highlights', 3.4])
  plan.push(['scan', 3.2])
  if (d.band) {
    plan.push(['compare', 5.6])
    if (d.difference) plan.push(['number', 4.6])
  } else plan.push(['nobase', 4.8])
  plan.push(['verdict', 4.6], ['outro', 2.8])
  let t = 0
  const scenes = plan.map(([id, len]) => ({ id, start: t, end: (t = Math.round((t + len) * 10) / 10) }))
  return { scenes, duration: t }
}
