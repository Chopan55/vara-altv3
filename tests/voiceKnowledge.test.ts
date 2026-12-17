/** La voz arranca con el material crítico de VARA (auditoría VARA Brain, ADV-XX-0009). Sin red. */
import { describe, expect, it } from 'vitest'
import { VOICE_CRITICAL_IDS, VOICE_KNOWLEDGE_MAX_CHARS, voiceKnowledge } from '@/lib/assistant/voiceKnowledge'
import { getKnowledge } from '@/data/knowledge'
import { buildRealtimeSession } from '@/lib/assistant/realtimeSession'

describe('guía de conocimiento de la voz', () => {
  it('todas las fichas críticas existen en la base (si alguien renombra una, salta este test)', () => {
    for (const c of ['AR', 'MX'] as const) for (const id of VOICE_CRITICAL_IDS[c]) expect(getKnowledge(id), id).toBeTruthy()
  })
  it('Argentina: trae sucesión, embargo, condominio y seña, y la regla del riesgo combinado', () => {
    const t = voiceKnowledge('AR')
    for (const id of ['riesgo-dueno-fallecido', 'riesgo-venta-durante-sucesion', 'riesgo-embargo-ejecucion', 'riesgo-condominio-parte-indivisa', 'sena']) {
      expect(t).toContain(getKnowledge(id)!.title)
    }
    expect(t).toMatch(/RIESGO COMBINADO/)
    expect(t).toMatch(/escribano/)
    expect(t).not.toMatch(/notario/)
  })
  it('México: usa sus fichas y notario, sin voseo', () => {
    const t = voiceKnowledge('MX')
    expect(t).toContain(getKnowledge('mx-propietario-fallecido')!.title)
    expect(t).toContain(getKnowledge('mx-embargo-juicio')!.title)
    expect(t).toMatch(/notario/)
    expect(t).not.toMatch(/\b(tenés|podés|decí|usalo)\b/)
  })
  it('sin país: solo la regla general, sin fichas de un país', () => {
    const t = voiceKnowledge(null)
    expect(t).toMatch(/RIESGO COMBINADO/)
    expect(t).not.toContain(getKnowledge('sena')!.title)
    expect(t).not.toContain(getKnowledge('mx-apartado')!.title)
  })
  it('respeta el tope de texto', () => {
    for (const c of ['AR', 'MX', null] as const) expect(voiceKnowledge(c).length).toBeLessThanOrEqual(VOICE_KNOWLEDGE_MAX_CHARS)
  })
  it('la sesión de voz lleva la guía en sus instrucciones', () => {
    const s = buildRealtimeSession(undefined, voiceKnowledge('AR'), 'AR')
    expect(s.session.instructions).toMatch(/Material de VARA/)
    expect(s.session.instructions).toContain(getKnowledge('riesgo-embargo-ejecucion')!.title)
  })
})
