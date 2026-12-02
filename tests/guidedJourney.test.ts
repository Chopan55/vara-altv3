import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  stepsFor, startJourney, currentStep, nextStep, prevStep, goToStep, dismiss, reopen,
  changeChoice, parseGuidedState, mergeJourneys, markDone, isStepDone, allDone, pendingSteps, assistantContext, progress, isFinished, GUIDED_VERSION,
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
  it('avanza sin dar nada por hecho y termina sin pasarse', () => {
    let s = startJourney('SELL', 'no')
    const total = stepsFor('SELL', 'no').length
    for (let i = 0; i < total + 3; i++) s = nextStep(s)
    expect(isFinished(s)).toBe(true)
    expect(s.index).toBe(total)
    expect(progress(s)).toEqual({ done: 0, total }) // recorrerlo no es hacerlo
    expect(allDone(s)).toBe(false)
    expect(currentStep(s)).toBeNull()
  })
  it('un paso se completa solo con la acción real (markDone), una vez, y solo si es de su camino', () => {
    let s = startJourney('BUY', 'no')
    s = markDone(s, 'buy-search')
    expect(s.completed).toEqual(['buy-search'])
    expect(isStepDone(s, 'buy-search')).toBe(true)
    expect(markDone(s, 'buy-search')).toBe(s) // repetir no cambia nada
    expect(markDone(s, 'sell-price')).toBe(s) // de otro camino: se ignora
    expect(markDone(s, 'inventado')).toBe(s)
    expect(progress(s)).toEqual({ done: 1, total: stepsFor('BUY', 'no').length })
  })
  it('sabe qué misiones faltan y cuándo hizo todas', () => {
    let s = startJourney('BUY', 'no')
    const steps = stepsFor('BUY', 'no')
    expect(pendingSteps(s)).toHaveLength(steps.length)
    for (const st of steps) s = markDone(s, st.id)
    expect(allDone(s)).toBe(true)
    expect(pendingSteps(s)).toEqual([])
  })
  it('VARA Visit sin elegir no exige misiones de VARA Visit', () => {
    const s = startJourney('BUY', 'no')
    expect(pendingSteps(s).some(st => st.visitOnly)).toBe(false)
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
    let s = nextStep(nextStep(markDone(markDone(startJourney('BUY', 'yes'), 'buy-search'), 'buy-analyze')))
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

describe('guidedJourney: unión con la cuenta', () => {
  const base = startJourney('BUY', 'no')
  const at = (n: number, extra: Partial<typeof base> = {}) => ({ ...markDone(nextStep(base), 'buy-search'), ...extra, updatedAt: n })

  it('sin nada local se usa lo de la cuenta, y al revés', () => {
    const remote = at(10)
    expect(mergeJourneys(null, remote, 'u1')).toBe(remote)
    expect(mergeJourneys(remote, null, 'u1')).toBe(remote)
    expect(mergeJourneys(null, null, 'u1')).toBeNull()
  })

  it('gana el más reciente; si empatan, el que tiene más pasos hechos', () => {
    const viejo = at(10)
    const nuevo = { ...markDone(markDone(nextStep(nextStep(base)), 'buy-search'), 'buy-analyze'), updatedAt: 20 }
    expect(mergeJourneys(viejo, nuevo, 'u1')).toBe(nuevo)
    expect(mergeJourneys(nuevo, viejo, 'u1')).toBe(nuevo)
    const igualFecha = { ...markDone(markDone(nextStep(nextStep(base)), 'buy-search'), 'buy-analyze'), updatedAt: 10 }
    expect(mergeJourneys(viejo, igualFecha, 'u1')).toBe(igualFecha)
  })

  it('lo hecho en cualquiera de los dos lados se conserva (solo crece)', () => {
    const base2 = startJourney('BUY', 'no')
    const pestanaA = { ...markDone(base2, 'buy-search'), updatedAt: 10 }
    const pestanaB = { ...markDone(base2, 'buy-analyze'), updatedAt: 20 }
    const m = mergeJourneys(pestanaA, pestanaB, 'u1')!
    expect([...m.completed].sort()).toEqual(['buy-analyze', 'buy-search'])
    expect(m.updatedAt).toBe(20) // el resto (paso actual) es del más reciente
    const m2 = mergeJourneys(pestanaB, pestanaA, 'u1')!
    expect([...m2.completed].sort()).toEqual(['buy-analyze', 'buy-search'])
  })

  it('al unir no se cuelan pasos de otro camino', () => {
    const compra = { ...markDone(startJourney('BUY', 'no'), 'buy-search'), updatedAt: 5 }
    const venta = { ...markDone(startJourney('SELL', 'no'), 'sell-price'), updatedAt: 9 }
    expect(mergeJourneys(compra, venta, 'u1')!.completed).toEqual(['sell-price'])
  })

  it('lo del navegador que es de OTRA cuenta se descarta (navegador compartido)', () => {
    const deOtro = at(99, { owner: 'otro' })
    const mio = at(1)
    expect(mergeJourneys(deOtro, mio, 'u1')).toBe(mio)
    expect(mergeJourneys(deOtro, null, 'u1')).toBeNull()
  })

  it('lo de un invitado (sin dueño) se conserva al iniciar sesión', () => {
    const invitado = at(5)
    expect(mergeJourneys(invitado, null, 'u1')).toBe(invitado)
  })

  it('al leer, conserva fecha y dueño válidos y descarta los inválidos', () => {
    const ok = parseGuidedState({ ...startJourney('SELL', 'yes'), updatedAt: 123, owner: 'abc' })
    expect(ok?.updatedAt).toBe(123)
    expect(ok?.owner).toBe('abc')
    const raro = parseGuidedState({ ...startJourney('SELL', 'yes'), updatedAt: 'x', owner: 42 })
    expect(raro).not.toBeNull()
    expect(raro).not.toHaveProperty('updatedAt')
    expect(raro).not.toHaveProperty('owner')
    expect(parseGuidedState(startJourney('SELL', 'yes'))).toEqual(startJourney('SELL', 'yes'))
  })
})

describe('migración del recorrido guiado', () => {
  const sql = readFileSync(join(process.cwd(), 'supabase/migrations/20261202000000_user_guided_journey.sql'), 'utf8')
  it('cada persona ve solo su fila y anónimos no acceden', () => {
    expect(sql).toMatch(/enable row level security/i)
    expect(sql).toMatch(/auth\.uid\(\) = user_id/)
    expect(sql).toMatch(/revoke all on user_guided_journey from public, anon, authenticated/i)
    expect(sql).toMatch(/pg_column_size\(state\) <= 4000/)
  })
  it('el servidor descarta escrituras viejas y decide la fecha', () => {
    expect(sql).toMatch(/create trigger user_guided_journey_guard/i)
    expect(sql).toMatch(/new_ts < old_ts/)
    expect(sql).toMatch(/revoke all on user_guided_journey from public, anon, authenticated/i)
  })
  it('no borra ni modifica datos existentes', () => {
    const code = sql.split('\n').filter(l => !l.trim().startsWith('--')).join('\n')
    expect(code).not.toMatch(/drop table|truncate|delete from|alter table (?!user_guided_journey)/i)
  })
})
