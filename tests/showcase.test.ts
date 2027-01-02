import { describe, expect, it } from 'vitest'
import { EXAMPLES, exampleById, exampleLocation } from '@/data/exampleListing'
import { flattenSubject, listingFromScrape } from '@/lib/analysis/normalize'
import { analyzeProperty } from '@/lib/analysis/run'
import { calculatePrice } from '@/lib/analysis/priceIntelligence'
import { parseListingText } from '@/lib/scrape/parseText'
import { BEAT, DROP, buildShowcase, planScenes, shortPrice, towerTimes } from '@/lib/video/showcase/data'
import { cues } from '@/lib/video/showcase/export'
import { listingHighlights } from '@/lib/video/showcase/highlights'
import { normalizeDepth } from '@/lib/video/showcase/loadPhotos'
import { openness, roomDepth, sample } from '@/lib/video/showcase/photo'

const scrape = (url: string, text: string, portal: string) => {
  const data = parseListingText(text, { mx: portal === 'Inmuebles24' }), loc = exampleLocation(text)
  return {
    status: 'success', url, portal, method: 'paste', photos: [], missingFields: [],
    data: { ...data, neighborhood: data.neighborhood || loc.neighborhood, city: data.city || loc.city },
  } as unknown as Parameters<typeof listingFromScrape>[0]
}

/** Los avisos reales de los ejemplos públicos, por el mismo motor que usa /analizar. */
async function example(id: string, comparables = Infinity) {
  const e = exampleById(id)!
  const listings = e.comparables.slice(0, comparables).map(c => listingFromScrape(scrape(c.url, c.text, e.portal))).filter(l => l !== null)
  return analyzeProperty({ scrape: scrape(e.url, e.text, e.portal), providers: [{ name: 'ejemplo', fetch: async () => listings }], now: new Date('2026-12-27T20:00:00Z') })
}

describe('video 3D del análisis', () => {
  it.each(EXAMPLES.map(e => e.id))('%s: muestra las mismas cifras que el análisis', async id => {
    const a = await example(id)
    const d = buildShowcase(a)
    const p = a.pricePositioning
    expect(p.comparableListingRange, 'el ejemplo tiene que tener banda').toBeTruthy()
    expect(d.band).toEqual({ low: p.comparableListingRange!.low, high: p.comparableListingRange!.high, median: p.comparableListingRange!.median })
    expect(d.difference!.text).toBe(`${Math.abs(p.differencePct!).toLocaleString(d.currency === 'MXN' ? 'es-MX' : 'es-AR', { maximumFractionDigits: 1 })} %`)
    expect(d.difference!.side).toBe(p.differencePct! < 0 ? 'por debajo' : 'por encima')
    expect(d.towers.filter(t => !t.subject)).toHaveLength(d.used)
    expect(d.towers.find(t => t.subject)!.value).toBe(p.subjectAskingPrice!.amount)
    expect(d.towers.map(t => t.value)).toEqual(d.towers.map(t => t.value).sort((x, y) => x - y))
    expect(d.headline).toBe(a.conclusion.headline)
    expect(d.confidence).toBe(p.confidence)
  })

  it('las torres son los precios con los que el motor sacó la mediana', async () => {
    const a = await example('vicente-lopez')
    const f = flattenSubject(a.subjectProperty)
    const c = calculatePrice({ subjectPrice: f.price, subjectCurrency: f.currency, subjectCoveredArea: f.coveredArea, comparables: a.comparableEvidence.matches })
    expect(c.usedValues).toHaveLength(c.used.length)
    expect(c.band!.median).toBe(a.pricePositioning.comparableListingRange!.median)
    expect(Math.min(...c.usedValues)).toBeLessThanOrEqual(c.band!.median)
    expect(Math.max(...c.usedValues)).toBeGreaterThanOrEqual(c.band!.median)
  })

  it('cada golpe de sonido cae en un corte y cada torre tiene su nota', async () => {
    const d = buildShowcase(await example('vicente-lopez'))
    const { scenes, duration } = planScenes(d), list = cues(d), compare = scenes.find(s => s.id === 'compare')!
    expect(list.every(c => c.at >= 0 && c.at < duration)).toBe(true)
    const starts = scenes.map(s => s.start)
    expect(list.filter(c => c.sound === 'golpe' || c.sound === 'subida').every(c => starts.includes(c.at))).toBe(true)
    const notes = list.filter(c => c.sound === 'nota' && c.pitch !== undefined)
    expect(notes.map(c => c.at)).toEqual(towerTimes(d).map(t => compare.start + t))
    expect(notes).toHaveLength(d.used)
    expect(notes.map(c => c.pitch!)).toEqual(notes.map(c => c.pitch!).sort((x, y) => x - y))
  })

  it('sin avisos suficientes, el video es solo de la propiedad: ni compara ni nombra lo que falta', async () => {
    for (const n of [0, 1]) {
      const d = buildShowcase(await example('vicente-lopez', n))
      expect(d.band).toBeNull()
      expect(d.difference).toBeNull()
      expect(d.towers).toEqual([])
      expect(d.stats).toEqual([])
      const { scenes, skip, duration } = planScenes(d)
      const ids = scenes.map(s => s.id)
      for (const id of ['market', 'compare', 'number', 'stats'] as const) expect(ids).not.toContain(id)
      expect(scenes.map(s => `${s.big} ${s.sub}`).join(' ')).not.toMatch(/falta|todavía|sin |confianza|señal/i)
      // La música salta para terminar en el mismo golpe final.
      expect(skip).not.toBeNull()
      expect(duration - skip!.at).toBe(29 - skip!.to)
    }
  })

  it('sin dictamen firme cierra con la propiedad, no con «sin señal clara»', async () => {
    const d = buildShowcase(await example('palermo'))
    const last = (x: typeof d) => planScenes(x).scenes.find(s => s.id === 'verdict')!.big
    expect(last({ ...d, verdict: 'UNDETERMINED' })).toBe(d.title)
    expect(last({ ...d, confidence: 'MEDIUM', verdict: 'CAUTION', verdictLabel: 'Con cuidado' })).toBe('Con cuidado')
  })

  it.each(EXAMPLES.map(e => e.id))('%s: las escenas van seguidas, en el pulso, y la ciudad se abre en el golpe de la música', async id => {
    const { scenes, duration, skip } = planScenes(buildShowcase(await example(id)))
    expect(scenes[0].start).toBe(0)
    scenes.slice(1).forEach((s, i) => expect(s.start).toBe(scenes[i].end))
    scenes.forEach(s => { expect(s.end).toBeGreaterThan(s.start); expect((s.start / BEAT) % 1).toBe(0) })
    expect(scenes.find(s => s.id !== 'shot')!.start).toBe(DROP)
    expect(scenes.find(s => s.id === 'verdict')!.start).toBe(24)
    expect(duration).toBe(29)
    expect(skip).toBeNull()
  })

  it('rótulos cortos de precio', () => {
    expect(shortPrice(214_600, 'USD')).toBe('215k')
    expect(shortPrice(4_250_000, 'MXN')).toBe('4.25M')
  })
})

describe('lo que destaca el aviso', () => {
  it('toma solo lo que el aviso afirma', () => {
    expect(listingHighlights('3 Ambientes con Balcón Corrido Al Frente, Vista Abierta y Apto Crédito')).toEqual(['Balcón corrido', 'Al frente', 'Vista abierta', 'Apto crédito'])
    expect(listingHighlights('Muy luminosa, sin cochera. No apto crédito.')).toEqual(['Luminosa'])
    expect(listingHighlights('Cochera opcional')).toEqual([])
  })
  it('un parque o jardín cercano no es de la propiedad', () => {
    expect(listingHighlights('A metros del Jardín Botánico y del parque Las Heras')).toEqual([])
  })
})

describe('profundidad de las fotos', () => {
  it('lleva la salida del modelo a 0–1 y distingue exterior de interior', () => {
    const outside = normalizeDepth(Float32Array.from({ length: 1000 }, (_, i) => (i < 500 ? 0 : i)), 50, 20)
    expect(Math.min(...outside.data)).toBe(0)
    expect(Math.max(...outside.data)).toBe(1)
    expect(openness(outside)).toBeGreaterThan(0.4)
    const room = roomDepth()
    expect(sample(room, 0.02, 0.98)).toBeGreaterThan(sample(room, 0.5, 0.45))
  })
})
