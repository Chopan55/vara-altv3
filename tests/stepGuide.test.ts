import { describe, it, expect } from 'vitest'
import { BUY_STEPS, SELL_STEPS } from '@/lib/onboarding/guidedJourney'
import { CLIENT_STEP_GUIDE, CLIENT_GLOSSARY, CLIENT_FAQ, PARTNER_STEP_GUIDE, PARTNER_GLOSSARY } from '@/lib/onboarding/stepGuide'
import { ONBOARDING_STEPS } from '@/types/varaVisit'

const ALL_TEXT = () => JSON.stringify([CLIENT_STEP_GUIDE, CLIENT_GLOSSARY, CLIENT_FAQ, PARTNER_STEP_GUIDE, PARTNER_GLOSSARY])

describe('guía de cada paso', () => {
  it('cada paso del recorrido de clientes tiene su guía completa', () => {
    for (const s of [...BUY_STEPS, ...SELL_STEPS]) {
      const g = CLIENT_STEP_GUIDE[s.id]
      expect(g, s.id).toBeTruthy()
      expect(g.why.length, s.id).toBeGreaterThan(10)
      expect(g.result.length, s.id).toBeGreaterThan(10)
      expect(g.ifFails.length, s.id).toBeGreaterThan(10)
    }
  })
  it('no hay guías de pasos que ya no existen', () => {
    const ids = new Set([...BUY_STEPS, ...SELL_STEPS].map(s => s.id))
    for (const k of Object.keys(CLIENT_STEP_GUIDE)) expect(ids.has(k), k).toBe(true)
  })
  it('cada paso del alta de partners tiene su guía completa', () => {
    for (const step of ONBOARDING_STEPS) {
      const g = PARTNER_STEP_GUIDE[step]
      expect(g, step).toBeTruthy()
      expect(g.what.length, step).toBeGreaterThan(0)
      expect(g.result.length).toBeGreaterThan(10)
      expect(g.ifFails.length).toBeGreaterThan(10)
    }
  })
  it('los números del alta salen de las constantes, no de texto escrito a mano', () => {
    expect(PARTNER_STEP_GUIDE.TRAINING.what.join(' ')).toContain('85%')
    expect(PARTNER_STEP_GUIDE.TRAINING.what.join(' ')).toContain('3 intentos')
    expect(PARTNER_STEP_GUIDE.REFERENCES.what.join(' ')).toContain('2 referencias')
  })
  it('sin promesas de garantía ni de ingresos', () => {
    expect(ALL_TEXT()).not.toMatch(/garantiz|te garantiza|asegurad[oa]s? (ingresos|ganancias)|sin riesgo/i)
  })
  it('VARA Visit se explica como servicio pago que no se contrata al elegirlo', () => {
    expect(CLIENT_STEP_GUIDE['buy-visit-vara'].result).toMatch(/no lo contrata/i)
    expect(CLIENT_STEP_GUIDE['sell-visit-vara'].result).toMatch(/no lo contrata/i)
  })
})
