import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { startJourney, stepsFor, currentStep, nextStep, FIRST_LEG } from '@/lib/onboarding/guidedJourney'
import { onStepRoute, targetSelectors, spotlightCopy, hrefAfterNext, hrefAfterPrev } from '@/lib/onboarding/spotlight'

describe('spotlight del recorrido', () => {
  const state = startJourney('BUY', 'no')

  it('reconoce la pantalla del paso y sus subrutas, pero no rutas parecidas', () => {
    const step = currentStep(state)!
    expect(onStepRoute(step.href, step)).toBe(true)
    expect(onStepRoute(step.href + '/123', step)).toBe(true)
    expect(onStepRoute(step.href + '-otra', step)).toBe(false)
    expect(onStepRoute('/', step)).toBe(false)
  })

  it('apunta primero a un data-tour propio y cae al título de la pantalla', () => {
    const sel = targetSelectors({ id: 'buy-search' })
    expect(sel[0]).toBe('[data-tour~="buy-search"]')
    expect(sel).toContain('main h1')
  })

  it('cada paso tiene una acción corta y concreta', () => {
    for (const goal of ['BUY', 'SELL', 'BOTH'] as const) {
      for (const s of stepsFor(goal, 'yes')) {
        expect(s.action.length, s.id).toBeGreaterThan(10)
        expect(s.action.length, s.id).toBeLessThanOrEqual(140)
      }
    }
  })

  it('el texto del cartel dice qué es, qué hacer y en qué paso va', () => {
    const copy = spotlightCopy(state, currentStep(state)!)
    expect(copy.progressLabel).toBe('Paso 1 de 6')
    expect(copy.description).toContain('Ahora:')
    expect(copy.title).toBe(currentStep(state)!.title)
  })

  it('no promete garantías en ningún texto del cartel', () => {
    for (const s of stepsFor('BOTH', 'yes')) {
      const text = `${s.title} ${s.body} ${s.action}`.toLowerCase()
      expect(text, s.id).not.toMatch(/garant/)
    }
  })

  it('siguiente y anterior llevan a la pantalla del paso que corresponde', () => {
    const steps = stepsFor('BUY', 'no')
    expect(hrefAfterNext(state)).toBe(steps[1].href)
    expect(hrefAfterPrev(nextStep(state))).toBe(steps[0].href)
  })

  it('al terminar no hay pantalla siguiente', () => {
    let s = state
    for (let i = 0; i < stepsFor('BUY', 'no').length; i++) s = nextStep(s)
    expect(hrefAfterNext(s)).toBeNull()
  })

  it('el primer hito es más corto que cualquier camino', () => {
    for (const goal of ['BUY', 'SELL', 'BOTH'] as const) {
      for (const visit of ['yes', 'no', 'undecided'] as const) {
        expect(FIRST_LEG).toBeLessThan(stepsFor(goal, visit).length)
      }
    }
  })

  it('cada paso tiene su marca data-tour en alguna pantalla (no cae al título sin querer)', () => {
    const tokens = new Set<string>()
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const full = join(dir, name)
        if (statSync(full).isDirectory()) walk(full)
        else if (full.endsWith('.tsx')) {
          for (const m of readFileSync(full, 'utf8').matchAll(/data-tour="([^"]+)"/g)) m[1].split(/\s+/).forEach(t => tokens.add(t))
        }
      }
    }
    walk(join(process.cwd(), 'src'))
    for (const s of stepsFor('BOTH', 'yes')) expect(tokens.has(s.id), `falta data-tour para ${s.id}`).toBe(true)
  })

  it('cada paso tiene su acción real que lo completa (markJourneyStepDone) en alguna pantalla', () => {
    const ids = new Set<string>()
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const full = join(dir, name)
        if (statSync(full).isDirectory()) walk(full)
        else if (/\.(tsx|ts)$/.test(full)) {
          for (const m of readFileSync(full, 'utf8').matchAll(/markJourneyStepDone\(([^)]*)\)/g)) {
            for (const t of m[1].matchAll(/'([a-z-]+)'/g)) ids.add(t[1])
          }
        }
      }
    }
    walk(join(process.cwd(), 'src'))
    for (const s of stepsFor('BOTH', 'yes')) expect(ids.has(s.id), `ninguna acción real completa el paso ${s.id}`).toBe(true)
  })
})

import { shouldOfferJourney } from '@/lib/onboarding/offer'

describe('oferta del recorrido al terminar el alta', () => {
  const base = { pending: true, alreadyOffered: false, hasJourney: false, pathname: '/dashboard' }
  it('se ofrece al llegar a la plataforma después del alta', () => {
    expect(shouldOfferJourney(base)).toBe(true)
    expect(shouldOfferJourney({ ...base, pathname: '/analizar' })).toBe(true)
    expect(shouldOfferJourney({ ...base, pathname: '/dashboard/algo' })).toBe(true)
  })
  it('no se ofrece si no hay alta reciente, si ya se ofreció o si ya tiene recorrido', () => {
    expect(shouldOfferJourney({ ...base, pending: false })).toBe(false)
    expect(shouldOfferJourney({ ...base, alreadyOffered: true })).toBe(false)
    expect(shouldOfferJourney({ ...base, hasJourney: true })).toBe(false)
  })
  it('no se ofrece mientras crea la cuenta o inicia sesión', () => {
    for (const p of ['/', '/empezar', '/onboarding', '/auth', '/login', '/registro', '/dashboardx']) {
      expect(shouldOfferJourney({ ...base, pathname: p }), p).toBe(false)
    }
  })
})
