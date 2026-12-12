import { describe, it, expect } from 'vitest'
import { buildVisitInsights, groupBuyerQuestions, nextStepOf } from '@/lib/varaVisit/reportInsights'
import { getKnowledge } from '@/data/knowledge'
import type { VisitReport } from '@/types/varaVisit'

const report = (over: Partial<VisitReport> = {}): VisitReport => ({
  id: 'r1', bookingId: 'b1', partnerId: 'p1', attendeesCount: 1,
  roomsShown: [], questionsAsked: [], observations: [], issues: [],
  photoPaths: [], checklistResults: {}, generatedAt: '2026-12-12T10:00:00Z',
  ...over,
})

describe('buildVisitInsights', () => {
  it('cruza una observación de humedad con la ficha de arquitecto y la marca a revisar', () => {
    const ins = buildVisitInsights(report({ observations: ['Manchas de humedad y salitre en la parte baja de la pared del living'] }), { serviceType: 'ACCOMPANY_VISIT' })
    expect(ins.findings).toHaveLength(1)
    const f = ins.findings[0]
    expect(f.knowledgeId).toBe('arq-humedad')
    expect(f.severity).toBe('MEDIUM')
    expect(f.evidence[0]).toContain('salitre')
    expect(f.nextStep).toBeTruthy()
    expect(ins.askSeller).toHaveLength(1)
    expect(ins.headline).toContain('1 hallazgo')
  })

  it('dos hechos del mismo tema se juntan en un hallazgo con las dos evidencias', () => {
    const ins = buildVisitInsights(report({
      observations: ['Olor a humedad en el dormitorio', 'Mancha de humedad en el techo del baño'],
    }), { serviceType: 'ACCOMPANY_VISIT' })
    const hum = ins.findings.filter(f => f.knowledgeId === 'arq-humedad')
    expect(hum).toHaveLength(1)
    expect(hum[0].evidence).toHaveLength(2)
  })

  it('un problema de seguridad que marcó el partner es importante aunque no haya ficha', () => {
    const ins = buildVisitInsights(report({
      issues: [{ id: 'i1', category: 'SAFETY', description: 'Baranda del balcón floja', severity: 'LOW' }],
    }), { serviceType: 'ACCOMPANY_VISIT' })
    expect(ins.counts.HIGH).toBe(1)
    expect(ins.findings[0].severity).toBe('HIGH')
  })

  it('no interpreta coordinación ni acceso como estado de la casa', () => {
    const ins = buildVisitInsights(report({
      issues: [{ id: 'i1', category: 'SCHEDULING', description: 'El corredor llegó 20 minutos tarde', severity: 'MEDIUM' }],
    }), { serviceType: 'ACCOMPANY_VISIT' })
    expect(ins.findings).toHaveLength(0)
    expect(ins.otherFacts).toHaveLength(0)
  })

  it('un hecho sin ficha se muestra tal cual, sin inventar significado', () => {
    const ins = buildVisitInsights(report({ observations: ['Se recorrieron tres ambientes'] }), { serviceType: 'ACCOMPANY_VISIT' })
    expect(ins.findings).toHaveLength(0)
    expect(ins.otherFacts).toEqual(['Se recorrieron tres ambientes'])
  })

  it('al vendedor no le arma preguntas para el vendedor', () => {
    const ins = buildVisitInsights(report({ observations: ['Mancha de humedad en el techo del baño'] }), { serviceType: 'SHOW_PROPERTY' })
    expect(ins.askSeller).toHaveLength(0)
    expect(ins.headline).toContain('hallazgo')
  })

  it('sin hechos, lo dice', () => {
    const ins = buildVisitInsights(report(), { serviceType: 'ACCOMPANY_VISIT' })
    expect(ins.headline).toContain('no dejó hallazgos')
  })
})

describe('nextStepOf', () => {
  it('extrae el «Qué hacer» de una ficha', () => {
    const e = getKnowledge('arq-humedad')!
    expect(nextStepOf(e)).toMatch(/arquitecto/)
  })
})

describe('groupBuyerQuestions', () => {
  it('agrupa por tema y cuenta en cuántas visitas apareció', () => {
    const { topics, other } = groupBuyerQuestions([
      report({ bookingId: 'b1', questionsAsked: ['¿Cuánto son las expensas?', '¿Es apto crédito?'] }),
      report({ bookingId: 'b2', questionsAsked: ['¿Las expensas incluyen calefacción?', '¿Tiene vista al río?'] }),
    ])
    expect(topics[0].id).toBe('expensas')
    expect(topics[0].visits).toBe(2)
    expect(topics[0].questions).toHaveLength(2)
    expect(topics.find(t => t.id === 'precio' || t.id === 'papeles')).toBeTruthy()
    expect(other).toEqual(['¿Tiene vista al río?'])
  })
})
