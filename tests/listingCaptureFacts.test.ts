import { describe, expect, it } from 'vitest'
import { listingCaptureFacts } from '@/lib/scrape/listingCaptureFacts'
import { detectListingPortal } from '@/lib/scrape/listingSource'
import { POST as shareListing } from '@/app/api/compartir-aviso/route'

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

  it('distingue la superficie del encabezado de las superficies declaradas en Zonaprop', () => {
    expect(listingCaptureFacts('Departamento · 83m² · 4 ambientes\nventa USD 247.000\n92m? tot. 83 m? cub.'))
      .toMatchObject({ price: 247000, totalM2: 92, coveredM2: 83 })
  })

  it('lee el precio cuando la captura junta la altura de la calle y el precio', () => {
    expect(listingCaptureFacts('Juncal 1900 USD 150.000\n42 m² Cubierta\n2 ambientes'))
      .toMatchObject({ price: 150000, currency: 'USD', coveredM2: 42, rooms: 2 })
  })
})

describe('origen y uso compartido de avisos', () => {
  it('identifica Solodueños y subdominios de MercadoLibre por el host real', () => {
    expect(detectListingPortal('https://www.soloduenos.com/aviso')).toBe('Solodueños')
    expect(detectListingPortal('https://departamento.mercadolibre.com.ar/MLA-4219146672')).toBe('MercadoLibre')
    expect(detectListingPortal('https://agencia.example/?ref=zonaprop.com.ar')).toBeNull()
  })

  it('recupera el enlace cuando un móvil lo entrega en el texto compartido', async () => {
    const req = new Request('https://vara.example/api/compartir-aviso', {
      method: 'POST',
      body: new URLSearchParams({ text: 'Departamento en venta\nhttps://www.argenprop.com/aviso?x=1' }),
    })
    const result = await shareListing(req)
    expect(result.status).toBe(303)
    const dest = new URL(result.headers.get('location')!)
    expect(dest.pathname).toBe('/analizar')
    expect(dest.searchParams.get('url')).toBe('https://www.argenprop.com/aviso?x=1')
  })
})
