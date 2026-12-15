import { describe, expect, it } from 'vitest'
import { listingCaptureFacts } from '@/lib/scrape/listingCaptureFacts'

describe('datos de captura de un aviso', () => {
  it('reconoce unidades degradadas por OCR cuando el aviso especifica qué superficie son', () => {
    const text = 'Departamento en venta en Recoleta\nUSD 325.000\n120 m? totales\n95 m* cubiertos\n4 ambientes | 3 dormitorios | 2 baños'
    expect(listingCaptureFacts(text)).toMatchObject({
      price: 325000, currency: 'USD', totalM2: 120, coveredM2: 95, rooms: 4, bedrooms: 3, bathrooms: 2,
    })
    expect(listingCaptureFacts('120 m? hasta la avenida')).not.toHaveProperty('totalM2')
  })

  it('deja la moneda por confirmar con $ y respeta un código explícito', () => {
    expect(listingCaptureFacts('Precio: $ 5.000.000')).not.toHaveProperty('currency')
    expect(listingCaptureFacts('Precio: MXN 5.000.000')).toMatchObject({ price: 5000000, currency: 'MXN' })
  })
})
