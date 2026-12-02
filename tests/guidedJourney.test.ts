import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import {
  stepsFor, startJourney, currentStep, nextStep, prevStep, goToStep, dismiss, reopen,
  changeChoice, parseGuidedState, assistantContext, progress, isFinished, GUIDED_VERSION,
  type GuidedGoal, type VisitChoice,
} from '@/lib/onboarding/guidedJourney'

const GOALS: GuidedGoal[] = ['BUY', 'SELL', 'BOTH']
const VISITS: VisitChoice[] = ['yes', 'no', 'undecided']

describe('guidedJourney: los 9 caminos', () => {
  for (const g of GOALS) for (const v of VISITS) {
    it(`${g} / VARA Visit ${v}: ids únicos y rutas que existen`, () => {
      const steps = stepsFor(g, v)
      expect(steps.length).toBeGreaterThan(0)
      expect(new Set(steps.map(s => s.id)).size).toBe(steps.length)
      for (const s of steps) expect(existsSync(`src/app${s.href}/page.tsx`), s.href).toBe(true)
      expect(steps.some(s => s.visitOnly)).toBe(v !== 'no')
    })
  }
  it('«ambas» = compra y después venta', () => {
    const lines = stepsFor('BOTH', 'no').map(s => s.line)
    expect(lines.indexOf('SELL')).toBeGreaterThan(lines.lastIndexOf('BUY') - 1)
    expect(lines.slice(0, lines.indexOf('SELL')).every(l => l === 'BUY')).toBe(true)
  })
})

describe('guidedJourney: avance', () => {
  it('avanza, marca hecho y termina sin pasarse', () => {
    let s = startJourney('SELL', 'no')
    const total = stepsFor('SELL', 'no').length
    for (let i = 0; i < total + 3; i++) s = nextStep(s)
    expect(isFinished(s)).toBe(true)
    expect(s.index).toBe(total)
    expect(progress(s)).toEqual({ done: total, total })
    expect(currentStep(s)).toBeNull()
  })
  it('volver no baja de 0 y goToStep ignora ids desconocidos', () => {
    let s = startJourney('BUY', 'no')
    expect(prevStep(s).index).toBe(0)
    s = goToStep(s, 'buy-money')
    expect(currentStep(s)?.id).toBe('buy-money')
    expect(goToStep(s, 'nope')).toBe(s)
  })
  it('cerrar y reabrir conserva el paso', () => {
    let s = nextStep(nextStep(startJourney('BUY', 'no')))
    s = reopen(dismiss(s))
    expect(s.dismissed).toBe(false)
    expect(s.index).toBe(2)
  })
  it('cambiar la elección conserva lo hecho y reubica el paso', () => {
    let s = nextStep(nextStep(startJourney('BUY', 'yes')))
    s = changeChoice(s, 'BOTH', 'no')
    expect(s.completed).toEqual(['buy-search', 'buy-analyze'])
    expect(currentStep(s)?.id).toBe('buy-compare')
    s = changeChoice(s, 'SELL', 'no')
    expect(s.completed).toEqual([])
    expect(currentStep(s)?.id).toBe('sell-property')
  })
})

describe('guidedJourney: lo guardado no es confiable', () => {
  const good = startJourney('BOTH', 'undecided')
  it('acepta un estado válido (objeto o texto)', () => {
    expect(parseGuidedState(good)).toEqual(good)
    expect(parseGuidedState(JSON.stringify(good))).toEqual(good)
  })
  it.each([
    ['null', null], ['texto roto', '{no'], ['número', 7], ['versión vieja', { ...good, version: 0 }],
    ['objetivo raro', { ...good, goal: 'RENT' }], ['visit raro', { ...good, visit: 'maybe' }],
    ['índice negativo', { ...good, index: -1 }], ['índice decimal', { ...good, index: 1.5 }],
    ['completed no lista', { ...good, completed: 'x' }], ['completed con objetos', { ...good, completed: [{}] }],
    ['texto enorme', 'x'.repeat(5000)],
  ])('rechaza %s', (_n, raw) => { expect(parseGuidedState(raw)).toBeNull() })
  it('recorta índice y descarta pasos que no existen', () => {
    const p = parseGuidedState({ ...good, index: 999, completed: ['buy-search', 'inventado'] })
    expect(p?.index).toBe(stepsFor('BOTH', 'undecided').length)
    expect(p?.completed).toEqual(['buy-search'])
  })
})

describe('guidedJourney: contenido y asistente', () => {
  it('no promete garantía ni reemplaza al escribano', () => {
    const text = stepsFor('BOTH', 'yes').map(s => `${s.title} ${s.body}`).join(' ').toLowerCase()
    expect(text).not.toMatch(/garant|sin sorpresas|100% seguro|asegurad/)
    expect(text).toContain('escribano')
    expect(text).toContain('no lo contrata')
  })
  it('el contexto del asistente solo tiene datos del recorrido', () => {
    const ctx = assistantContext(nextStep(startJourney('SELL', 'yes')))
    expect(Object.keys(ctx!).sort()).toEqual(['done', 'finished', 'goal', 'step', 'total', 'varaVisit'])
    expect(assistantContext(null)).toBeNull()
    expect(GUIDED_VERSION).toBe(1)
  })
})
