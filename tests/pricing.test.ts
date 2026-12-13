/**
 * Precios.
 *
 * Lo que se verifica acá es que el cliente vea ANTES de contratar todo lo que
 * va a pagar, y que nadie pueda cobrar fuera de la banda publicada. Un precio
 * que aparece después es una traición a la promesa del producto.
 *
 * `now` se inyecta en todos los casos: un test de precios que depende del
 * reloj del sistema falla solo un martes a las 23:50 y nadie entiende por qué.
 */

import { describe, it, expect } from 'vitest'
import {
  quote, detectSurcharges, cancellationCharge, isRateWithinBand,
  formatVisitPrice, URGENCY_THRESHOLD_HOURS, DISTANCE_THRESHOLD_KM,
  type PriceContext,
} from '@/lib/varaVisit/pricing'
import { PRICE_BANDS, PRICE_SURCHARGES, bandsFor, payoutSplit, VARA_COMMISSION_RATE, DEFAULT_VISIT_CURRENCY, CANCELLATION_POLICY, bandFor, computePrice, maxRateFor, TIER_PRICE_PREMIUM } from '@/types/varaVisit'

const NOW = new Date('2026-10-10T12:00:00')

function ctx(over: Partial<PriceContext> = {}): PriceContext {
  return {
    partnerRate: 30,
    currency: 'USD',
    durationMinutes: 30,
    date: '2026-10-20',   // 10 días después: sin urgencia
    time: '11:00',        // horario normal
    now: NOW,
    ...over,
  }
}

describe('bandas', () => {
  it('cada duración tiene su banda', () => {
    expect(bandFor(30, 'USD').minPrice).toBe(25)
    expect(bandFor(60, 'USD').minPrice).toBe(35)
    expect(bandFor(90, 'USD').minPrice).toBe(50)
  })

  it('una duración desconocida cae en la primera banda, no rompe', () => {
    expect(bandFor(45, 'USD')).toEqual(bandsFor('USD')[0])
  })

  it('valida si la tarifa del partner está dentro de la banda', () => {
    expect(isRateWithinBand(30, 30, 'TRAINEE', 'USD')).toBe(true)
    expect(isRateWithinBand(20, 30, 'TRAINEE', 'USD')).toBe(false)
    expect(isRateWithinBand(40, 30, 'TRAINEE', 'USD')).toBe(false)
  })
})

describe('el precio del partner se acota a la banda', () => {
  it('un precio por encima del máximo se recorta', () => {
    // Nadie cobra fuera de lo que VARA publicó.
    expect(quote(ctx({ partnerRate: 999 })).base).toBe(bandFor(30, 'USD').maxPrice)
  })

  it('un precio por debajo del mínimo se sube', () => {
    // Tampoco hay carrera al fondo: el piso protege al partner.
    expect(quote(ctx({ partnerRate: 1 })).base).toBe(bandFor(30, 'USD').minPrice)
  })

  it('un precio dentro de la banda se respeta', () => {
    expect(quote(ctx({ partnerRate: 32 })).base).toBe(32)
  })
})

describe('paridad con la base (la guarda de precio usa el techo 1,518 y las bandas 25-35, 35-50, 50-70)', () => {
  it('todos los suplementos juntos dan 1,518 (el mismo número que el SQL)', () => {
    const juntos = PRICE_SURCHARGES.reduce((acc, s) => acc * s.multiplier, 1)
    expect(juntos).toBeCloseTo(1.518, 10)
  })
  it('las bandas coinciden con las de la base (USD legado, ARS y MXN)', () => {
    const shape = (c: 'USD' | 'ARS' | 'MXN') => bandsFor(c).map(b => [b.durationMinutes, b.minPrice, b.maxPrice])
    expect(shape('USD')).toEqual([[30, 25, 35], [60, 35, 50], [90, 50, 70]])
    expect(shape('ARS')).toEqual([[30, 40_000, 58_000], [60, 58_000, 83_000], [90, 83_000, 116_000]])
    expect(shape('MXN')).toEqual([[30, 500, 700], [60, 700, 1_000], [90, 1_000, 1_400]])
  })
})

describe('premium por nivel', () => {
  it('los niveles de entrada cobran hasta el tope de la banda; los altos, un porcentaje más', () => {
    expect(TIER_PRICE_PREMIUM).toEqual({ TRAINEE: 1, VERIFIED: 1, PRO: 1.10, EXPERT: 1.20, ELITE: 1.30 })
    expect(maxRateFor(60, 'TRAINEE', 'USD')).toBe(50)
    expect(maxRateFor(60, 'VERIFIED', 'USD')).toBe(50)
    expect(maxRateFor(60, 'PRO', 'USD')).toBe(55)
    expect(maxRateFor(60, 'EXPERT', 'USD')).toBe(60)
    expect(maxRateFor(60, 'ELITE', 'USD')).toBe(65)
    expect(maxRateFor(30, 'ELITE', 'USD')).toBe(46) // 35 × 1,30 = 45,5 → 46
  })
  it('el precio de un partner de nivel alto se acota a SU tope, no al de la banda', () => {
    expect(quote(ctx({ partnerRate: 500, durationMinutes: 60 })).base).toBe(50)
    expect(quote(ctx({ partnerRate: 500, durationMinutes: 60, partnerTier: 'ELITE' })).base).toBe(65)
    expect(quote(ctx({ partnerRate: 52, durationMinutes: 60, partnerTier: 'PRO' })).base).toBe(52)
  })
  it('nunca baja del mínimo de la banda, sea cual sea el nivel', () => {
    expect(quote(ctx({ partnerRate: 1, durationMinutes: 60, partnerTier: 'ELITE' })).base).toBe(35)
  })
  it('un precio de nivel alto solo es válido para ese nivel', () => {
    expect(isRateWithinBand(60, 60, 'TRAINEE', 'USD')).toBe(false)
    expect(isRateWithinBand(60, 60, 'EXPERT', 'USD')).toBe(true)
    expect(isRateWithinBand(61, 60, 'EXPERT', 'USD')).toBe(false)
  })
})

describe('suplementos', () => {
  it('sin suplementos, el total es la base', () => {
    const q = quote(ctx())
    expect(q.lines).toHaveLength(0)
    expect(q.total).toBe(q.base)
  })

  it('urgencia cuando falta menos de 24 horas', () => {
    const q = quote(ctx({ date: '2026-10-10', time: '20:00' }))
    expect(q.appliedSurchargeIds).toContain('urgency')
    expect(q.total).toBeGreaterThan(q.base)
  })

  it('sin urgencia justo en el límite de 24 horas', () => {
    const q = quote(ctx({ date: '2026-10-11', time: '12:00' }))
    expect(q.appliedSurchargeIds).not.toContain('urgency')
  })

  it('horario especial temprano y tarde', () => {
    expect(detectSurcharges(ctx({ time: '08:00' })).map(s => s.id)).toContain('off_hours')
    expect(detectSurcharges(ctx({ time: '20:00' })).map(s => s.id)).toContain('off_hours')
  })

  it('horario normal no suma', () => {
    expect(detectSurcharges(ctx({ time: '09:00' })).map(s => s.id)).not.toContain('off_hours')
    expect(detectSurcharges(ctx({ time: '18:59' })).map(s => s.id)).not.toContain('off_hours')
  })

  it('distancia solo por encima del umbral', () => {
    expect(detectSurcharges(ctx({ distanceKm: DISTANCE_THRESHOLD_KM })).map(s => s.id))
      .not.toContain('distance')
    expect(detectSurcharges(ctx({ distanceKm: DISTANCE_THRESHOLD_KM + 1 })).map(s => s.id))
      .toContain('distance')
  })

  it('una fecha pasada no cuenta como urgente', () => {
    const q = quote(ctx({ date: '2026-01-01', time: '11:00' }))
    expect(q.appliedSurchargeIds).not.toContain('urgency')
  })

  it('los suplementos se acumulan', () => {
    const q = quote(ctx({ date: '2026-10-10', time: '21:00', distanceKm: 30 }))
    expect(q.appliedSurchargeIds).toEqual(['urgency', 'off_hours', 'distance'])
    expect(q.lines).toHaveLength(3)
  })
})

describe('desglose', () => {
  it('cada línea es explicable y las líneas suman el total', () => {
    const q = quote(ctx({ date: '2026-10-10', time: '21:00' }))
    for (const l of q.lines) {
      expect(l.label.length).toBeGreaterThan(0)
      expect(l.description.length).toBeGreaterThan(0)
      expect(l.amount).toBeGreaterThan(0)
    }
    const sum = q.base + q.lines.reduce((a, l) => a + l.amount, 0)
    expect(sum).toBe(q.total)
  })

  it('la política de cancelación viaja con el precio, no en letra chica', () => {
    expect(quote(ctx()).cancellationPolicy).toBe(CANCELLATION_POLICY.text)
  })

  it('el total coincide con computePrice', () => {
    const q = quote(ctx({ date: '2026-10-10', time: '20:00' }))
    expect(q.total).toBe(computePrice(q.base, q.appliedSurchargeIds))
  })
})

describe('cancelación', () => {
  it('gratis con más de 24 horas', () => {
    const r = cancellationCharge(100, '2026-10-20', '11:00', NOW)
    expect(r.free).toBe(true)
    expect(r.charge).toBe(0)
  })

  it('cobra la mitad dentro de las 24 horas', () => {
    const r = cancellationCharge(100, '2026-10-10', '20:00', NOW)
    expect(r.free).toBe(false)
    expect(r.charge).toBe(50)
  })

  it('el umbral coincide con la política publicada', () => {
    expect(CANCELLATION_POLICY.freeUntilHoursBefore).toBe(URGENCY_THRESHOLD_HOURS)
  })

  it('ante una fecha inválida no cobra', () => {
    // Si no podemos probar que fue tarde, no se cobra.
    expect(cancellationCharge(100, 'x', 'y', NOW).charge).toBe(0)
  })
})

describe('formato', () => {
  it('muestra moneda y monto', () => {
    expect(formatVisitPrice(1500, 'USD')).toContain('USD')
    expect(formatVisitPrice(1500, 'USD')).toContain('1.500')
  })
})

describe('moneda por país (ARS en Argentina, MXN en México)', () => {
  it('el mercado por defecto es Argentina en pesos', () => {
    expect(DEFAULT_VISIT_CURRENCY).toBe('ARS')
    expect(PRICE_BANDS.every(b => b.currency === 'ARS')).toBe(true)
    expect(bandFor(60).minPrice).toBe(58_000)
  })
  it('cada banda de cada moneda tiene un precio por defecto dentro del rango', () => {
    for (const c of ['ARS', 'MXN', 'USD'] as const) {
      for (const b of bandsFor(c)) {
        expect(b.defaultPrice).toBeGreaterThanOrEqual(b.minPrice)
        expect(b.defaultPrice).toBeLessThanOrEqual(b.maxPrice)
      }
    }
  })
  it('la cotización usa las bandas de la moneda del partner', () => {
    expect(quote(ctx({ currency: 'MXN', partnerRate: 99_999, durationMinutes: 60 })).base).toBe(1_000)
    expect(quote(ctx({ currency: 'ARS', partnerRate: 1, durationMinutes: 30 })).base).toBe(40_000)
  })
  it('el tope por nivel también es por moneda', () => {
    expect(maxRateFor(60, 'ELITE', 'MXN')).toBe(1_300)
    expect(isRateWithinBand(600, 30, 'TRAINEE', 'MXN')).toBe(true)
    expect(isRateWithinBand(600, 30, 'TRAINEE', 'ARS')).toBe(false)
  })
})

describe('comisión de VARA', () => {
  it('VARA retiene el 5% y el partner recibe el resto', () => {
    expect(VARA_COMMISSION_RATE).toBe(0.05)
    expect(payoutSplit(70_000)).toEqual({ total: 70_000, vara: 3_500, partner: 66_500 })
  })
  it('lo de VARA más lo del partner siempre suma lo que pagó el cliente', () => {
    for (const total of [1, 599, 851, 58_001, 116_000]) {
      const s = payoutSplit(total)
      expect(s.vara + s.partner).toBe(total)
    }
  })
})
