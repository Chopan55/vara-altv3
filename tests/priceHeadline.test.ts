import { describe, expect, it } from 'vitest'
import { priceHeadline } from '@/lib/analysis/priceHeadline'

describe('titular del precio con número', () => {
  it('dice la diferencia contra la mediana y con cuántos avisos', () => {
    expect(priceHeadline({ differencePct: -16, sampleSize: 6 })).toBe('Publicado 16 % por debajo de la mediana de 6 avisos parecidos.')
    expect(priceHeadline({ differencePct: 8.4, sampleSize: 4 })).toBe('Publicado 8 % por encima de la mediana de 4 avisos parecidos.')
    expect(priceHeadline({ differencePct: 0.3, sampleSize: 5 })).toBe('Publicado en línea con la mediana de 5 avisos parecidos.')
    expect(priceHeadline({ differencePct: -5, sampleSize: 1 })).toBe('Publicado 5 % por debajo de la mediana de 1 aviso parecido.')
  })
  it('en México dice anuncios', () => {
    expect(priceHeadline({ differencePct: -7, sampleSize: 6, mx: true })).toBe('Publicado 7 % por debajo de la mediana de 6 anuncios parecidos.')
  })
  it('sin diferencia o sin avisos no inventa un titular', () => {
    expect(priceHeadline({ differencePct: null, sampleSize: 6 })).toBeNull()
    expect(priceHeadline({ differencePct: -10, sampleSize: 0 })).toBeNull()
    expect(priceHeadline({ differencePct: undefined, sampleSize: undefined })).toBeNull()
  })
})
