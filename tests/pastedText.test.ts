import { describe, expect, it } from 'vitest'
import { parsePastedText } from '@/lib/scrape/pastedText'
import { EMPTY_QUICK, quickToResult } from '@/lib/manualProperty'

const ARGENPROP = `Venta departamento 2 ambientes en caballito, capital federal
Avenida Díaz Vélez 5000, Caballito, CABA
USD 180.000
+ $278.000 expensas
52 m² Cubierta
56 m² Total
1 dormitorio
12 años
2 baños
2 ambientes
LEPORE VILLA CRESPO`

const ZONAPROP = `Departamento · 53m² · 2 ambientes
Venta USD 129.000
Zuviria al 700, Caballito Sur, Caballito
53 m² tot. 53 m² cub. 2 amb. 1 baño 1 dorm. A estrenar`

describe('lectura del texto pegado sin IA', () => {
  it('lee un aviso de Argenprop', () => {
    expect(parsePastedText(ARGENPROP)).toMatchObject({
      price: 180000, currency: 'USD', expenses: 278000, coveredM2: 52, totalM2: 56, rooms: 2,
      bedrooms: 1, bathrooms: 2, neighborhood: 'Caballito', city: 'CABA',
      address: 'Avenida Díaz Vélez 5000', propertyType: 'Departamento', features: ['Antigüedad: 12 años'],
    })
  })

  it('lee un aviso de Zonaprop', () => {
    expect(parsePastedText(ZONAPROP)).toMatchObject({
      price: 129000, currency: 'USD', coveredM2: 53, totalM2: 53, rooms: 2,
      neighborhood: 'Caballito', address: 'Zuviria al 700',
    })
  })

  it('no toma las expensas como precio', () => {
    const d = parsePastedText('Departamento en Palermo, 3 ambientes, $ 1.200.000 expensas, consultar precio')
    expect(d.price).toBeUndefined()
    expect(d.expenses).toBe(1200000)
    expect(parsePastedText('Casa en Pilar $ 250.000.000 + expensas $ 300.000, 180 m2').price).toBe(250000000)
  })

  it('lee un precio en pesos', () => {
    expect(parsePastedText('Casa en Pilar $ 250.000.000 180 m2')).toMatchObject({ price: 250000000, currency: 'ARS', totalM2: 180 })
  })

  it('no descarta el precio porque el renglón siguiente sean las expensas', () => {
    expect(parsePastedText('Casa en Pilar\n$ 250.000.000\nExpensas $ 300.000\n180 m2').price).toBe(250000000)
  })

  it('lee superficies con miles y con decimales', () => {
    expect(parsePastedText('Lote en Pilar USD 90.000, 1.200 m2').totalM2).toBe(1200)
    expect(parsePastedText('Depto en Almagro USD 90.000, 56.5 m² cubiertos').coveredM2).toBe(56.5)
    expect(parsePastedText('Depto en Almagro USD 90.000, 56,5 m² cubiertos').coveredM2).toBe(56.5)
  })

  it('no confunde una calle con el barrio', () => {
    expect(parsePastedText('Depto en Avenida Belgrano, Almagro. USD 90.000').neighborhood).toBe('Almagro')
  })

  it('no inventa datos de un texto que no es un aviso', () => {
    expect(parsePastedText('Hola, quería consultar por el barrio de Caballito y sus plazas.')).toEqual({})
  })
})

describe('carga a mano desde /analizar', () => {
  it('arma el resultado con los m² cubiertos y el link pegado', () => {
    const r = quickToResult({ ...EMPTY_QUICK, neighborhood: 'Caballito', rooms: '2', m2: '52', price: '180.000' }, 'https://x.com/1')
    expect(r).toMatchObject({ status: 'success', url: 'https://x.com/1', missingFields: [] })
    expect(r.data).toMatchObject({ propertyType: 'Departamento', coveredM2: 52, price: 180000, rooms: 2 })
    expect(r.data.totalM2).toBeUndefined()
  })
})

describe('regresiones de lectura y carga manual', () => {
  it('no toma alquiler ni expensas en USD como venta', () => {
    expect(parsePastedText('Departamento en Palermo, 3 ambientes\nAlquiler USD 2.000 por mes').price).toBeUndefined()
    expect(parsePastedText('Departamento en Palermo, 3 ambientes\nExpensas USD 2.000').price).toBeUndefined()
    expect(parsePastedText('Venta USD 180.000\nExpensas $ 300.000\n52 m² cubiertos').price).toBe(180000)
  })
  it('no toma datos de la sección de avisos similares', () => {
    const d = parsePastedText('Departamento en Caballito, 2 ambientes\nConsultar precio\nPropiedades similares\nCasa USD 350.000, 180 m², 4 baños')
    expect(d.price).toBeUndefined()
    expect(d.bathrooms).toBeUndefined()
    expect(d.description).not.toContain('350.000')
  })
  it('no toma un barrio incluido en el nombre de una calle', () => {
    expect(parsePastedText('Departamento en Avenida Juan B. Justo y Palermo esquina, USD 90.000').neighborhood).toBeUndefined()
    expect(parsePastedText('Departamento en Avenida General Paz, Almagro, USD 90.000').neighborhood).toBe('Almagro')
    expect(parsePastedText('Departamento en Calle Villa Crespo 123, Almagro, USD 90.000').neighborhood).toBe('Almagro')
  })
  it('conserva decimales y rechaza texto inválido al cargar a mano', () => {
    const d = quickToResult({ ...EMPTY_QUICK, neighborhood: 'Pilar', m2: '52,5', price: '180.000,50', rooms: '2x' }, '').data
    expect(d).toMatchObject({ coveredM2: 52.5, price: 180000.5 })
    expect(d.rooms).toBeUndefined()
  })
  it('lee pesos aunque las expensas estén en el renglón siguiente', () => {
    expect(parsePastedText('Casa en Pilar\n$ 250.000.000\nExpensas $ 300.000\n180 m2').price).toBe(250000000)
  })
})

it('no transforma un monto mensual ni una cuota en precio pedido', () => {
  expect(parsePastedText('Departamento en alquiler en Palermo, 3 ambientes\nUSD 2.000').price).toBeUndefined()
  expect(parsePastedText('Casa en Pilar, 180 m²\nExpensas de USD 2.000').price).toBeUndefined()
})
