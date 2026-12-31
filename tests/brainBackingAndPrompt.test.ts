/** Fuentes de las fichas al modelo y prompt sin normativa de memoria (auditoría VARA Brain ADV-XX-0007 y 0008). */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { backingLine, formatKnowledgeBlock } from '@/lib/assistant/knowledgeRetrieval'
import { getKnowledge } from '@/data/knowledge'

describe('respaldo de las fichas en el prompt (ADV-XX-0007)', () => {
  it('una ficha de riesgo lleva sus fuentes, confianza, con quién confirmar y fecha', () => {
    const e = getKnowledge('riesgo-embargo-ejecucion')!
    const line = backingLine(e)
    expect(line).toMatch(/^Respaldo: /)
    for (const s of e.sources ?? []) expect(line).toContain(s)
    if (e.confirmWith?.length) expect(line).toContain('confirmar con')
  })
  it('el bloque MATERIAL DE VARA incluye el respaldo y la regla de citar solo lo respaldado', () => {
    const block = formatKnowledgeBlock([getKnowledge('riesgo-embargo-ejecucion')!, getKnowledge('sena')!])
    expect(block).toContain('MATERIAL DE VARA sobre lo que te preguntan')
    expect(block).toMatch(/Respaldo: /)
    expect(block).toMatch(/Solo podés nombrar una norma o artículo si figura en la línea «Respaldo»/)
  })
  it('una ficha sin fuentes no inventa una línea de respaldo', () => {
    const sena = getKnowledge('sena')!
    if (!sena.sources?.length) expect(backingLine(sena)).not.toMatch(/Respaldo/)
  })
  it('sin fichas no hay bloque', () => {
    expect(formatKnowledgeBlock([])).toBe('')
  })
  it('todas las fichas de riesgo tienen fuentes (si no, el modelo no puede citar nada de ellas)', () => {
    const sinFuentes: string[] = []
    for (const id of ['riesgo-dueno-fallecido', 'riesgo-venta-durante-sucesion', 'riesgo-condominio-parte-indivisa', 'mx-embargo-juicio', 'mx-propietario-fallecido']) {
      if (!getKnowledge(id)?.sources?.length) sinFuentes.push(id)
    }
    expect(sinFuentes).toEqual([])
  })
})

describe('prompt del chat: normativa solo desde material verificado (ADV-XX-0008)', () => {
  const route = readFileSync('src/app/api/chat/route.ts', 'utf8')
  it('ya no declara la normativa como «conocimiento propio» para responder de memoria', () => {
    expect(route).not.toContain('TU CONOCIMIENTO DEL DOMINIO (para responder')
    expect(route).toMatch(/los datos normativos concretos salen solo del material verificado/)
  })
  it('pide no dar normas, alícuotas ni plazos de memoria y decir quién lo confirma', () => {
    expect(route).toMatch(/no los des de memoria aunque creas saberlos/)
    expect(route).toMatch(/quién lo confirma/)
  })
})
