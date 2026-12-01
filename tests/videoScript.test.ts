import { describe, expect, it } from 'vitest'
import { CAPTION_MAX_CHARS, DEFAULT_CTA, buildVideoCaptions, endLines, finalCaption, priceLine } from '@/lib/video/script'

const tour = ['Frente', 'Living', 'Cocina', 'Dormitorio principal', 'Dormitorio 2', 'Baño', 'Pileta', 'Garage / Cochera'].map(label => ({ label }))
const full = { surface: '600', coveredSurface: '180', rooms: '5', bedrooms: '3', bathrooms: '2', price: '250000', currency: 'USD', features: ['Pileta', 'Cochera'] }

describe('guion del video: solo datos que cargó la persona', () => {
  it('arma una frase por dato, una sola vez, en la primera foto que corresponde', () => {
    const c = buildVideoCaptions(tour, full)
    expect(c[0]).toBe('180 m² cubiertos · 600 m² totales')
    expect(c[1]).toBe('5 ambientes')
    expect(c[2]).toBeUndefined() // la cocina no tiene dato propio: no se inventa nada
    expect(c[3]).toBe('3 dormitorios')
    expect(c[4]).toBeUndefined() // el dato de dormitorios ya se usó
    expect(c[5]).toBe('2 baños')
    expect(c[6]).toBe('Con pileta')
    expect(c[7]).toBe('Con cochera')
  })
  it('sin datos no escribe nada', () => {
    expect(buildVideoCaptions(tour, {}).every(x => x === undefined)).toBe(true)
  })
  it('ignora ceros, negativos y texto que no es número', () => {
    const c = buildVideoCaptions(tour, { coveredSurface: '0', surface: 'abc', rooms: '-2', bedrooms: '', bathrooms: 'dos' })
    expect(c.every(x => x === undefined)).toBe(true)
  })
  it('no dice que hay pileta o cochera si la persona no lo marcó', () => {
    const c = buildVideoCaptions(tour, { ...full, features: [] })
    expect(c[6]).toBeUndefined()
    expect(c[7]).toBeUndefined()
  })
  it('singular y plural', () => {
    const c = buildVideoCaptions([{ label: 'Dormitorio principal' }, { label: 'Baño' }], { bedrooms: '1', bathrooms: '1' })
    expect(c).toEqual(['1 dormitorio', '1 baño'])
  })
  it('una foto sin nombre de ambiente no recibe frase', () => {
    expect(buildVideoCaptions([{}, { label: undefined }], full)).toEqual([undefined, undefined])
  })
  it('las frases no pasan del máximo', () => {
    expect(buildVideoCaptions([{ label: 'Frente' }], { coveredSurface: '1'.repeat(80) })[0]!.length).toBeLessThanOrEqual(CAPTION_MAX_CHARS)
  })
})

describe('números tal cual los cargó la persona', () => {
  it('no redondea superficies ni precios con decimales', () => {
    expect(buildVideoCaptions([{ label: 'Frente' }], { coveredSurface: '85,5' })[0]).toBe('85,5 m² cubiertos')
    expect(priceLine({ price: '250000.5', currency: 'USD' }, true)).toMatch(/^USD 250[.,\s]?000,5$/)
  })
  it('las cantidades de ambientes, dormitorios y baños solo se usan si son enteros', () => {
    expect(buildVideoCaptions([{ label: 'Living' }, { label: 'Dormitorio principal' }, { label: 'Baño' }], { rooms: '2.5', bedrooms: '1,5', bathrooms: '1.2' }))
      .toEqual([undefined, undefined, undefined])
  })
})

describe('precio y cierre', () => {
  it('el precio solo sale si la persona lo tilda y hay un monto válido', () => {
    expect(priceLine(full, false)).toBeNull()
    expect(priceLine({ ...full, price: '' }, true)).toBeNull()
    expect(priceLine({ ...full, price: '0' }, true)).toBeNull()
    expect(priceLine(full, true)).toMatch(/^USD 250[.,\s]?000$/)
  })
  it('el cierre lleva el llamado a la acción y, si se pidió, el precio primero', () => {
    expect(endLines(full, { showPrice: false, cta: DEFAULT_CTA })).toEqual([DEFAULT_CTA])
    const lines = endLines(full, { showPrice: true, cta: DEFAULT_CTA })
    expect(lines).toHaveLength(2)
    expect(lines[1]).toBe(DEFAULT_CTA)
  })
  it('un cierre vacío no se dibuja', () => {
    expect(endLines(full, { showPrice: false, cta: '   ' })).toEqual([])
  })
  it('nunca incluye la dirección', () => {
    const withAddress = { ...full, address: 'Calle Falsa 123' } as typeof full
    const all = [...buildVideoCaptions(tour, withAddress), ...endLines(withAddress, { showPrice: true, cta: DEFAULT_CTA })].join(' ')
    expect(all).not.toMatch(/Falsa/)
  })
})

describe('frase final', () => {
  it('lo editado pisa lo sugerido, y vacío borra la frase', () => {
    expect(finalCaption('5 ambientes', undefined)).toBe('5 ambientes')
    expect(finalCaption('5 ambientes', 'Luminoso y amplio')).toBe('Luminoso y amplio')
    expect(finalCaption('5 ambientes', '')).toBeUndefined()
    expect(finalCaption(undefined, '  ')).toBeUndefined()
  })
})
