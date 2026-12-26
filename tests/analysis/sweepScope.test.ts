import { describe, it, expect } from 'vitest'
import { scopedSnapshot, type SweepManifest } from '@/lib/analysis/market/sweepScope'
import { stillListed } from '@/lib/analysis/market/store'

const A = 'https://www.zonaprop.com.ar/a.html'
const B = 'https://www.zonaprop.com.ar/b.html'
const epoch = new Date('2026-12-01T00:00:00Z')
const manifest: SweepManifest = { id: 'sd_test', zones: [A], startedAt: epoch.toISOString(), limitPerZone: 100, successfulZones: null }
const rec = (input?: unknown) => ({ url: 'https://www.zonaprop.com.ar/propiedades/123.html', posting_id: '123', Title: 'Casa', Precio: 100000, Currency: 'USD', estatus: 'online', ...(input === undefined ? {} : { input }) })

describe('cobertura de barridos por búsqueda exacta', () => {
  it('un éxito vacío de una búsqueda conocida avanza únicamente esa zona', () => {
    expect(scopedSnapshot([], manifest, { records: 0, errors: 0 }, epoch).successfulZones).toEqual([A])
  })
  it('un error, una descarga incompleta o un lote sin manifiesto no certifica ninguna zona', () => {
    expect(scopedSnapshot([], manifest, { records: 0, errors: 1 }, epoch).successfulZones).toEqual([])
    expect(scopedSnapshot([], manifest, { records: 1, errors: 0 }, epoch).successfulZones).toEqual([])
    expect(scopedSnapshot([rec()], null, { records: 1, errors: 0 }, epoch).successfulZones).toEqual([])
  })
  it('en varias zonas solo reconoce entradas explícitas, nunca adivina por barrio', () => {
    const multi = { ...manifest, zones: [A,B] }
    expect(scopedSnapshot([rec()], multi, { records: 1, errors: 0 }, epoch).successfulZones).toEqual([])
    const result = scopedSnapshot([rec({ url: A })], multi, { records: 1, errors: 0 }, epoch)
    expect(result.successfulZones).toEqual([A])
    expect(result.listings[0].marketSweepZones).toEqual([A])
    expect(scopedSnapshot([], multi, { records: 0, errors: 0 }, epoch).successfulZones).toEqual([])
  })
  it('sin reloj confiable no inventa la baja; si reaparece vuelve a comparar', () => {
    const { listings } = scopedSnapshot([rec()], manifest, { records: 1, errors: 0 }, epoch)
    const later = '2026-12-16T00:00:00Z'
    expect(stillListed(listings)).toEqual(listings)
    expect(stillListed(listings, new Map([[B,later]]))).toEqual(listings)
    expect(stillListed(listings, new Map([[A,later]]))).toEqual([])
    expect(stillListed([{ ...listings[0], observedAt: later }], new Map([[A,later]]))).toHaveLength(1)
  })
})

it('no toma metadatos ausentes como cero errores ni pierde una segunda zona de un aviso repetido', () => {
  expect(scopedSnapshot([], manifest, { records: null, errors: null }, epoch).successfulZones).toEqual([])
  const result = scopedSnapshot([rec({ url: A }), rec({ url: B })], { ...manifest, zones: [A,B] }, { records: 2, errors: 0 }, epoch)
  expect(result.successfulZones).toEqual([A,B])
  expect(result.listings).toHaveLength(1)
  expect(result.listings[0].marketSweepZones).toEqual([A,B])
})
