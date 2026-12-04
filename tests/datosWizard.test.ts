import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { DatosWizard } from '@/components/publicar/DatosWizard'
import { EMPTY_FORM } from '@/components/publicar/model'

describe('DatosWizard', () => {
  it('arranca en el paso 1 con una sola pregunta, el tipo de propiedad y la salida a la página completa', () => {
    const html = renderToStaticMarkup(createElement(DatosWizard, { form: EMPTY_FORM, set: () => {}, toggleFeature: () => {}, onDone: () => {} }))
    expect(html).toContain('Paso 1 de 7')
    expect(html).toContain('¿Qué tipo de propiedad es?')
    expect(html).toContain('Departamento')
    expect(html).toContain('Prefiero completar todo en una página')
    expect(html).not.toContain('¿Cuánto querés pedir?')
    expect(html).not.toMatch(/garant/i)
  })
})
