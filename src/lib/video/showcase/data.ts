/**
 * Video 3D del análisis: qué se cuenta y cuándo.
 *
 * Módulo puro (sin navegador ni three.js). Todo número sale de `PropertyAnalysis`: el video no calcula precios,
 * los muestra. Los valores de cada aviso se piden al mismo motor con los mismos datos, así las torres y la
 * banda siempre coinciden. Si no hay base para comparar no hay banda, torres ni %.
 */
import { flattenSubject } from '@/lib/analysis/normalize'
import { calculatePrice } from '@/lib/analysis/priceIntelligence'
import type { Confidence, ListingCurrency, PropertyAnalysis, PropertyKind, Verdict } from '@/lib/analysis/types'
import { KIND_TEXT, VERDICT_STYLE, money } from '@/components/buy-v3/format'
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
  verdict: Verdict
  verdictLabel: string
  headline: string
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
    stats.push(dearer >= cheaper ? `Pide menos que ${dearer} de ${n}${size}` : `Pide más que ${cheaper} de ${n}${size}`)
    const areas = calc.used.map(c => c.listing.coveredArea).filter((x): x is number => !!x)
    if (f.coveredArea && areas.length === n) {
      const smaller = areas.filter(x => x < f.coveredArea!).length
      const bigger = areas.filter(x => x > f.coveredArea!).length
      stats.push(smaller >= bigger ? `Más superficie que ${smaller} de ${n}` : `Menos superficie que ${bigger} de ${n}`)
    }
  }

  const place = [f.community, f.neighborhood, f.city].filter((x, i, all): x is string => !!x && all.indexOf(x) === i).slice(0, 2).join(', ')
  const kind = f.kind ?? 'other'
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
    verdict: a.conclusion.verdict,
    verdictLabel: VERDICT_STYLE[a.conclusion.verdict].label,
    headline: a.conclusion.headline,
    date: new Date(a.generatedAt).toLocaleDateString(mx ? 'es-MX' : 'es-AR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: mx ? 'America/Mexico_City' : 'America/Argentina/Buenos_Aires' }),
  }
}

// ───────────────────────── Guion ─────────────────────────

/** La pista tiene 120 pulsos por minuto: todos los cortes caen en un pulso. */
export const BEAT = 0.5
/** Golpe fuerte de la música: ahí se abre la ciudad. */
export const DROP = 8

export type SceneId = 'shot' | 'price' | 'market' | 'compare' | 'number' | 'stats' | 'gallery' | 'rush' | 'verdict' | 'outro'
export interface Scene {
  id: SceneId
  start: number
  end: number
  /** Texto grande y bajada (solo en 'shot' y 'verdict'). */
  big?: string
  sub?: string
  /** Pide una foto exterior si el aviso tiene alguna. */
  open?: boolean
}

const OUTDOOR = /balc|terraza|vista|patio|jard|frente|pileta|alberca|parrilla|quincho/i

/** Planos de la apertura: la zona, los números de la propiedad y lo que el aviso destaca. Solo lo que hay. */
function openingShots(d: ShowcaseData): Pick<Scene, 'big' | 'sub' | 'open'>[] {
  const facts = d.facts.filter(f => !/^(años?|baño)$/.test(f.label)).slice(0, 3).map(f => {
    if (f.label === 'a estrenar') return { big: 'A estrenar' }
    const [unit, ...rest] = f.label.split(' ')
    return unit === 'm²' ? { big: `${f.value} m²`, sub: rest.join(' ') } : { big: f.value, sub: f.label }
  })
  return [
    { big: d.place.split(', ')[0], sub: d.title, open: true },
    ...facts,
    ...d.highlights.map(h => ({ big: h, open: OUTDOOR.test(h) })),
  ]
}

/**
 * Escenas en orden, sobre la grilla de la música. Lo que no hay no se nombra: sin base para comparar, el video
 * es el de la propiedad y no menciona la comparación (la explicación completa está en la página del análisis).
 */
export function planScenes(d: ShowcaseData): { scenes: Scene[]; duration: number; /** Salto en la pista cuando el video es corto. */ skip: { at: number; to: number } | null } {
  const scenes: Scene[] = []
  let t = 0
  const add = (id: SceneId, beats: number, extra: Partial<Scene> = {}) => { scenes.push({ id, start: t, end: (t += beats * BEAT), ...extra }) }

  const [place, ...rest] = openingShots(d)
  add('shot', rest.length ? 4 : DROP / BEAT, place)
  const left = DROP / BEAT - 4
  rest.forEach((s, i) => add('shot', Math.floor(left / rest.length) + (i < left % rest.length ? 1 : 0), s))

  if (d.price) add('price', 4)
  if (d.band) {
    add('market', 4)
    add('compare', d.price ? 10 : 14)
    if (d.difference) { add('number', 6); add('stats', 4) } else add('stats', 10)
  } else add('gallery', d.price ? 8 : 12)
  const cut = t
  add('rush', 4)
  // Con dictamen firme se muestra; si todavía no hay señal, cierra la propiedad.
  const firm = d.band && d.confidence !== 'INSUFFICIENT' && d.verdict !== 'UNDETERMINED'
  add('verdict', 4, firm ? { big: d.verdictLabel, sub: 'según el análisis de VARA', open: true } : { big: d.title, sub: d.place, open: true })
  add('outro', 6)
  return { scenes, duration: t, skip: cut < 22 ? { at: cut, to: 22 } : null }
}

/** Segundos, desde que empieza la comparación, en que sube cada aviso: en corcheas; con pocos, en negras. */
export function towerTimes(d: ShowcaseData): number[] {
  const n = d.towers.filter(t => !t.subject).length, step = n > 7 ? BEAT / 2 : BEAT
  return Array.from({ length: n }, (_, i) => Math.min(i * step, 3))
}
