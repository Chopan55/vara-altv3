import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { HOME_MEASUREMENT as M } from '@/data/homeMeasurement'

const usd = (text: string) => Number(text.match(/USD ([\d.]+)/)?.[1].replace(/\./g, ''))

describe('medición de la portada', () => {
  it('sale del aviso real de ejemplo y de sus avisos parecidos, no de números inventados', () => {
    expect(usd(M.example.text)).toBe(M.asking)
    const prices = M.example.comparables.map(c => usd(c.text)).sort((a, b) => a - b)
    expect([...M.comparables]).toEqual(prices)
  })
  it('las cifras son coherentes entre sí', () => {
    expect(M.bandLow).toBeLessThanOrEqual(M.median)
    expect(M.median).toBeLessThanOrEqual(M.bandHigh)
    expect(Math.abs(((M.asking - M.median) / M.median) * 100 - M.differencePct)).toBeLessThanOrEqual(1)
    expect(M.totalMin).toBeGreaterThan(M.asking)
    expect(M.totalMax).toBeGreaterThanOrEqual(M.totalMin)
  })
  it('la portada muestra la medición en código y el botón fijo no la tapa', () => {
    expect(readFileSync('src/app/page.tsx', 'utf8')).toContain('<HomeMeasurement />')
    expect(readFileSync('src/components/home/HomeMeasurement.tsx', 'utf8')).toContain('data-hide-sticky-cta')
    expect(readFileSync('src/components/home/StickyCta.tsx', 'utf8')).toContain('[data-hide-sticky-cta]')
  })
})
