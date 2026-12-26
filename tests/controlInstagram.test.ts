import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'

const { revisarPieza, exigir } = createRequire(import.meta.url)('../agent/control-instagram.cjs') as {
  revisarPieza: (p: unknown) => string[]
  exigir: (p: unknown) => void
}

const buena = {
  id: '01',
  slides: ['Encontrar la casa es solo el principio', 'VARA ordena los próximos pasos de tu operación inmobiliaria.'],
  caption: 'Entendé qué comprás y cuánto cuesta avanzar. Comprá y vendé a tu manera.',
  control: { necesidad: 'n', valor_vara: 'v', evidencia: 'e', documento_maestro: '2026-12-26', manual_de_marca: '2026-12-26' },
}

describe('control editorial de Instagram', () => {
  it('deja pasar una pieza que habla del valor propio', () => {
    expect(revisarPieza(buena)).toEqual([])
    expect(() => exigir([buena])).not.toThrow()
  })

  it.each([
    'VARA e inmobiliaria: hacen cosas distintas',
    'Una inmobiliaria puede comercializar una propiedad e intermediar en la operación.',
    '¿VARA o una inmobiliaria?',
    'Ahora podés comprar sin inmobiliarias o terceros',
    'Si buscás intermediación, recurrí a otro',
    'A diferencia de otros, te explicamos todo',
    'Sin pagar comisión',
    'Lo que no te cuentan antes de firmar',
    'Resultado garantizado',
    'Ahorrá 40% en tu compra',
  ])('frena «%s» en placas y en la descripción', texto => {
    expect(revisarPieza({ ...buena, slides: [texto] })).not.toEqual([])
    expect(revisarPieza({ ...buena, caption: texto })).not.toEqual([])
    expect(() => exigir([{ ...buena, focus: texto }])).toThrow('NO PUBLICAR')
  })

  it('exige haber leído el Documento Maestro y el manual', () => {
    expect(revisarPieza({ ...buena, control: undefined })).toHaveLength(5)
    expect(revisarPieza({ ...buena, control: { ...buena.control, documento_maestro: 'sí' } })).toHaveLength(1)
  })

  it('no aprueba una lista vacía', () => {
    expect(() => exigir([])).toThrow()
  })
})
