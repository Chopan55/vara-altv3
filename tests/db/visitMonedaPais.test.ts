/**
 * VARA Visit: moneda por país (ARS en Argentina, MXN en México). Contra Postgres real (PGlite):
 * la base acota precio y tarifa con las bandas de la moneda del partner, igual que el TypeScript.
 */

import { describe, it, beforeAll, vi } from 'vitest'
import { createDb, as, asSystem, newUser, newPartner, rejects, type Db } from './harness'
import { maxRateFor, bandsFor, type PartnerTier } from '@/types/varaVisit'

vi.setConfig({ testTimeout: 60_000 })

const FILE = '20261214000000_visit_moneda_por_pais.sql'
let db: Db
let counter = 0
const code = () => `VIS-AR-PIL-M${Date.now().toString(36)}${counter++}`

beforeAll(async () => {
  db = await createDb([FILE])
}, 120_000)

async function book(requester: string, partnerId: string | null, price: number, currency: string, minutes = 60) {
  await as(db, requester)
  await db.query(
    `insert into visit_bookings
       (visit_code, requester_user_id, service_type, requested_date, requested_time, duration_minutes,
        location_label, price, currency, assignment_mode, assigned_partner_id, status)
     values ($1, $2, 'SHOW_PROPERTY', '2026-12-01', '15:00', $3, 'Pilar', $4, $5::currency_code, 'VARA_MATCH', $6, $7)`,
    [code(), requester, minutes, price, currency, partnerId, partnerId ? 'ASSIGNED' : 'SEARCHING_PARTNER'],
  )
}

async function partnerIn(currency: string, tier: PartnerTier = 'TRAINEE', rate = 0) {
  const pu = await newUser(db, 'p')
  const p = await newPartner(db, pu)
  await asSystem(db)
  await db.query(
    `update visit_partners set currency = $2::currency_code, tier = $3::partner_tier, rate_per_visit = $4 where id = $1`,
    [p, currency, tier, rate],
  )
  return { p, pu }
}

describe('moneda por país en la base', () => {
  it('un partner nuevo arranca en pesos argentinos', async () => {
    const pu = await newUser(db, 'p')
    const p = await newPartner(db, pu)
    const r = await db.query<{ currency: string }>(`select currency::text from visit_partners where id = $1`, [p])
    if (r.rows[0].currency !== 'ARS') throw new Error(`esperaba ARS, vino ${r.rows[0].currency}`)
  })

  it('sin partner asignado acepta pesos argentinos y mexicanos dentro de su banda', async () => {
    const u = await newUser(db, 'c')
    await book(u, null, 70_000, 'ARS')
    await book(u, null, 850, 'MXN')
    await rejects(book(u, null, 850, 'ARS'), /no coincide con la banda/i)
    await rejects(book(u, null, 70_000, 'MXN'), /no coincide con la banda/i)
  })

  it('la visita se cobra en la moneda del partner', async () => {
    const { p } = await partnerIn('MXN', 'TRAINEE', 850)
    const u = await newUser(db, 'c')
    await book(u, p, 850, 'MXN')
    await rejects(book(u, p, 70_000, 'ARS'), /moneda del partner/i)
  })

  it('paridad TypeScript y base: el tope de cada nivel, duración y moneda es el mismo', async () => {
    for (const currency of ['ARS', 'MXN'] as const) {
      const { p } = await partnerIn(currency)
      for (const tier of ['TRAINEE', 'ELITE'] as PartnerTier[]) {
        for (const b of bandsFor(currency)) {
          const top = maxRateFor(b.durationMinutes, tier, currency)
          // El nivel lo recalcula la base sola después de cada reserva: se fija a mano antes de cada una.
          const setTier = async () => {
            await asSystem(db)
            await db.query(`update visit_partners set tier = $2::partner_tier, rate_per_visit = $3 where id = $1`, [p, tier, top * 10])
          }
          const u = await newUser(db, 'c')
          await setTier()
          await book(u, p, top, currency, b.durationMinutes)
          await setTier()
          await rejects(book(u, p, top - 1, currency, b.durationMinutes), /no coincide con la banda/i)
        }
      }
    }
  })

  it('el partner fija su tarifa con las bandas de su moneda, también al cambiar de país', async () => {
    const { p, pu } = await partnerIn('USD', 'TRAINEE', 30)
    await as(db, pu)
    // Pasar a ARS con una tarifa en dólares es válido (30 está bajo el tope); con una tarifa de ARS, también.
    await db.query(`update visit_partners set currency = 'ARS', rate_per_visit = 70000 where id = $1`, [p])
    await rejects(db.query(`update visit_partners set rate_per_visit = 116001 where id = $1`, [p]), /tope de tu nivel/i)
    // Pasar a MXN dejando la tarifa en pesos argentinos: supera el tope de MXN.
    await rejects(db.query(`update visit_partners set currency = 'MXN' where id = $1`, [p]), /tope de tu nivel/i)
    await db.query(`update visit_partners set currency = 'MXN', rate_per_visit = 1400 where id = $1`, [p])
  })
})
