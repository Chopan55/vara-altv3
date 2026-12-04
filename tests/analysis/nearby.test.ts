import { describe, expect, it } from 'vitest'
import {
  NEARBY_LIMITS, clampRadius, distanceMeters, isValidPoint, listingsWithin, percentile, roundDistance, summarizeNearby, toPublicNearby,
} from '@/lib/analysis/market/nearby'
import type { ListingFacts } from '@/lib/analysis/types'

/** Punto de referencia SINTÉTICO (zona norte del GBA). */
const C = { lat: -34.45, lng: -58.9 }

/** ~111 m por 0,001° de latitud. */
const north = (meters: number) => ({ lat: C.lat + meters / 111_195, lng: C.lng })

let n = 0
const listing = (over: Partial<ListingFacts> = {}): ListingFacts => ({
  id: `t${++n}`,
  source: 'zonaprop',
  country: 'AR',
  priceProvenance: 'ASKING_PRICE',
  status: 'active',
  observedAt: '2026-11-30T00:00:00.000Z',
  kind: 'house',
  price: 300_000,
  currency: 'USD',
  coveredArea: 200,
  lat: C.lat,
  lng: C.lng,
  ...over,
})

/** Avisos a precios por m² 1.400…1.600 (USD), todos dentro de 400 m. */
const market = (): ListingFacts[] =>
  [1400, 1450, 1500, 1550, 1600].map((ppm, i) => listing({ price: ppm * 200, ...north(100 + i * 50) }))

describe('distanceMeters', () => {
  it('es 0 entre el mismo punto', () => {
    expect(distanceMeters(C, C)).toBe(0)
  })
  it('mide ~1 km por 0,009° de latitud', () => {
    const d = distanceMeters(C, { lat: C.lat + 0.009, lng: C.lng })
    expect(d).toBeGreaterThan(995)
    expect(d).toBeLessThan(1005)
  })
  it('es simétrica', () => {
    const a = { lat: -34.6, lng: -58.4 }
    expect(distanceMeters(a, C)).toBeCloseTo(distanceMeters(C, a), 6)
  })
})

describe('isValidPoint', () => {
  it('rechaza faltantes, NaN, fuera de rango y (0,0)', () => {
    expect(isValidPoint(undefined)).toBe(false)
    expect(isValidPoint({ lat: NaN, lng: 1 })).toBe(false)
    expect(isValidPoint({ lat: 91, lng: 0 })).toBe(false)
    expect(isValidPoint({ lat: 0, lng: 181 })).toBe(false)
    expect(isValidPoint({ lat: 0, lng: 0 })).toBe(false)
    expect(isValidPoint({ lat: -34.4, lng: Infinity })).toBe(false)
    expect(isValidPoint(C)).toBe(true)
  })
})

describe('clampRadius', () => {
  it('acota a los límites y tolera NaN', () => {
    expect(clampRadius(0)).toBe(NEARBY_LIMITS.minRadiusM)
    expect(clampRadius(-5)).toBe(NEARBY_LIMITS.minRadiusM)
    expect(clampRadius(NaN)).toBe(NEARBY_LIMITS.minRadiusM)
    expect(clampRadius(10_000_000)).toBe(NEARBY_LIMITS.maxRadiusM)
    expect(clampRadius(750.4)).toBe(750)
  })
})

describe('listingsWithin', () => {
  it('trae solo lo que está dentro del radio, del más cerca al más lejos', () => {
    const list = [
      listing(north(900)),
      listing(north(100)),
      listing(north(300)),
    ]
    const out = listingsWithin(list, C, 500)
    expect(out).toHaveLength(2)
    expect(out[0].distanceM).toBeLessThan(out[1].distanceM)
  })

  it('ignora avisos sin coordenadas, con (0,0) o removidos', () => {
    const list = [
      listing({ lat: undefined, lng: undefined }),
      listing({ lat: 0, lng: 0 }),
      listing({ ...north(100), status: 'removed' }),
      listing(north(100)),
    ]
    expect(listingsWithin(list, C, 500)).toHaveLength(1)
  })

  it('no compara el aviso consigo mismo', () => {
    const own = listing(north(10))
    const other = listing(north(20))
    const out = listingsWithin([own, other], C, 500, { currency: 'USD', excludeId: own.id })
    expect(out.map(o => o.listing.id)).toEqual([other.id])
  })

  it('filtra por tipo, dormitorios mínimos y tamaño', () => {
    const list = [
      listing({ ...north(50), kind: 'apartment' }),
      listing({ ...north(60), bedrooms: 1 }),
      listing({ ...north(70), coveredArea: 400 }),
      listing({ ...north(80), coveredArea: 210, bedrooms: 3 }),
    ]
    const out = listingsWithin(list, C, 500, {
      currency: 'USD', kind: 'house', minBedrooms: 2, coveredArea: 200, areaTolerancePct: 0.3,
    })
    expect(out).toHaveLength(1)
    expect(out[0].listing.coveredArea).toBe(210)
  })

  it('un radio de NaN o 0 se acota y no trae todo el mapa', () => {
    const list = [listing(north(5_000))]
    expect(listingsWithin(list, C, NaN)).toHaveLength(0)
    expect(listingsWithin(list, C, 0)).toHaveLength(0)
  })
})

describe('roundDistance', () => {
  it('redondea a pasos de 50 m y nunca devuelve menos de 50', () => {
    expect(roundDistance(3)).toBe(50)
    expect(roundDistance(126)).toBe(150)
    expect(roundDistance(1_030)).toBe(1_050)
  })
})

describe('summarizeNearby', () => {
  const subject = (price: number) => ({ price, coveredArea: 200, currency: 'USD' as const })
  const near = (l: ListingFacts[]) => listingsWithin(l, C, 1_000)

  it('calcula la banda de precio por m² y ubica el precio dentro', () => {
    const s = summarizeNearby(near(market()), 1_000, subject(1_500 * 200))
    expect(s.used).toBe(5)
    expect(s.pricePerM2?.median).toBe(1_500)
    expect(s.pricePerM2?.p25).toBeLessThanOrEqual(1_500)
    expect(s.pricePerM2?.p75).toBeGreaterThanOrEqual(1_500)
    expect(s.subject.position).toBe('WITHIN')
    expect(s.subject.differencePct).toBe(0)
  })

  it('ubica un precio caro (ABOVE) y uno barato (BELOW)', () => {
    const caro = summarizeNearby(near(market()), 1_000, subject(2_200 * 200))
    expect(caro.subject.position).toBe('ABOVE')
    expect(caro.subject.differencePct).toBeGreaterThan(0)
    const barato = summarizeNearby(near(market()), 1_000, subject(900 * 200))
    expect(barato.subject.position).toBe('BELOW')
    expect(barato.subject.differencePct).toBeLessThan(0)
  })

  it('con menos de 5 avisos no afirma nada y lo dice', () => {
    const s = summarizeNearby(near(market().slice(0, 4)), 1_000, subject(300_000))
    expect(s.pricePerM2).toBeNull()
    expect(s.subject.position).toBe('UNKNOWN')
    expect(s.subject.differencePct).toBeNull()
    expect(s.notes.join(' ')).toMatch(/pocos|solo 4/i)
  })

  it('sin avisos no rompe', () => {
    const s = summarizeNearby([], 1_000, subject(300_000))
    expect(s.found).toBe(0)
    expect(s.pricePerM2).toBeNull()
  })

  it('descarta un atípico extremo', () => {
    const list = [...market(), listing({ price: 20_000 * 200, ...north(120) })]
    const s = summarizeNearby(near(list), 1_000, subject(1_500 * 200))
    expect(s.outliersExcluded).toBe(1)
    expect(s.used).toBe(5)
    expect(s.pricePerM2?.median).toBe(1_500)
  })

  it('con todos los precios iguales la banda es un punto y el mismo precio queda dentro', () => {
    const list = Array.from({ length: 6 }, (_, i) => listing({ price: 300_000, ...north(100 + i * 10) }))
    const s = summarizeNearby(near(list), 1_000, subject(300_000))
    expect(s.pricePerM2).toEqual({ p25: 1_500, median: 1_500, p75: 1_500 })
    expect(s.subject.position).toBe('WITHIN')
  })

  it('no mezcla monedas ni precios que no son pedidos', () => {
    const list = [
      ...market(),
      listing({ currency: 'ARS', price: 300_000_000, ...north(100) }),
      listing({ priceProvenance: 'CLOSED_TRANSACTION_PRICE', price: 10_000 * 200, ...north(100) }),
      listing({ priceProvenance: 'UNKNOWN', price: 10_000 * 200, ...north(100) }),
    ]
    const s = summarizeNearby(near(list), 1_000, subject(1_500 * 200))
    expect(s.used).toBe(5)
    expect(s.pricePerM2?.median).toBe(1_500)
  })

  it('ignora avisos sin superficie o con precio implausible (marcadores como «consultar»)', () => {
    const list = [
      ...market(),
      listing({ coveredArea: undefined, ...north(100) }),
      listing({ price: 1, ...north(100) }),
    ]
    const s = summarizeNearby(near(list), 1_000, subject(1_500 * 200))
    expect(s.used).toBe(5)
  })

  it('sin precio o superficie del sujeto da la banda pero no la posición', () => {
    const s = summarizeNearby(near(market()), 1_000, { currency: 'USD' })
    expect(s.pricePerM2).not.toBeNull()
    expect(s.subject.position).toBe('UNKNOWN')
    expect(s.subject.pricePerM2).toBeNull()
    expect(s.notes.join(' ')).toMatch(/Falta el precio o la superficie/)
  })

  it('siempre aclara que son precios pedidos y no de cierre', () => {
    const s = summarizeNearby(near(market()), 1_000, subject(300_000))
    expect(s.notes[0]).toMatch(/precios pedidos/)
  })

  it('no devuelve coordenadas de terceros', () => {
    const s = summarizeNearby(near(market()), 1_000, subject(300_000))
    expect(JSON.stringify(s)).not.toMatch(/"lat"|"lng"/)
  })
})

describe('centro inválido', () => {
  it('falla en voz alta en vez de devolver una lista vacía', () => {
    const l = [listing(north(100))]
    expect(() => listingsWithin(l, { lat: NaN, lng: 0 }, 500)).toThrow(RangeError)
    expect(() => listingsWithin(l, { lat: 0, lng: 0 }, 500)).toThrow(RangeError)
    expect(() => listingsWithin(l, { lat: 95, lng: 10 }, 500)).toThrow(RangeError)
  })
})

describe('filtros estrictos', () => {
  it('un aviso sin el dato que el filtro pide no se cuela', () => {
    const list = [
      listing({ ...north(50), kind: undefined }),
      listing({ ...north(60), bedrooms: undefined }),
      listing({ ...north(70), coveredArea: undefined }),
      listing({ ...north(80), bedrooms: 3 }),
    ]
    const out = listingsWithin(list, C, 500, {
      currency: 'USD', kind: 'house', minBedrooms: 2, coveredArea: 200, areaTolerancePct: 0.3,
    })
    expect(out).toHaveLength(1)
    expect(out[0].listing.bedrooms).toBe(3)
  })

  it('aplica la moneda también al buscar', () => {
    const list = [listing(north(50)), listing({ ...north(60), currency: 'ARS', price: 300_000_000 })]
    expect(listingsWithin(list, C, 500, { currency: 'USD' })).toHaveLength(1)
  })

  it('el sujeto incluido no sesga si se lo excluye por id', () => {
    const subj = listing({ ...north(10), price: 9_000_000 })
    const out = listingsWithin([...market(), subj], C, 1_000, { currency: 'USD', excludeId: subj.id })
    const s = summarizeNearby(out, 1_000, { price: 9_000_000, coveredArea: 200, currency: 'USD' })
    expect(s.used).toBe(5)
    expect(s.subject.position).toBe('ABOVE')
  })
})

describe('percentile (interpolado)', () => {
  it('coincide con la convención tipo 7 con 5, 6 y 7 valores', () => {
    expect(percentile([1, 2, 3, 4, 5], 0.25)).toBe(2)
    expect(percentile([1, 2, 3, 4, 5], 0.5)).toBe(3)
    expect(percentile([1, 2, 3, 4, 5, 6], 0.25)).toBe(2.25)
    expect(percentile([1, 2, 3, 4, 5, 6], 0.75)).toBe(4.75)
    expect(percentile([1, 2, 3, 4, 5, 6, 7], 0.5)).toBe(4)
  })
  it('no depende del orden de entrada y tolera vacío y p fuera de rango', () => {
    expect(percentile([5, 1, 3], 0.5)).toBe(3)
    expect(percentile([], 0.5)).toBeNaN()
    expect(percentile([1, 9], 2)).toBe(9)
    expect(percentile([1, 9], -1)).toBe(1)
  })
})

describe('números no finitos', () => {
  it('un precio o superficie infinitos no entran a la muestra ni al sujeto', () => {
    const list = [
      ...market(),
      listing({ price: Infinity, ...north(100) }),
      listing({ coveredArea: Infinity, ...north(100) }),
      listing({ coveredArea: -50, ...north(100) }),
    ]
    const s = summarizeNearby(listingsWithin(list, C, 1_000), 1_000, { price: Infinity, coveredArea: 200, currency: 'USD' })
    expect(s.used).toBe(5)
    expect(s.subject.pricePerM2).toBeNull()
    expect(s.subject.position).toBe('UNKNOWN')
  })
})

describe('toPublicNearby', () => {
  it('redondea la distancia y no expone coordenadas', () => {
    const out = toPublicNearby(listingsWithin([listing(north(126))], C, 500))
    expect(out).toHaveLength(1)
    expect(out[0].distanceM % NEARBY_LIMITS.distanceStepM).toBe(0)
    expect(JSON.stringify(out)).not.toMatch(/"lat"|"lng"/)
  })
})

describe('bordes del radio', () => {
  it('incluye el aviso justo en el borde y deja afuera al que lo pasa', () => {
    const inside = listing(north(499))
    const outside = listing(north(520))
    const out = listingsWithin([inside, outside], C, 500)
    expect(out.map(o => o.listing.id)).toEqual([inside.id])
  })
  it('con exactamente 5 avisos usables ya se calcula la banda', () => {
    const five = summarizeNearby(listingsWithin(market(), C, 1_000), 1_000, { price: 300_000, coveredArea: 200, currency: 'USD' })
    expect(five.pricePerM2).not.toBeNull()
  })
})
