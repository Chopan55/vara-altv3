import { describe, it, expect } from 'vitest'
import {
  clampRating, ratingLabel, normalizeReview, setNoteText, countComments, ratingsByProperty,
} from '@/lib/visitReview'
import { scoreCandidates, weightsWithData, DEFAULT_SCORING_WEIGHTS, SCORING_CRITERION_LABELS } from '@/lib/candidates/model'
import type { Property } from '@/types'

describe('clampRating', () => {
  it('redondea a pasos de 5 y la deja entre 0 y 100', () => {
    expect(clampRating(67)).toBe(65)
    expect(clampRating(68)).toBe(70)
    expect(clampRating(140)).toBe(100)
    expect(clampRating(-3)).toBe(0)
  })
  it('lo que no es un número = sin valorar', () => {
    expect(clampRating('80')).toBeUndefined()
    expect(clampRating(NaN)).toBeUndefined()
    expect(clampRating(undefined)).toBeUndefined()
  })
})

describe('ratingLabel', () => {
  it('lee el número en palabras', () => {
    expect(ratingLabel(95)).toBe('Me encantó')
    expect(ratingLabel(50)).toBe('Tengo dudas')
    expect(ratingLabel(5)).toBe('La descarto')
  })
})

describe('normalizeReview', () => {
  it('limpia textos vacíos y valores raros', () => {
    expect(normalizeReview({ rating: 72, general: '  ', sections: { Exterior: 'ok', Interior: '' , x: 3 } }))
      .toEqual({ rating: 70, sections: { Exterior: 'ok' } })
  })
  it('lo guardado antes (sin review) queda vacío', () => {
    expect(normalizeReview(undefined)).toEqual({})
    expect(normalizeReview('basura')).toEqual({})
  })
})

describe('setNoteText', () => {
  it('guarda recortado y borra si queda vacío', () => {
    expect(setNoteText({}, 'a', '  humedad en el baño ')).toEqual({ a: 'humedad en el baño' })
    expect(setNoteText({ a: 'x', b: 'y' }, 'a', '   ')).toEqual({ b: 'y' })
  })
})

describe('countComments', () => {
  it('suma ítems, secciones y el general', () => {
    expect(countComments({ a: 'x', b: 'y' }, { general: 'z', sections: { Exterior: 'w' } })).toBe(4)
    expect(countComments({}, {})).toBe(0)
  })
})

describe('ratingsByProperty', () => {
  it('une la valoración con la propiedad y gana la más reciente', () => {
    expect(ratingsByProperty([
      { propertyId: 'p1', rating: 40, updatedAt: '2026-12-01T00:00:00Z' },
      { propertyId: 'p1', rating: 80, updatedAt: '2026-12-10T00:00:00Z' },
      { propertyId: 'p2', rating: undefined, updatedAt: '2026-12-10T00:00:00Z' },
      { rating: 90, updatedAt: '2026-12-10T00:00:00Z' },
    ])).toEqual({ p1: 80 })
  })
})

describe('Comparar con "Tu valoración"', () => {
  const prop = (id: string): Property => ({ id, price: 100, surface: 50, rooms: 2, bedrooms: 1, bathrooms: 1, features: [] } as unknown as Property)
  it('tiene nombre en la tabla', () => {
    expect(SCORING_CRITERION_LABELS.my_rating).toBe('Tu valoración')
  })
  it('sin valoraciones no pesa', () => {
    const active = weightsWithData([prop('a'), prop('b')], DEFAULT_SCORING_WEIGHTS, {})
    expect(active.some(w => w.criterion === 'my_rating')).toBe(false)
  })
  it('con valoraciones, la que más te gustó gana ese criterio', () => {
    const only = DEFAULT_SCORING_WEIGHTS.map(w => ({ ...w, enabled: w.criterion === 'my_rating' }))
    const scores = scoreCandidates([prop('a'), prop('b')], only, { a: { rating: 30 }, b: { rating: 85 } })
    const of = (id: string) => scores.find(s => s.candidateId === id)!.score
    expect(of('b')).toBeGreaterThan(of('a'))
  })
})
