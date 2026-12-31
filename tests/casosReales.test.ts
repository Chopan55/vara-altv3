import { readFileSync } from 'node:fs'
import { NextRequest } from 'next/server'
import { describe, expect, it } from 'vitest'
import { POST } from '@/app/api/scrape-property/route'
import type { ScrapeResult } from '@/app/api/scrape-property/route'
import { EXAMPLES, exampleLocation, type Example } from '@/data/exampleListing'
import { describeCostSource } from '@/lib/analysis/costSource'
import { listingFromScrape } from '@/lib/analysis/normalize'
import { analyzeProperty, costJurisdiction } from '@/lib/analysis/run'
import { HOME_MEASUREMENT } from '@/data/homeMeasurement'
import { HOME_TOUR } from '@/data/homeTour'
import { sellerQuestions } from '@/lib/analysis/sellerQuestions'
import type { ListingFacts } from '@/lib/analysis/types'
import { generateChecklist } from '@/lib/regulations'

const ar = (f: Partial<ListingFacts>) => ({ country: 'AR', ...f }) as ListingFacts

let ip = 0
/** Lo mismo que hace la pantalla con un caso de ejemplo: el texto copiado pasa por la API y se completa la ubicación. */
async function read(url: string, text: string): Promise<ScrapeResult> {
  const res = await POST(new NextRequest('http://localhost/api/scrape-property', {
    method: 'POST', body: JSON.stringify({ url, text }), headers: { 'x-forwarded-for': `10.0.0.${++ip}` }, // otra IP por aviso: la ruta limita pedidos
  }))
  const s = (await res.json()) as ScrapeResult
  const loc = exampleLocation(text)
  s.data = { ...s.data, neighborhood: s.data?.neighborhood || loc.neighborhood, city: s.data?.city || loc.city }
  return s
}

async function analyze(e: Example, provinceCode: string) {
  const comparables = (await Promise.all(e.comparables.map(c => read(c.url, c.text)))).map(s => listingFromScrape(s))
  return analyzeProperty({
    scrape: await read(e.url, e.text), provinceCode, now: new Date('2026-12-30T12:00:00Z'),
    providers: [{ name: 'Avisos del ejemplo', fetch: async () => comparables }],
  })
}

describe('la provincia de los costos sale del aviso', () => {
  it('un aviso de Capital usa reglas de CABA aunque la persona tenga Provincia', () => {
    for (const f of [
      { city: 'Capital Federal', neighborhood: 'Palermo' }, { city: 'Palermo' }, { city: 'CABA' }, { neighborhood: 'Belgrano' },
      { city: 'Ciudad Autónoma de Buenos Aires', neighborhood: 'Boedo' }, { address: 'Av. Rivadavia 5000, Capital Federal' },
    ]) expect(costJurisdiction(ar(f), 'BUENOS_AIRES'), JSON.stringify(f)).toBe('CABA')
  })
  it('no confunde calles, títulos ni la provincia con la Ciudad', () => {
    for (const f of [
      { city: 'Vicente López', neighborhood: 'Florida' }, { city: 'Buenos Aires' }, { city: 'Pilar', title: 'Casa a 40 minutos de CABA' },
      { city: 'Tigre', address: 'Av. Córdoba 300' },
    ]) expect(costJurisdiction(ar(f), 'BUENOS_AIRES'), JSON.stringify(f)).toBe('BUENOS_AIRES')
    expect(costJurisdiction(ar({ city: 'Rosario', neighborhood: 'Belgrano' }), 'SANTA_FE')).toBe('SANTA_FE')
    expect(costJurisdiction(ar({ city: 'Vicente López' }), 'CABA')).toBe('BUENOS_AIRES')
  })
  it('CABA usa la Ley 7020 (2027) y el arancel del Colegio: 2% + IVA a cargo de quien compra', () => {
    const { stampTaxBuyer: s, notaryFeeBuyer: n, notaryFeeSeller: v } = generateChecklist('CABA', 'BUY_PROPERTY', 100_000, 'AR').costs
    expect(s.minAmount).toBeCloseTo(1350, 5)
    expect(s.maxAmount).toBeCloseTo(1750, 5)
    expect(s.source).toContain('LCBA-7020')
    expect(s.notes).toContain('$291.000.000')
    expect([n.minAmount, n.maxAmount, v.maxAmount].map(Math.round)).toEqual([2420, 2420, 0])
    expect(n.notes).toContain('según el Colegio de Escribanos')
    expect(describeCostSource(n.source).label).toBe('Arancel sugerido por el Colegio de Escribanos')
  })
  it('donde el reparto del escribano no tiene fuente, lo dice como supuesto', async () => {
    expect(generateChecklist('BUENOS_AIRES', 'BUY_PROPERTY', 100_000, 'AR').costs.notaryFeeBuyer.notes).toContain('Supuesto de VARA, sin fuente oficial')
    expect(generateChecklist('CDMX', 'BUY_PROPERTY', 100_000, 'MX').costs.notaryFeeBuyer.notes ?? '').not.toContain('Supuesto de VARA')
    const a = await analyze(EXAMPLES.find(e => e.id === 'vicente-lopez')!, 'BUENOS_AIRES')
    expect(a.estimatedTransactionCost.assumptions.join(' ')).toContain('Supuesto de VARA, sin fuente oficial')
  })
})

describe('los casos reales dicen lo mismo arriba y en el análisis', () => {
  const region = { palermo: 'CABA', 'vicente-lopez': 'BUENOS_AIRES', cdmx: 'CDMX' } as const
  for (const e of EXAMPLES) {
    it(`${e.id}: jurisdicción del aviso y todos los avisos listados`, async () => {
      for (const visitor of ['BUENOS_AIRES', 'CABA']) {
        const a = await analyze(e, visitor)
        expect(a.estimatedTransactionCost.region).toBe(region[e.id])
        expect(a.comparableEvidence.strongMatches).toBe(e.comparables.length)
      }
    })
  }
})

describe('la portada muestra las cifras del caso Palermo', () => {
  it('src/data/homeTour.ts coincide con el análisis', async () => {
    const a = await analyze(EXAMPLES[0], 'CABA')
    const { min, max } = a.estimatedTransactionCost.totalRange!
    const band = a.pricePositioning.comparableListingRange!
    expect({ asking: a.estimatedTransactionCost.lines.find(l => l.id === 'price')?.min, min, max, low: band.low, high: band.high, n: a.comparableEvidence.strongMatches })
      .toEqual({ asking: HOME_TOUR.asking, min: HOME_TOUR.totalMin, max: HOME_TOUR.totalMax, low: HOME_TOUR.bandLow, high: HOME_TOUR.bandHigh, n: HOME_TOUR.comparables })
    expect(sellerQuestions({ country: 'AR', hasCommonCharges: true }).map(q => q.question)).toEqual([...HOME_TOUR.questions])
  })
})

describe('la tarjeta de la portada muestra las cifras del caso Vicente López', () => {
  it('src/data/homeMeasurement.ts coincide con el análisis', async () => {
    const a = await analyze(HOME_MEASUREMENT.example, 'BUENOS_AIRES')
    const { min, max } = a.estimatedTransactionCost.totalRange!
    const band = a.pricePositioning.comparableListingRange!
    expect({ min, max, low: band.low, high: band.high })
      .toEqual({ min: HOME_MEASUREMENT.totalMin, max: HOME_MEASUREMENT.totalMax, low: HOME_MEASUREMENT.bandLow, high: HOME_MEASUREMENT.bandHigh })
  })
})

describe('la portada argentina habla de vos', () => {
  it('sin imperativos ni verbos en «tú»', () => {
    const TU = /(?<![\p{L}])(tú|tienes|quieres|puedes|necesitas|eliges|decides|sabes|prefieres|deseas|llevas|pegas|revisas|armas|contratas|cuéntanos|pregúntale|pega|ingresa|elige|explora|analiza un|comprende|compara el|negocia y|compra o vende)(?![\p{L}])/iu
    for (const f of ['src/app/page.tsx', 'src/components/home/HeroAnalyze.tsx', 'src/components/home/HeroScene.tsx', 'src/components/home/HeroVideo.tsx', 'src/components/home/HomeTour.tsx', 'src/components/home/HomeSteps.tsx', 'src/components/home/HomeNeeds.tsx', 'src/components/home/HomeSections.tsx', 'src/components/home/HomeMoments.tsx', 'src/components/home/RealCases.tsx']) {
      const text = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
      expect(text.match(TU)?.[0], f).toBeUndefined()
    }
  })
})
