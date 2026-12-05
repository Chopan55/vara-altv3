import { describe, expect, it } from 'vitest'
import { dayLabel, delta, linePath, niceScale, pct, sum, xTickIndices } from '@/lib/admin/chartMath'

describe('niceScale', () => {
  it('sin datos devuelve una escala usable, no 0', () => {
    expect(niceScale(0)).toEqual({ max: 4, ticks: [0, 2, 4] })
    expect(niceScale(NaN).max).toBe(4)
  })
  it('con conteos chicos usa enteros', () => {
    const s = niceScale(2)
    expect(s.ticks.every(Number.isInteger)).toBe(true)
    expect(s.max).toBeGreaterThanOrEqual(2)
  })
  it('el tope siempre cubre el máximo y las marcas arrancan en 0', () => {
    for (const m of [1, 3, 7, 13, 48, 120, 999, 12345]) {
      const s = niceScale(m)
      expect(s.max).toBeGreaterThanOrEqual(m)
      expect(s.ticks[0]).toBe(0)
      expect(s.ticks.at(-1)).toBe(s.max)
      expect(s.ticks.length).toBeLessThanOrEqual(8)
    }
  })
})

describe('xTickIndices', () => {
  it('incluye primero y último y no repite', () => {
    const t = xTickIndices(30)
    expect(t[0]).toBe(0); expect(t.at(-1)).toBe(29)
    expect(new Set(t).size).toBe(t.length)
    expect(t.length).toBeLessThanOrEqual(6)
  })
  it('con pocos puntos muestra todos', () => {
    expect(xTickIndices(3)).toEqual([0, 1, 2])
    expect(xTickIndices(0)).toEqual([])
  })
})

describe('dayLabel', () => {
  it('formatea fechas ISO en español corto', () => {
    expect(dayLabel('2026-12-04')).toBe('4 dic')
    expect(dayLabel('2026-01-31')).toBe('31 ene')
  })
  it('deja pasar lo que no es fecha', () => {
    expect(dayLabel('hoy')).toBe('hoy')
    expect(dayLabel('2026-13-01')).toBe('2026-13-01')
  })
})

describe('delta, sum y pct', () => {
  it('delta compara la segunda mitad con la primera', () => {
    expect(delta([1, 1, 2, 2])).toBe(100)
    expect(delta([2, 2, 1, 1])).toBe(-50)
    expect(delta([0, 0, 0, 0])).toBe(0)
  })
  it('delta compara tramos iguales cuando el período es impar', () => {
    // 7 días: primeros 3 contra últimos 3; el del medio no cuenta.
    expect(delta([1, 1, 1, 99, 2, 2, 2])).toBe(100)
    expect(delta([2, 2, 2, 0, 1, 1, 1])).toBe(-50)
  })
  it('delta es null sin base de comparación', () => {
    expect(delta([0, 0, 3, 3])).toBeNull()
    expect(delta([1, 2])).toBeNull()
  })
  it('sum y pct', () => {
    expect(sum([1, 2, 3])).toBe(6)
    expect(pct(1, 4)).toBe(25)
    expect(pct(1, 0)).toBeNull()
  })
})

describe('linePath', () => {
  it('arma M y L', () => {
    expect(linePath([[0, 1], [2, 3]])).toBe('M0.0,1.0 L2.0,3.0')
    expect(linePath([])).toBe('')
  })
})
