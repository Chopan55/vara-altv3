import { describe, it, expect } from 'vitest'
import { textProblem, profileProblems, profileCompleteness, PROFILE_LIMITS } from '@/lib/varaVisit/profile'
import { isPublicPath } from '@/lib/auth/routeAccess'
import { CONTACTO, PROMESAS, BIEN } from './profileTexts'

describe('perfil del partner: reglas de texto', () => {
  it('rechaza contacto fuera de VARA', () => {
    for (const t of CONTACTO) expect(textProblem(t), t).toBe('contacto')
  })
  it('rechaza promesas y garantías', () => {
    for (const t of PROMESAS) expect(textProblem(t), t).toBe('promesa')
  })
  it('acepta texto normal', () => {
    for (const t of BIEN) expect(textProblem(t), t).toBeNull()
  })
  it('avisa por campo, con límites', () => {
    const p = profileProblems({ headline: 'escribime a ana@gmail.com', aboutWhy: 'x'.repeat(PROFILE_LIMITS.about + 1), specialties: ['a', 'b'.repeat(41)] })
    expect(p.headline).toMatch(/contacto/)
    expect(p.aboutWhy).toMatch(/Máximo 400/)
    expect(p.specialties).toMatch(/hasta 40/)
    expect(profileProblems({ headline: 'Arquitecta en Pilar', specialties: ['PH', 'terrenos'] })).toEqual({})
  })
  it('máximo 8 especialidades', () => {
    expect(profileProblems({ specialties: Array.from({ length: 9 }, (_, i) => `esp ${i}`) }).specialties).toMatch(/Hasta 8/)
  })
})

describe('perfil del partner: medidor', () => {
  const vacio = { headline: null, specialties: [], aboutWhy: null, aboutFirst: null, aboutPromise: null, bio: null, profession: null, experienceYears: null, languages: [], coverageZones: [] }
  it('arranca en 0 y dice qué falta', () => {
    const m = profileCompleteness(vacio)
    expect(m.percent).toBe(0)
    expect(m.missing.map(x => x.key)).toEqual(['headline', 'about', 'specialties', 'profession', 'zones'])
  })
  it('suma cuando completa cada parte', () => {
    const m = profileCompleteness({ ...vacio, headline: 'Arquitecta', specialties: ['PH', 'casas'], aboutWhy: 'a', aboutFirst: 'b', profession: 'Arquitecta', experienceYears: 10, languages: ['Español'], coverageZones: ['Pilar'] })
    expect(m.percent).toBe(100)
    expect(m.missing).toEqual([])
  })
  it('«sobre mí» necesita al menos dos respuestas', () => {
    expect(profileCompleteness({ ...vacio, aboutWhy: 'solo una' }).parts.find(p => p.key === 'about')?.done).toBe(false)
  })
})

describe('perfil público del partner', () => {
  it('la página del perfil es pública (se comparte por enlace)', () => {
    expect(isPublicPath('/visitador/abc-123')).toBe(true)
    expect(isPublicPath('/visitadores-privado')).toBe(false)
  })
})
