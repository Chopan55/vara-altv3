import { describe, expect, it } from 'vitest'
import { changedRatio, isNewView } from '@/lib/scrape/tabCapture'
import { captureDevice } from '@/components/buy-v3/ImageCapture'
import { CAPTURE_BREAK, listingCaptureFacts } from '@/lib/scrape/listingCaptureFacts'

const view = (value: number) => new Uint8Array(100).fill(value)

describe('captura automática de la pestaña del aviso', () => {
  it('guarda una vista solo cuando la página está quieta y es distinta de las anteriores', () => {
    expect(isNewView(view(10), null, [])).toBe(false)
    expect(isNewView(view(10), view(200), [])).toBe(false)
    expect(isNewView(view(10), view(10), [])).toBe(true)
    expect(isNewView(view(12), view(12), [view(10)])).toBe(false)
    expect(isNewView(view(200), view(200), [view(10)])).toBe(true)
    // Volver a subir no repite una vista ya guardada.
    expect(isNewView(view(10), view(10), [view(10), view(200)])).toBe(false)
    expect(changedRatio(view(0), view(255))).toBe(1)
  })

  it('no descarta una vista casi en blanco que muestra otro dato', () => {
    const line = (at: number) => { const page = new Uint8Array(1000).fill(255); page.fill(0, at, at + 20); return page }
    expect(isNewView(line(100), line(100), [line(500)])).toBe(true)
    expect(isNewView(line(100), line(100), [line(100)])).toBe(false)
  })
})

describe('datos repartidos en varias capturas', () => {
  const header = 'Departamento en venta en Palermo\nUSD 120.000\n65 m² totales'
  const sheet = 'Características\nSuperficie cubierta: 60 m²\nAmbientes: 3\nDormitorios: 2\nBaños: 1'

  it('junta lo que muestra cada una', () => {
    expect(listingCaptureFacts([header, sheet].join(CAPTURE_BREAK))).toMatchObject({
      price: 120000, currency: 'USD', totalM2: 65, coveredM2: 60, rooms: 3, bedrooms: 2, bathrooms: 1,
    })
  })

  it('lee las filas de la ficha técnica como las devuelve el OCR', () => {
    expect(listingCaptureFacts('US$ 120.000\nSuperficie total 65 m?\nSuperficie cubierta — 58 m?\nAmbientes 3\nDormitorios 2\nBaños 1\nExpensas $ 180.000')).toMatchObject({
      price: 120000, totalM2: 65, coveredM2: 58, rooms: 3, bedrooms: 2, bathrooms: 1,
    })
  })

  it('no toma datos de los avisos similares', () => {
    const others = 'Publicaciones similares\nUSD 99.000\n40 m² cubiertos\n1 dormitorio'
    const facts = listingCaptureFacts(['Departamento en venta\nARS 95.000.000\n65 m² totales', others, 'USD 88.000\n2 baños'].join(CAPTURE_BREAK))
    expect(facts).toMatchObject({ price: 95000000, currency: 'ARS', totalM2: 65 })
    expect(facts).not.toHaveProperty('coveredM2')
    expect(facts).not.toHaveProperty('bathrooms')
  })

  it('no corta la lectura si «similares» aparece antes que la ficha', () => {
    expect(listingCaptureFacts(`Avisos similares\n${header}`)).toMatchObject({ price: 120000, totalM2: 65 })
  })
})

describe('ubicación y título en las capturas', () => {
  it('toma el barrio de la línea de dirección y salta el título genérico', () => {
    expect(listingCaptureFacts('Departamento en venta\n3 ambientes con balcón al frente\nUS$ 120.000\nHonduras 4000, Palermo, Capital Federal, Capital Federal'))
      .toMatchObject({ title: '3 ambientes con balcón al frente', where: 'Palermo, Capital Federal' })
  })

  it('no inventa el barrio', () => {
    expect(listingCaptureFacts('US$ 120.000\nJuncal 1900, Capital Federal')).not.toHaveProperty('where')
    expect(listingCaptureFacts('Luminoso, amplio, con balcón')).not.toHaveProperty('where')
  })
})

describe('guía según el dispositivo', () => {
  it('en un teléfono explica con qué botones y en la computadora captura la pestaña', () => {
    expect(captureDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', false)).toBe('iphone')
    expect(captureDevice('Mozilla/5.0 (Linux; Android 15; Pixel 9)', true)).toBe('android')
    expect(captureDevice('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', true)).toBe('tab')
    expect(captureDevice('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', false)).toBe('other')
  })
})
