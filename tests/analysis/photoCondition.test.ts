import { describe, expect, it } from 'vitest'
import { parsePhotoCondition } from '@/lib/analysis/photoCondition'

describe('photo condition analysis', () => {
  it('normaliza una respuesta visual válida y limita observaciones', () => {
    const result = parsePhotoCondition({
      state: 'NEEDS_UPDATE', confidence: 'MEDIUM', summary: 'La cocina parece antigua.',
      observations: [{ room: 'Cocina', signal: 'Muebles y revestimientos antiguos.', impact: 'CAUTION', confidence: 'MEDIUM' }],
      missingViews: ['Baño'], limitations: [],
    }, 3)
    expect(result.state).toBe('NEEDS_UPDATE')
    expect(result.observations[0].room).toBe('Cocina')
    expect(result.analyzedPhotos).toBe(3)
  })

  it('falla cerrado si la IA devuelve campos inválidos', () => {
    const result = parsePhotoCondition({ state: 'CERTAIN', confidence: 'CERTAIN', observations: 'no' }, 0)
    expect(result.state).toBe('UNKNOWN')
    expect(result.confidence).toBe('LOW')
    expect(result.limitations.length).toBeGreaterThan(0)
  })
})
