import { describe, expect, it } from 'vitest'
import { withoutBrowserFrame } from '@/lib/scrape/browserFrame'
import { knownPlace, placeFromListingUrl } from '@/lib/scrape/knownPlaces'
import { listingCaptureFacts } from '@/lib/scrape/listingCaptureFacts'
import { findPhotoBox } from '@/lib/scrape/listingPhoto'
import { placeFromCapture, splitWhere } from '@/lib/scrape/locationFromTitle'

const FRAME = [
  '6 Chrome Archivo Edición Visualización Historial Favoritos Perfiles Pestaña Ventana Ayuda 3 «a G 2% *+ == EN E Dom?7 dic 8:03p.m.',
  'Bandeja de entr | VARA: El Primer | (2) Departamen | (2) 1590 Depar x',
  'departamento.mercadolibre.com.ar/MLA-1-departamento-en-venta',
  'Claude Claude Screenshots del Po... Han IA ChatGPT VARA Todos los favoritos',
].join('\n')

describe('captura de la pantalla entera', () => {
  it('no usa la barra del navegador como nombre de la propiedad', () => {
    const facts = listingCaptureFacts(`${FRAME}\nInmuebles > Departamentos > Venta > Capital Federal > Recoleta\nDepartamento en venta | Publicado hace 8 días\nSemipiso de 3 ambientes con balcón\nUS$ 420.000\n105 m² totales\n2 dormitorios\n2 baños`)
    expect(facts).toMatchObject({ title: 'Semipiso de 3 ambientes con balcón', where: 'Recoleta, Capital Federal', price: 420000, bedrooms: 2, bathrooms: 2, totalM2: 105 })
  })

  it('si el lector no encuentra un título, lo deja vacío en vez de poner el menú', () => {
    expect(listingCaptureFacts(`${FRAME}\nUS$ 420.000\n105 m² totales`).title ?? '').not.toMatch(/Chrome|Archivo|favoritos/i)
  })

  it('una captura sin navegador queda igual', () => {
    const own = 'Departamento 3 ambientes\nUSD 120.000\nVer más en www.portal.com'
    expect(withoutBrowserFrame(own)).toBe(own)
  })

  it('completa el título que sigue en el renglón de abajo', () => {
    expect(listingCaptureFacts('Departamento 3 ambientes con\n\nbalcón y cochera\nUSD 120.000').title).toBe('Departamento 3 ambientes con balcón y cochera')
  })
})

describe('ubicación del aviso', () => {
  it('la lee del camino, la dirección, el título o el enlace', () => {
    expect(placeFromCapture('Inmuebles › Casas › Venta › Bs.As. G.B.A. Norte › Pilar › Estancias del Pilar')).toBe('Estancias del Pilar, Pilar')
    expect(placeFromCapture('© Bulnes al 1200, Palermo (piso 1°), Capital Federal')).toBe('Palermo, Capital Federal')
    expect(listingCaptureFacts('Departamento en venta en Villa Crespo 2 ambientes\nUSD 90.000').where).toBe('Villa Crespo')
    expect(placeFromListingUrl('https://departamento.mercadolibre.com.ar/MLA-1-departamento-en-venta-palermo-chico-3-ambientes-_JM')).toBe('Palermo Chico')
  })

  it('ante la duda no adivina', () => {
    expect(knownPlace('Depto sobre Av. Belgrano 1200')).toBeUndefined()
    expect(knownPlace('Entre Palermo y Recoleta')).toBeUndefined()
    expect(placeFromListingUrl('https://departamento.mercadolibre.com.ar/MLA-1-_JM')).toBeUndefined()
  })

  it('separa barrio y ciudad', () => {
    expect(splitWhere('Palermo, CABA')).toEqual({ neighborhood: 'Palermo', city: 'CABA' })
    expect(splitWhere('Pilar')).toEqual({ city: 'Pilar' })
    expect(splitWhere(' ')).toEqual({})
  })
})

describe('foto del aviso dentro de la captura', () => {
  const page = (paint: (x: number, y: number) => [number, number, number]) => {
    const data = new Uint8ClampedArray(480 * 300 * 4)
    for (let y = 0; y < 300; y++) for (let x = 0; x < 480; x++) data.set([...paint(x, y), 255], (y * 480 + x) * 4)
    return data
  }
  const inside = (x: number, y: number) => x >= 60 && x < 300 && y >= 60 && y < 210

  it('recorta la foto y no la página', () => {
    const box = findPhotoBox(page((x, y) => inside(x, y) ? [(x * 3) % 256, (y * 5) % 256, (x + y) % 256] : [255, 255, 255]), 480, 300)
    expect(box).toEqual({ x: 60, y: 60, width: 240, height: 150 })
  })

  it('un bloque de color liso no es una foto', () => {
    expect(findPhotoBox(page((x, y) => inside(x, y) ? [20, 30, 100] : [255, 255, 255]), 480, 300)).toBeNull()
  })
})
