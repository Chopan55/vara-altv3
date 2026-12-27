import { describe, expect, it } from 'vitest'
import { EXAMPLES, exampleById, exampleLocation } from '@/data/exampleListing'
import { flattenSubject, listingFromScrape } from '@/lib/analysis/normalize'
import { analyzeProperty } from '@/lib/analysis/run'
import { calculatePrice } from '@/lib/analysis/priceIntelligence'
import { parseListingText } from '@/lib/scrape/parseText'
import { buildShowcase, planScenes, shortPrice } from '@/lib/video/showcase/data'
import { listingHighlights } from '@/lib/video/showcase/highlights'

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

  it('sin avisos suficientes no hay banda ni porcentaje, y se explica', async () => {
    for (const n of [0, 1]) {
      const d = buildShowcase(await example('vicente-lopez', n))
      expect(d.confidence).toBe('INSUFFICIENT')
      expect(d.band).toBeNull()
      expect(d.difference).toBeNull()
      expect(d.towers).toEqual([])
      expect(d.stats.join(' ')).not.toMatch(/avisos|superficie/)
      const ids = planScenes(d).scenes.map(s => s.id)
      expect(ids).toContain('nobase')
      expect(ids).not.toContain('number')
      expect(ids).not.toContain('compare')
    }
  })

  it('las escenas van seguidas y cubren todo el video', async () => {
    const { scenes, duration } = planScenes(buildShowcase(await example('palermo')))
    expect(scenes[0].start).toBe(0)
    scenes.slice(1).forEach((s, i) => expect(s.start).toBe(scenes[i].end))
    expect(scenes[scenes.length - 1].end).toBe(duration)
    expect(duration).toBeLessThan(40)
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
