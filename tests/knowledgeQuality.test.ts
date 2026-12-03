/**
 * Calidad de la base de conocimiento del asistente.
 *
 * El conocimiento legal y práctico se escribe en muchas fichas: este test es el filtro que asegura
 * que todas cumplan las mismas reglas (formato, fuentes, sin montos que cambian, sin promesas,
 * sin mandar a la persona afuera, pantallas que existen). Si una ficha no cumple, no entra.
 */
import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { KNOWLEDGE, findKnowledge, knowledgeFor, entryCountry } from '@/data/knowledge'
import type { KnowledgeEntry } from '@/data/knowledgeTypes'

const kindOf = (e: KnowledgeEntry) => e.kind ?? 'process'
const text = (e: KnowledgeEntry) => [e.title, e.summary, e.body, ...(e.watchOut ?? []), e.benefit ?? '', e.howTo ?? '', ...(e.offerWhen ?? [])].join('\n')

/** Promesas y absolutos que VARA no puede decir. */
const PROMESAS = /garantiz|garantía de|100 ?% seguro|sin riesgo|riesgo cero|infalible|nunca falla|siempre es legal|te aseguramos|\basegurado\b/i
/** Porcentajes y montos: los calcula el motor regulatorio porque cambian. */
const NUMEROS_QUE_CAMBIAN = /\d+([.,]\d+)? ?%|\b(USD|U\$S|ARS|MXN|MX\$)\s?\d|\$ ?\d/
/** Mandar a la persona a herramientas de terceros (la regla principal del asistente). */
const AFUERA = /sketchup|autocad|roomsketcher|canva|pinterest|homestyler|planner ?5d|floorplanner|zonaprop|argenprop|mercado ?libre|inmuebles24|chatgpt|midjourney/i

describe('base de conocimiento: formato', () => {
  it('los ids son únicos y en minúscula con guiones', () => {
    const ids = KNOWLEDGE.map(e => e.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id, id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  })

  it('las palabras de búsqueda van en minúscula y sin tildes (al menos 3 en el proceso y 4 en las fichas nuevas)', () => {
    for (const e of KNOWLEDGE) {
      expect(e.terms.length, e.id).toBeGreaterThanOrEqual(kindOf(e) === 'process' ? 3 : 4)
      for (const t of e.terms) {
        expect(t, `${e.id}: «${t}»`).toBe(t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim())
        expect(t.length, `${e.id}: «${t}»`).toBeGreaterThanOrEqual(kindOf(e) === 'process' ? 2 : 3)
      }
    }
  })

  it('largos acotados (cada ficha entra al prompt: no puede salir cara)', () => {
    for (const e of KNOWLEDGE) {
      expect(e.title.length, e.id).toBeLessThanOrEqual(90)
      expect(e.summary.length, e.id).toBeLessThanOrEqual(240)
      expect(e.body.length, e.id).toBeLessThanOrEqual(kindOf(e) === 'process' ? 2600 : 1900)
      expect((e.watchOut ?? []).length, e.id).toBeLessThanOrEqual(6)
      for (const w of e.watchOut ?? []) expect(w.length, e.id).toBeLessThanOrEqual(220)
    }
  })

  it('todo lo que no es guía del proceso es «solo asistente» y no aparece en /guia', () => {
    for (const e of KNOWLEDGE) if (kindOf(e) !== 'process') expect(e.botOnly, e.id).toBe(true)
    for (const c of ['AR', 'MX'] as const) {
      for (const e of knowledgeFor(c)) expect(kindOf(e), e.id).toBe('process')
    }
  })
})

describe('base de conocimiento: contenido seguro', () => {
  it('sin promesas ni garantías', () => {
    for (const e of KNOWLEDGE) expect(text(e), e.id).not.toMatch(PROMESAS)
  })

  it('sin porcentajes ni montos que cambian (los calcula el motor regulatorio)', () => {
    for (const e of KNOWLEDGE) expect(text(e), e.id).not.toMatch(NUMEROS_QUE_CAMBIAN)
  })

  it('no manda a herramientas ni portales de terceros', () => {
    for (const e of KNOWLEDGE) expect(text(e), e.id).not.toMatch(AFUERA)
  })

  it('las fichas de México no mencionan figuras solo argentinas, y al revés', () => {
    const SOLO_AR = /\b(escribano|ganancias|iti\b|uif\b|boleto de compraventa|informe de dominio|inhibici[oó]n|cuil|cuit|afip|arba|agip|caba\b|registro de la propiedad inmueble)\b/i
    const SOLO_MX = /\b(notario p[uú]blico|predial|infonavit|isai|sat\b|rfc\b|curp\b|ejido|rpp\b|registro p[uú]blico de la propiedad)\b/i
    for (const e of KNOWLEDGE) {
      if (kindOf(e) === 'process') continue
      if (entryCountry(e) === 'MX') expect(text(e), e.id).not.toMatch(SOLO_AR)
      if (entryCountry(e) === 'AR') expect(text(e), e.id).not.toMatch(SOLO_MX)
    }
  })
})

describe('fichas de riesgo legal y práctico', () => {
  const risks = KNOWLEDGE.filter(e => e.kind === 'risk')
  it('cada una cita su base legal, dice qué tan firme es y con quién se confirma', () => {
    for (const e of risks) {
      expect(e.sources?.length ?? 0, `${e.id}: falta la fuente`).toBeGreaterThanOrEqual(1)
      expect(e.confidence, `${e.id}: falta confianza`).toBeDefined()
      expect(e.confirmWith?.length ?? 0, `${e.id}: falta con quién confirmar`).toBeGreaterThanOrEqual(1)
      expect(e.reviewed, `${e.id}: falta fecha de revisión`).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
  })
  it('las de confianza baja siempre dicen que se confirman con un profesional', () => {
    for (const e of risks.filter(r => r.confidence === 'baja')) expect(text(e).toLowerCase(), e.id).toMatch(/confirm|consult|profesional|escribano|abogado|notario/)
  })
  it('nombran al profesional que decide y no reemplazan su firma', () => {
    for (const e of risks) expect(text(e).toLowerCase(), e.id).toMatch(/escribano|notario|abogado|profesional|agrimensor|contador|arquitecto|ingeniero/)
  })
})

describe('fichas de funciones de VARA', () => {
  const products = KNOWLEDGE.filter(e => e.kind === 'product')
  it('cada una dice cuándo ofrecerla, qué gana la persona, cómo se usa y dónde está', () => {
    for (const e of products) {
      expect(e.offerWhen?.length ?? 0, `${e.id}: offerWhen`).toBeGreaterThanOrEqual(2)
      expect(e.benefit, `${e.id}: benefit`).toBeTruthy()
      expect(e.howTo, `${e.id}: howTo`).toBeTruthy()
      expect(e.href, `${e.id}: href`).toMatch(/^\/[a-z0-9\-/]*(\?[a-z0-9=&\-_]+)?$/i)
    }
  })
  it('la pantalla a la que apuntan existe', () => {
    for (const e of products) {
      const path = (e.href ?? '/').split('?')[0].replace(/\/$/, '')
      const file = path === '' ? 'src/app/page.tsx' : `src/app${path}/page.tsx`
      expect(existsSync(join(process.cwd(), file)), `${e.id}: no existe ${file}`).toBe(true)
    }
  })
})

describe('búsqueda: el asistente encuentra la ficha correcta', () => {
  it('sigue encontrando lo de siempre (proceso) en cada país', () => {
    expect(findKnowledge('seña', undefined, 4, 'AR')[0]?.id).toBe('sena')
    expect(findKnowledge('apartado', undefined, 4, 'MX')[0]?.id).toBe('mx-apartado')
  })
  it('nunca mezcla países', () => {
    for (const q of ['sucesión', 'herencia', 'divorcio', 'estafa', 'humedad', 'poder', 'hipoteca']) {
      for (const c of ['AR', 'MX'] as const) for (const e of findKnowledge(q, undefined, 5, c)) expect(entryCountry(e), `${q} → ${e.id}`).toBe(c)
    }
  })
})

import { capKnowledge } from '@/data/knowledge'

describe('búsqueda: topes y variedad', () => {
  it('el tope de caracteres deja siempre la mejor ficha y descarta lo que se pasa', () => {
    const big = (id: string, n: number): KnowledgeEntry => ({ id, title: id, terms: ['a', 'b', 'c', 'd'], audience: 'BOTH', summary: 'x', body: 'y'.repeat(n) })
    const out = capKnowledge([big('uno', 5000), big('dos', 4000), big('tres', 1000)], 7500)
    expect(out.map(e => e.id)).toEqual(['uno', 'tres'])
    expect(capKnowledge([big('solo', 9000)], 1000).map(e => e.id)).toEqual(['solo'])
  })
  it('una variante de la palabra encuentra la ficha (raíz): «escrituracion» → escritura', () => {
    expect(findKnowledge('cuanto demora la escrituracion', undefined, 4, 'AR').some(e => e.id === 'escritura')).toBe(true)
  })
})

describe('búsqueda: preguntas reales de la gente encuentran la ficha correcta', () => {
  const casos: [string, 'AR' | 'MX', string][] = [
    ['murió el dueño de la casa que quiero comprar, qué hago', 'AR', 'riesgo-dueno-fallecido'],
    ['me piden la seña en una cuenta de otra persona', 'AR', 'riesgo-falso-escribano-cbu'],
    ['el vendedor viene con un poder y me da desconfianza', 'AR', 'riesgo-poder-especial-general'],
    ['la pared del dormitorio tiene humedad y manchas', 'AR', 'arq-humedad'],
    ['cómo preparo mi casa para venderla más rápido', 'AR', 'decor-vender-despersonalizar'],
    ['para qué sirve VARA Visit y cuándo me conviene', 'AR', 'producto-cuando-vara-visit'],
    ['quiero saber si el precio del aviso es razonable', 'AR', 'producto-analizar-aviso'],
    ['la casa está en un divorcio, la vende solo el marido', 'AR', 'riesgo-divorcio-sin-liquidar'],
    ['me ofrecen un departamento en pozo', 'AR', 'riesgo-compra-en-pozo'],
    ['mi vecino dice que la casa tiene una servidumbre', 'AR', 'riesgo-servidumbres-restricciones'],
    ['el terreno es ejidal, ¿se puede comprar?', 'MX', 'mx-ejido-tierra-ejidal'],
    ['falleció el propietario y los herederos quieren vender', 'MX', 'mx-propietario-fallecido'],
    ['me piden anticipo por transferencia antes de ver la escritura', 'MX', 'mx-anticipo-cuenta-ajena'],
    ['para qué sirve analizar propiedad en VARA', 'MX', 'mx-producto-analizar-anuncio'],
  ]
  for (const [q, c, id] of casos) {
    it(`${c}: «${q}» → ${id}`, () => {
      expect(findKnowledge(q, undefined, 4, c).map(e => e.id)).toContain(id)
    })
  }
  it('un saludo suelto no trae fichas de relleno', () => {
    expect(findKnowledge('hola', undefined, 4, 'AR')).toEqual([])
  })
})
