/** Los conteos del panel no deben mostrar ceros falsos: con Supabase caído, las versiones estrictas fallan y las de siempre siguen devolviendo vacío. */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchAllOffers, fetchAllOffersOrThrow } from '@/lib/supabase/offers'
import { fetchUserProperties, fetchUserPropertiesOrThrow } from '@/lib/supabase/properties'
import { listMyBookings, listMyBookingsOrThrow } from '@/lib/supabase/visits'

const fake = vi.hoisted(() => ({
  available: true,
  result: { data: null as unknown, error: null as unknown },
}))
vi.mock('@/lib/supabase/client', () => ({
  tryCreateClient: () => (fake.available ? {
    from: () => ({ select: () => ({ order: async () => fake.result }) }),
  } : null),
}))

describe('conteos del panel: error de Supabase', () => {
  beforeEach(() => { fake.available = true; fake.result = { data: null, error: { message: 'boom' } } })

  it('con error, las versiones estrictas lanzan (no devuelven una lista vacía)', async () => {
    await expect(fetchAllOffersOrThrow()).rejects.toBeTruthy()
    await expect(fetchUserPropertiesOrThrow()).rejects.toBeTruthy()
    await expect(listMyBookingsOrThrow()).rejects.toBeTruthy()
  })

  it('con error, las de siempre siguen devolviendo vacío (sin cambiar el resto de la app)', async () => {
    expect(await fetchAllOffers()).toEqual([])
    expect(await fetchUserProperties()).toEqual([])
    expect(await listMyBookings()).toEqual([])
  })

  it('sin cliente de Supabase, las estrictas lanzan y las de siempre devuelven vacío', async () => {
    fake.available = false
    await expect(fetchAllOffersOrThrow()).rejects.toBeTruthy()
    await expect(fetchUserPropertiesOrThrow()).rejects.toBeTruthy()
    await expect(listMyBookingsOrThrow()).rejects.toBeTruthy()
    expect(await fetchAllOffers()).toEqual([])
    expect(await fetchUserProperties()).toEqual([])
    expect(await listMyBookings()).toEqual([])
  })

  it('sin error y con datos vacíos, las estrictas devuelven vacío de verdad', async () => {
    fake.result = { data: [], error: null }
    expect(await fetchAllOffersOrThrow()).toEqual([])
    expect(await fetchUserPropertiesOrThrow()).toEqual([])
    expect(await listMyBookingsOrThrow()).toEqual([])
  })
})
