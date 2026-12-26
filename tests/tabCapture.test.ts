import { describe, expect, it } from 'vitest'
import { changedRatio, isNewView } from '@/lib/scrape/tabCapture'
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
