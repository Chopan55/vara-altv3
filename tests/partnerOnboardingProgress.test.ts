import { describe, it, expect } from 'vitest'
import { onboardingProgress, type ProgressInput } from '@/lib/varaVisit/onboardingProgress'
import { buildNoticeEmail } from '@/lib/varaVisit/noticeEmail'
import { partnerFunnel } from '@/lib/varaVisit/partnerFunnel'

const partner = { homeZoneLabel: 'Pilar', serviceTypes: ['SHOW_PROPERTY' as const], verifiedIdentity: false, certified: false }
const base: ProgressInput = { partner, verification: null, training: null, referenceCount: 0 }
const stateOf = (i: ProgressInput) => Object.fromEntries(onboardingProgress(i).steps.map(s => [s.step, s.state]))

describe('progreso del alta del partner', () => {
  it('sin perfil: todo pendiente y el primer paso es cargar datos', () => {
    const p = onboardingProgress({ ...base, partner: null })
    expect(p.doneCount).toBe(0)
    expect(p.nextForYou?.step).toBe('PERSONAL_DATA')
    expect(p.ready).toBe(false)
  })

  it('con datos y zona, lo siguiente que te toca son las referencias', () => {
    const p = onboardingProgress(base)
    expect(p.doneCount).toBe(2)
    expect(p.nextForYou?.step).toBe('REFERENCES')
    expect(p.steps.find(s => s.step === 'IDENTITY')?.owner).toBe('VARA')
  })

  it('referencias cargadas sin confirmar quedan en revisión de VARA', () => {
    expect(stateOf({ ...base, referenceCount: 2 }).REFERENCES).toBe('IN_REVIEW')
    expect(stateOf({ ...base, referenceCount: 1 }).REFERENCES).toBe('TODO')
  })

  it('mapea los estados de verificación: en revisión, aprobado y rechazado', () => {
    const s = stateOf({
      ...base,
      verification: { identityStatus: 'IN_REVIEW', referenceCheckStatus: 'REJECTED', interviewStatus: 'VERIFIED', supervisedVisitsCompleted: 1 },
    })
    expect(s.IDENTITY).toBe('IN_REVIEW')
    expect(s.REFERENCES).toBe('REJECTED')
    expect(s.INTERVIEW).toBe('DONE')
    expect(s.SUPERVISED_VISITS).toBe('IN_PROGRESS')
  })

  it('examen aprobado espera confirmación; desaprobado con intentos vuelve a ser tuyo', () => {
    expect(stateOf({ ...base, training: { certificationStatus: 'QUIZ_PENDING', quizAttempts: 1, modulesCompleted: [] } }).TRAINING).toBe('IN_REVIEW')
    const failed = onboardingProgress({ ...base, referenceCount: 2, training: { certificationStatus: 'FAILED', quizAttempts: 1, modulesCompleted: [] } })
    expect(failed.steps.find(s => s.step === 'TRAINING')?.state).toBe('TODO')
    expect(failed.nextForYou?.step).toBe('TRAINING')
    expect(stateOf({ ...base, training: { certificationStatus: 'FAILED', quizAttempts: 3, modulesCompleted: [] } }).TRAINING).toBe('REJECTED')
  })

  it('listo para operar solo = todo aprobado y 3 supervisadas (el mismo criterio que la base)', () => {
    const all: ProgressInput = {
      partner: { ...partner, verifiedIdentity: true, certified: true },
      verification: { identityStatus: 'VERIFIED', referenceCheckStatus: 'VERIFIED', interviewStatus: 'VERIFIED', supervisedVisitsCompleted: 3 },
      training: { certificationStatus: 'CERTIFIED', quizAttempts: 1, modulesCompleted: [] },
      referenceCount: 2,
    }
    expect(onboardingProgress(all).ready).toBe(true)
    expect(onboardingProgress({ ...all, verification: { ...all.verification!, supervisedVisitsCompleted: 2 } }).ready).toBe(false)
  })
})

describe('email de aviso del alta', () => {
  it('escapa el texto y lleva al portal', () => {
    const e = buildNoticeEmail({ title: 'Aprobaste <el> examen', body: 'Seguí & listo' }, 'https://itsvara.com/')
    expect(e.subject).toBe('VARA Visit: Aprobaste <el> examen')
    expect(e.html).toContain('Aprobaste &lt;el&gt; examen')
    expect(e.html).toContain('Seguí &amp; listo')
    expect(e.text).toContain('https://itsvara.com/partner')
  })
})


describe('embudo de alta de partners', () => {
  const mk = (id: string, o: Partial<{ zone: string; identity: boolean; certified: boolean; status: string; completed: number; since: string }> = {}) => ({
    id, homeZoneLabel: o.zone ?? 'Pilar', serviceTypes: ['SHOW_PROPERTY' as const], verifiedIdentity: o.identity ?? false,
    certified: o.certified ?? false, status: (o.status ?? 'DRAFT') as 'DRAFT', memberSince: o.since ?? '2026-12-01T00:00:00Z',
    metrics: { completedVisits: o.completed ?? 0 },
  })

  it('es estricto y cuenta el abandono entre etapas', () => {
    const partners = [mk('a', { zone: '' }), mk('b'), mk('c', { identity: true }), mk('d', { identity: true, certified: true, status: 'ACTIVE', completed: 4 })]
    const v = new Map([
      ['c', { identityStatus: 'VERIFIED' as const, referenceCheckStatus: 'VERIFIED' as const, interviewStatus: 'NOT_STARTED' as const, supervisedVisitsCompleted: 0, overallStatus: 'IN_PROGRESS' as const, reviewedAt: null }],
      ['d', { identityStatus: 'VERIFIED' as const, referenceCheckStatus: 'VERIFIED' as const, interviewStatus: 'VERIFIED' as const, supervisedVisitsCompleted: 3, overallStatus: 'APPROVED' as const, reviewedAt: '2026-12-11T00:00:00Z' }],
    ])
    const t = new Map([
      ['c', { certificationStatus: 'FAILED' as const, quizAttempts: 2 }],
      ['d', { certificationStatus: 'CERTIFIED' as const, quizAttempts: 1 }],
    ])
    const f = partnerFunnel(partners, v, t)
    expect(f.stages.map(s => s.count)).toEqual([4, 3, 2, 2, 1, 1, 1, 1])
    expect(f.stages[1].dropFromPrevious).toBe(1)
    expect(f.quiz).toEqual({ took: 2, passed: 1, passRate: 0.5 })
    expect(f.medianDaysToApproval).toBe(10)
    expect(f.visits).toEqual({ active: 1, first: 1, third: 1, tenth: 0 })
  })

  it('sin partners no divide por cero', () => {
    const f = partnerFunnel([], new Map(), new Map())
    expect(f.total).toBe(0)
    expect(f.quiz.passRate).toBeNull()
    expect(f.medianDaysToApproval).toBeNull()
  })
})
