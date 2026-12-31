import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'

const req = createRequire(import.meta.url)
type Pieza = { id: string; caption: string; slides: Record<string, unknown>[]; control: Record<string, string> }
const { revisarCalidad, revisarSemana } = req('../agent/instagram/calidad.cjs') as {
  revisarCalidad: (p: unknown) => string[]
  revisarSemana: (p: unknown[]) => string[]
}
const { revisarPieza } = req('../agent/control-instagram.cjs') as { revisarPieza: (p: unknown) => string[] }
const semana = JSON.parse(readFileSync('agent/instagram/ejemplo.json', 'utf8')) as Pieza[]

const con = (i: number, cambio: Record<string, unknown>) =>
  ({ ...semana[0], slides: semana[0].slides.map((s, n) => (n === i ? { ...s, ...cambio } : s)) })

describe('calidad de las placas de Instagram', () => {
  it('la semana de ejemplo cumple y solo le falta leer el Documento Maestro', () => {
    expect(revisarSemana(semana)).toEqual([])
    for (const p of semana) expect(revisarPieza(p)).toEqual(['falta control.documento_maestro'])
  })

  it('frena títulos largos, dos destacados y productos sin captura o sin leyenda', () => {
    expect(revisarCalidad(con(0, { titulo: 'uno dos tres cuatro cinco seis siete ocho nueve diez' }))[0]).toContain('máximo 9')
    expect(revisarCalidad(con(0, { titulo: '{uno} y {dos}' }))[0]).toContain('destacado')
    expect(revisarCalidad(con(1, { captura: undefined }))).toHaveLength(2)
    expect(revisarCalidad(con(1, { leyenda: '' }))[0]).toContain('leyenda')
  })

  it('frena una descripción en un solo bloque, sin pregunta ni destino', () => {
    expect(revisarCalidad({ ...semana[0], caption: 'Un bloque largo.' })).toHaveLength(3)
  })

  it('frena una semana con la misma ilustración o el mismo fondo en todas las portadas', () => {
    expect(revisarSemana([semana[0], { ...semana[0], id: 'x' }]).join()).toContain('misma ilustración')
    expect(revisarSemana([semana[0], semana[1], semana[3]]).join()).toContain('mismo fondo')
  })
})
