/**
 * El ITI (Impuesto a la Transferencia de Inmuebles) está derogado desde el 08/07/2024 (Ley 27.743).
 * Ninguna pantalla, ficha ni ejemplo puede presentarlo como un costo vigente de la venta.
 */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { KNOWLEDGE } from '@/data/knowledge'
import { mockSellPilar } from '@/data/mock'
import { getJurisdiction } from '@/lib/jurisdiction'

const src = (p: string) => readFileSync(join(process.cwd(), p), 'utf-8')

describe('ITI derogado', () => {
  it('la ficha del vendedor dice que el ITI está derogado', () => {
    const e = KNOWLEDGE.find((k) => k.id === 'iti-ganancias')
    expect(e).toBeDefined()
    const t = `${e!.summary}\n${e!.body}`
    expect(t).toMatch(/derogad/i)
    expect(t).toMatch(/27\.743/)
    expect(t).not.toMatch(/corresponde el Impuesto a la Transferencia/i)
  })

  it('la operación de ejemplo no cobra ITI', () => {
    for (const c of mockSellPilar.costs) {
      expect(c.label).not.toMatch(/\bITI\b|Impuesto a la Transferencia/i)
      expect(c.source ?? '').not.toMatch(/23\.905/)
    }
  })

  it('el panel del vendedor no muestra el ITI como costo', () => {
    expect(src('src/components/dashboard/DashboardParts.tsx')).not.toMatch(/'ITI \/ Ganancia'/)
  })

  it('el prompt del chat aclara que el ITI está derogado', () => {
    const route = src('src/app/api/chat/route.ts')
    expect(route).toMatch(/ITI está derogado/)
    expect(route).not.toMatch(/honorarios de escribano, ITI, Ganancias\)/)
  })

  it('Argentina no nombra al ITI como su impuesto de transferencia', () => {
    expect(getJurisdiction('AR').transferTaxLabel).not.toBe('ITI')
  })
})
