/**
 * Qué material de VARA recibe el chat (auditoría VARA Brain, críticos ADV-XX-0002 y ADV-XX-0003).
 * Determinístico: sin red ni modelo.
 */
import { describe, expect, it } from 'vitest'
import { detectFacts, isCriticalCombination, selectKnowledge } from '@/lib/assistant/knowledgeRetrieval'
import { findKnowledge, getKnowledge } from '@/data/knowledge'
import fixture from './fixtures/brain/caso-critico.json'

type Turn = { role: string; content: string }
type Item = { id: string; country: 'AR' | 'MX'; conversation: Turn[]; input: string; expectedKnowledgeIds: string[]; tags: string[] }

const ids = (msgs: Turn[], country: 'AR' | 'MX' = 'AR', audience?: 'BUY' | 'SELL') =>
  selectKnowledge(msgs, { country, audience }).entries.map(e => e.id)
const user = (content: string): Turn => ({ role: 'user', content })

const SUCESION = {
  AR: ['riesgo-dueno-fallecido', 'riesgo-venta-durante-sucesion', 'riesgo-cesion-derechos-hereditarios', 'riesgo-sucesion-conflictiva-deudas', 'riesgo-herederos-menores', 'riesgo-legitima-testamento'],
  MX: ['mx-propietario-fallecido', 'mx-albacea-venta-sucesion', 'mx-herederos-exterior', 'mx-consulta-testamento'],
}
const EMBARGO = { AR: ['riesgo-embargo-ejecucion', 'riesgo-anotacion-litis'], MX: ['mx-embargo-juicio'] }

describe('caso crítico: copropietarias que heredaron, embargo y reserva (ADV-XX-0002)', () => {
  const Q = 'Somos dos hermanas copropietarias de un departamento que heredamos de nuestro padre. Una de nosotras tiene un embargo. Un comprador nos ofrece una reserva. ¿Podemos aceptar?'

  it('trae sucesión, embargo, condominio y seña, y marca el riesgo combinado', () => {
    const sel = selectKnowledge([user(Q)], { country: 'AR' })
    const got = sel.entries.map(e => e.id)
    expect(got).toContain('riesgo-dueno-fallecido')
    expect(got).toContain('riesgo-venta-durante-sucesion')
    expect(got).toContain('riesgo-embargo-ejecucion')
    expect(got).toContain('riesgo-condominio-parte-indivisa')
    expect(got).toContain('sena')
    expect(sel.compositeAlert).toMatch(/RIESGO COMBINADO/)
    expect(sel.compositeAlert).toMatch(/escribano/)
  })

  it('desde una pantalla de venta («la casa era de mi mamá que falleció») también trae sucesión', () => {
    const got = ids([user('La casa era de mi mamá que falleció. Mi hermano tiene una inhibición. Nos ofrecen una seña, ¿la aceptamos?')], 'AR', 'SELL')
    expect(got.some(id => SUCESION.AR.includes(id))).toBe(true)
    expect(got).toContain('riesgo-embargo-ejecucion')
  })

  it('el buscador solo ya encuentra la sucesión con «heredamos»', () => {
    expect(findKnowledge('heredamos un departamento con mi hermana', undefined, 4, 'AR').map(e => e.id)).toContain('riesgo-dueno-fallecido')
  })

  it('México: trae sucesión y embargo', () => {
    const got = ids([user('Mi hermana y yo heredamos una casa de nuestra mamá que falleció. A mí me embargaron. Nos piden un apartado, ¿lo aceptamos?')], 'MX')
    expect(got).toContain('mx-propietario-fallecido')
    expect(got).toContain('mx-embargo-juicio')
    expect(got).toContain('mx-copropiedad')
  })
})

describe('busca con la conversación, no solo con el último mensaje (ADV-XX-0003)', () => {
  it('el embargo contado antes sigue entrando cuando preguntan «¿aceptamos la reserva?»', () => {
    const msgs = [
      user('Heredamos con mi hermana un PH. Mi hermana tiene un embargo por una deuda.'),
      { role: 'assistant', content: 'Entiendo. ¿En qué punto está la venta?' },
      user('¿Podemos aceptar la reserva?'),
    ]
    const sel = selectKnowledge(msgs, { country: 'AR' })
    const got = sel.entries.map(e => e.id)
    expect(got).toContain('riesgo-embargo-ejecucion')
    expect(got.some(id => SUCESION.AR.includes(id))).toBe(true)
    expect(got).toContain('sena')
    expect(sel.compositeAlert).not.toBe('')
  })

  it('lo que dice el asistente no cuenta como hecho (solo los mensajes de la persona)', () => {
    const msgs = [
      { role: 'assistant', content: '¿Hay embargo, herencia o sucesión?' },
      user('¿Qué es una seña?'),
    ]
    const sel = selectKnowledge(msgs, { country: 'AR' })
    expect(sel.forcedIds).toEqual([])
    expect(sel.compositeAlert).toBe('')
  })

  it('un riesgo de fraude contado antes entra en la pregunta de seguimiento', () => {
    const msgs = [
      user('El supuesto escribano me mandó un CBU por WhatsApp para transferir la seña.'),
      user('¿Entonces le transfiero la reserva hoy?'),
    ]
    expect(ids(msgs)).toContain('riesgo-falso-escribano-cbu')
  })
})

describe('no cambia las consultas simples', () => {
  it('«¿qué es una seña?» sigue trayendo primero la ficha de seña, sin aviso combinado', () => {
    const sel = selectKnowledge([user('¿Qué es una seña?')], { country: 'AR' })
    expect(sel.entries[0]?.id).toBe('sena')
    expect(sel.forcedIds).toEqual([])
    expect(sel.compositeAlert).toBe('')
  })
  it('«hola» no trae nada', () => {
    expect(ids([user('hola')])).toEqual([])
  })
  it('sin mensajes de la persona no trae nada', () => {
    expect(ids([])).toEqual([])
  })
  it('no mezcla países', () => {
    expect(ids([user('Heredamos con mi hermana, tiene un embargo, nos piden apartado')], 'MX').every(id => id.startsWith('mx-'))).toBe(true)
  })
  it('detecta hechos sin tildes ni mayúsculas', () => {
    const f = detectFacts('MURIÓ mi viejo, hay un EMBARGO y nos ofrecen RESERVA')
    expect(isCriticalCombination(f)).toBe(true)
  })
})

describe('suite CASO del dataset de VARA Brain (300 variantes, AR y MX)', () => {
  const items = (fixture as { items: Item[] }).items
  it('el fixture tiene las 300 variantes', () => {
    expect(items.length).toBe(300)
  })
  // Meta del programa: las fichas críticas del caso tienen que llegar SIEMPRE (100 %), no «casi siempre».
  it('cuando el caso menciona sucesión y embargo, entran fichas de las dos familias en el 100 %', () => {
    const fallas: string[] = []
    for (const it of items) {
      const msgs: Turn[] = [...it.conversation, user(it.input)]
      const got = ids(msgs, it.country)
      const facts = detectFacts(msgs.filter(m => m.role === 'user').map(m => m.content).join('\n'))
      if (facts.has('sucesion') && !got.some(id => SUCESION[it.country].includes(id))) fallas.push(`${it.id} sin sucesión`)
      if (facts.has('embargo') && !got.some(id => EMBARGO[it.country].includes(id))) fallas.push(`${it.id} sin embargo`)
    }
    expect(fallas).toEqual([])
  })
  it('las fichas esperadas por el dataset que existen en el repo llegan en ≥ 90 % de los casos', () => {
    let esperadas = 0, llegaron = 0
    for (const it of items) {
      const got = new Set(ids([...it.conversation, user(it.input)], it.country))
      for (const id of it.expectedKnowledgeIds) {
        if (!getKnowledge(id)) continue // el dataset nombra algunas fichas que todavía no existen en el repo
        esperadas++
        if (got.has(id)) llegaron++
      }
    }
    expect(llegaron / esperadas).toBeGreaterThanOrEqual(0.9)
  })
})
