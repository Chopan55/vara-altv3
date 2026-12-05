import { describe, expect, it } from 'vitest'
import { movingAverage } from '@/lib/admin/chartMath'

describe('promedio móvil del admin', () => {
  it('mantiene el largo y alisa los picos', () => {
    const out = movingAverage([0, 0, 0, 14, 0, 0, 0], 7)
    expect(out).toHaveLength(7)
    expect(Math.max(...out)).toBeLessThan(14)
  })

  it('al principio promedia los días que hay (no divide por 7)', () => {
    expect(movingAverage([4, 6], 7)).toEqual([4, 5])
  })

  it('con ventana de 3 mira solo los últimos 3 días', () => {
    expect(movingAverage([3, 3, 3, 9], 3)).toEqual([3, 3, 3, 5])
  })

  it('serie vacía y serie en cero no se rompen', () => {
    expect(movingAverage([])).toEqual([])
    expect(movingAverage([0, 0, 0])).toEqual([0, 0, 0])
  })

  it('una ventana inválida (0, negativa, NaN) no produce NaN: queda sin suavizar', () => {
    for (const w of [0, -3, NaN, Infinity]) expect(movingAverage([2, 4, 6], w)).toEqual([2, 4, 6])
    expect(movingAverage([2, 4, 6], 2.9)).toEqual([2, 3, 5])
  })
})
