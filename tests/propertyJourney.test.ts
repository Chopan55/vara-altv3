import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { PropertyJourney } from '@/components/properties/PropertyJourney'

function hrefs(html: string) {
  return [...html.matchAll(/href="([^"]+)"/g)].map(m => m[1])
}

describe('PropertyJourney', () => {
  it('compra: 4 pasos y enlaces de comprador', () => {
    const html = renderToStaticMarkup(createElement(PropertyJourney))
    expect(html).toContain('Del primer vistazo a las llaves')
    expect(hrefs(html)).toEqual(['/visitas', '/vara-visit', '/asistente', '/negociacion', '/escritura'])
  })
  it('venta: 4 pasos propios, sin promesas ni montos', () => {
    const html = renderToStaticMarkup(createElement(PropertyJourney, { mode: 'sell' }))
    expect(html).toContain('De publicar a entregar las llaves')
    expect(hrefs(html)).toEqual(['/preparar-venta', '/fotos-venta', '/precio-venta', '/interesados', '/vara-visit', '/ofertas', '/negociacion', '/escritura'])
    expect(html).toContain('servicio pago')
    expect(html).toContain('última palabra')
    expect(html).not.toMatch(/garant|\$\s?\d|USD/i)
  })
})
