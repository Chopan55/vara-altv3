/**
 * VARA Visit: precio validado en el servidor, «cómo entrar» solo con visita confirmada y contadores
 * del partner automáticos. Contra Postgres real (PGlite), como en producción: las llamadas de la
 * persona van con rol `authenticated`; los arreglos internos, como sistema.
 */

import { describe, it, expect, beforeAll, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createDb, as, asSystem, newUser, newPartner, rejects, type Db } from './harness'
import { maxRateFor, type PartnerTier } from '@/types/varaVisit'

vi.setConfig({ testTimeout: 30_000 })

const FILE = '20261202000001_visit_bloqueantes.sql'
let db: Db
let counter = 0
const code = () => `VIS-AR-PIL-B${Date.now().toString(36)}${counter++}`

beforeAll(async () => {
  db = await createDb()
}, 120_000)

interface Opts { price?: number; minutes?: number; currency?: string; access?: string | null; time?: string }

/** Reserva creada por la persona (pasa por las guardas, como en producción). */
async function book(requester: string, partnerId: string | null, o: Opts = {}): Promise<string> {
  await as(db, requester)
  const r = await db.query<{ id: string }>(
    `insert into visit_bookings
       (visit_code, requester_user_id, service_type, requested_date, requested_time, duration_minutes,
        location_label, price, currency, assignment_mode, assigned_partner_id, status, access_instructions)
     values ($1, $2, 'SHOW_PROPERTY', '2026-12-01', $3, $4, 'Pilar', $5, $6, 'VARA_MATCH', $7, $8, $9)
     returning id`,
    [code(), requester, o.time ?? '15:00', o.minutes ?? 60, o.price ?? 42, o.currency ?? 'USD', partnerId,
      partnerId ? 'ASSIGNED' : 'SEARCHING_PARTNER', o.access ?? null],
  )
  return r.rows[0].id
}

async function setRate(partnerId: string, rate: number) {
  await asSystem(db)
  await db.query(`update visit_partners set rate_per_visit = $2 where id = $1`, [partnerId, rate])
}

async function setStatus(bookingId: string, status: string) {
  await asSystem(db)
  await db.query(`update visit_bookings set status = $2 where id = $1`, [bookingId, status])
}

async function counters(partnerId: string) {
  await asSystem(db)
  const r = await db.query<{ total_visits: number; completed_visits: number; on_time_visits: number; tier: string }>(
    `select total_visits, completed_visits, on_time_visits, tier from visit_partners where id = $1`, [partnerId])
  return r.rows[0]
}

describe('precio validado en el servidor', () => {
  it('acepta un precio dentro de la banda', async () => {
    const u = await newUser(db, 'c')
    await book(u, null, { price: 42 })
  })

  it('rechaza precio cero, muy bajo o muy alto', async () => {
    const u = await newUser(db, 'c')
    await rejects(book(u, null, { price: 0 }), /no coincide con la banda/i)
    await rejects(book(u, null, { price: 20 }), /no coincide con la banda/i)
    await rejects(book(u, null, { price: 999 }), /no coincide con la banda/i)
  })

  it('rechaza duraciones y monedas que VARA no ofrece', async () => {
    const u = await newUser(db, 'c')
    await rejects(book(u, null, { minutes: 45 }), /duración no válida/i)
    const cur = (await db.query<{ c: string }>(`select unnest(enum_range(null::currency_code))::text as c`)).rows
      .map(x => x.c).find(c => c !== 'USD')
    if (cur) await rejects(book(u, null, { currency: cur }), /USD/)
  })

  it('con partner, no se puede pagar menos que su tarifa (dentro de la banda)', async () => {
    const pu = await newUser(db, 'p')
    const partner = await newPartner(db, pu)
    await setRate(partner, 45)
    const u = await newUser(db, 'c')
    await rejects(book(u, partner, { price: 36 }), /no coincide con la banda/i)
    await book(u, partner, { price: 45 })
    await book(u, partner, { price: 54 }) // 45 con un suplemento (×1,20)
  })

  it('una tarifa fuera de la banda se acota a la banda', async () => {
    const pu = await newUser(db, 'p')
    const partner = await newPartner(db, pu)
    await setRate(partner, 500)
    const u = await newUser(db, 'c')
    await rejects(book(u, partner, { price: 42 }), /no coincide con la banda/i) // base real: 50 (tope de 60 min)
    await book(u, partner, { price: 50 })
  })

  it('un arreglo interno (SQL Editor) no pasa por la guarda', async () => {
    const u = await newUser(db, 'c')
    await asSystem(db)
    await db.query(
      `insert into visit_bookings (visit_code, requester_user_id, service_type, requested_date, requested_time,
         duration_minutes, location_label, price, currency, assignment_mode, status)
       values ($1, $2, 'SHOW_PROPERTY', '2026-12-01', '15:00', 60, 'Pilar', 0, 'USD', 'VARA_MATCH', 'SEARCHING_PARTNER')`,
      [code(), u])
  })
})

describe('premium por nivel del partner', () => {
  /** El nivel real lo recalcula la base sola (visitas, calificaciones…); en el test se fija a mano antes de cada reserva. */
  async function setTier(partnerId: string, tier: string, rate = 500) {
    await asSystem(db)
    await db.query(`update visit_partners set tier = $2::partner_tier, rate_per_visit = $3 where id = $1`, [partnerId, tier, rate])
  }
  async function newTierPartner() {
    const pu = await newUser(db, 'p')
    return newPartner(db, pu)
  }
  async function bookAs(tier: string, partner: string, price: number, rate = 500) {
    const u = await newUser(db, 'c')
    await setTier(partner, tier, rate)
    return book(u, partner, { price })
  }
  async function rejectsAs(tier: string, partner: string, price: number, rate = 500) {
    const u = await newUser(db, 'c')
    await setTier(partner, tier, rate)
    await rejects(book(u, partner, { price }), /no coincide con la banda/i)
  }

  it('un partner ELITE puede cobrar hasta +30 % sobre el tope (60 min: tope USD 50 → 65)', async () => {
    const p = await newTierPartner()
    await bookAs('ELITE', p, 65)
    await rejectsAs('ELITE', p, 64) // pagaría menos que su tarifa de nivel
    await bookAs('ELITE', p, 99) // 65 con todos los suplementos
    await rejectsAs('ELITE', p, 100)
  })

  it('PRO +10 % y EXPERT +20 % (60 min: 55 y 60)', async () => {
    const p = await newTierPartner()
    await bookAs('PRO', p, 55)
    await rejectsAs('PRO', p, 54)
    await bookAs('EXPERT', p, 60)
    await rejectsAs('EXPERT', p, 59)
  })

  it('TRAINEE y VERIFIED siguen con el tope de la banda (60 min: 50)', async () => {
    const p = await newTierPartner()
    for (const tier of ['TRAINEE', 'VERIFIED']) {
      await bookAs(tier, p, 50)
      await rejectsAs(tier, p, 49)
    }
  })

  it('una tarifa dentro del rango del nivel se respeta tal cual', async () => {
    const p = await newTierPartner()
    await bookAs('PRO', p, 52, 52)
    await rejectsAs('PRO', p, 51, 52)
  })

  it('paridad TypeScript y base: el tope de cada nivel y duración es el mismo en los dos lados', async () => {
    const p = await newTierPartner()
    for (const tier of ['TRAINEE', 'VERIFIED', 'PRO', 'EXPERT', 'ELITE'] as PartnerTier[]) {
      for (const minutes of [30, 60, 90]) {
        const top = maxRateFor(minutes, tier, 'USD')
        const u = await newUser(db, 'c')
        await setTier(p, tier, 5000)
        await book(u, p, { price: top, minutes }) // exactamente el tope: entra
        await setTier(p, tier, 5000)
        await rejects(book(u, p, { price: top - 1, minutes }), /no coincide con la banda/i) // por debajo de su tarifa: no
      }
    }
  })

  it('sin partner asignado el techo es el de la banda base (el premium es solo para quien ya tiene un partner de ese nivel)', async () => {
    const u = await newUser(db, 'c')
    await book(u, null, { price: 76 }) // 50 × 1,518 = 75,9 → 76
    await rejects(book(u, null, { price: 77 }), /no coincide con la banda/i)
  })

  it('un partner no puede publicar una tarifa por encima del tope de su nivel', async () => {
    const p = await newTierPartner()
    const pu = (await db.query<{ user_id: string }>(`select user_id from visit_partners where id = $1`, [p])).rows[0].user_id
    await setTier(p, 'TRAINEE', 30)
    await as(db, pu)
    await rejects(db.query(`update visit_partners set rate_per_visit = 500 where id = $1`, [p]), /tope de tu nivel/i)
    await rejects(db.query(`update visit_partners set rate_per_visit = -5 where id = $1`, [p]), /tope de tu nivel/i)
    await db.query(`update visit_partners set rate_per_visit = 70 where id = $1`, [p]) // el tope de la banda más larga para quien recién empieza
    await rejects(db.query(`update visit_partners set rate_per_visit = 71 where id = $1`, [p]), /tope de tu nivel/i)
    await setTier(p, 'ELITE', 30)
    await as(db, pu)
    await db.query(`update visit_partners set rate_per_visit = 91 where id = $1`, [p]) // 70 × 1,30
    await rejects(db.query(`update visit_partners set rate_per_visit = 92 where id = $1`, [p]), /tope de tu nivel/i)
  })

  it('el nivel NO se puede inflar desde la API para cobrar más', async () => {
    const p = await newTierPartner()
    const pu = (await db.query<{ user_id: string }>(`select user_id from visit_partners where id = $1`, [p])).rows[0].user_id
    await as(db, pu)
    await db.query(`update visit_partners set tier = 'ELITE' where id = $1`, [p]).catch(() => {})
    await asSystem(db)
    const t = (await db.query<{ tier: string }>(`select tier from visit_partners where id = $1`, [p])).rows[0].tier
    expect(t).not.toBe('ELITE')
  })
})

describe('«cómo entrar» solo con la visita confirmada', () => {
  async function accessRows(uid: string, bookingId: string) {
    await as(db, uid)
    return (await db.query<{ access_instructions: string }>(
      `select access_instructions from visit_booking_access where booking_id = $1`, [bookingId])).rows
  }

  it('el campo de la reserva queda vacío y el dato vive aparte', async () => {
    const pu = await newUser(db, 'p')
    const partner = await newPartner(db, pu)
    const u = await newUser(db, 'c')
    const id = await book(u, partner, { access: 'Llave en portería, piso 3 B' })
    await asSystem(db)
    expect((await db.query<{ a: string | null }>(`select access_instructions as a from visit_bookings where id = $1`, [id])).rows[0].a).toBeNull()
    expect((await accessRows(u, id)).map(r => r.access_instructions)).toEqual(['Llave en portería, piso 3 B'])
  })

  it('el partner NO lo ve al ser asignado, y sí cuando se confirma', async () => {
    const pu = await newUser(db, 'p')
    const partner = await newPartner(db, pu)
    const u = await newUser(db, 'c')
    const id = await book(u, partner, { access: 'Código 1234 en el portero' })
    expect(await accessRows(pu, id)).toHaveLength(0)
    await setStatus(id, 'CONFIRMED')
    expect((await accessRows(pu, id)).map(r => r.access_instructions)).toEqual(['Código 1234 en el portero'])
    await setStatus(id, 'COMPLETED')
    expect(await accessRows(pu, id)).toHaveLength(0) // terminada la visita, ya no
  })

  it('otra persona nunca lo ve', async () => {
    const pu = await newUser(db, 'p')
    const partner = await newPartner(db, pu)
    const u = await newUser(db, 'c')
    const otro = await newUser(db, 'x')
    const id = await book(u, partner, { access: 'Secreto' })
    await setStatus(id, 'CONFIRMED')
    expect(await accessRows(otro, id)).toHaveLength(0)
  })

  it('nadie escribe la tabla directamente desde la API', async () => {
    const u = await newUser(db, 'c')
    const id = await book(u, null, { access: 'Algo' })
    await as(db, u)
    await rejects(
      db.query(`insert into visit_booking_access (booking_id, access_instructions) values ($1, 'otro')`, [id]),
      /permission denied/i,
    )
    await rejects(db.query(`update visit_booking_access set access_instructions = 'x'`), /permission denied/i)
  })

  it('si la persona borra las instrucciones, se borran de verdad', async () => {
    const pu = await newUser(db, 'p')
    const partner = await newPartner(db, pu)
    const u = await newUser(db, 'c')
    const id = await book(u, partner, { access: 'Código viejo 9999' })
    await as(db, u)
    await db.query(`update visit_bookings set access_instructions = null where id = $1`, [id])
    expect(await accessRows(u, id)).toHaveLength(0)
    await setStatus(id, 'CONFIRMED')
    expect(await accessRows(pu, id)).toHaveLength(0) // el partner no ve un dato que ya no existe
  })

  it('no recorta instrucciones largas (hasta 2000 caracteres)', async () => {
    const u = await newUser(db, 'c')
    const largo = 'a'.repeat(1500)
    const id = await book(u, null, { access: largo })
    expect((await accessRows(u, id))[0].access_instructions).toHaveLength(1500)
  })

  it('la API no puede llamar a la función de recuento de contadores', async () => {
    const pu = await newUser(db, 'p')
    const partner = await newPartner(db, pu)
    await as(db, pu)
    await rejects(db.query(`select private.refresh_partner_counters($1)`, [partner]), /permission denied/i)
  })

  it('editar las instrucciones desde la reserva actualiza el dato aparte', async () => {
    const u = await newUser(db, 'c')
    const id = await book(u, null, { access: 'Primera versión' })
    await as(db, u)
    await db.query(`update visit_bookings set access_instructions = 'Segunda versión' where id = $1`, [id])
    expect((await accessRows(u, id)).map(r => r.access_instructions)).toEqual(['Segunda versión'])
  })
})

describe('contadores y nivel del partner', () => {
  it('cuentan visitas confirmadas y completadas, y puntualidad con el check-in', async () => {
    const pu = await newUser(db, 'p')
    const partner = await newPartner(db, pu)
    const u = await newUser(db, 'c')
    expect(await counters(partner)).toMatchObject({ total_visits: 0, completed_visits: 0, on_time_visits: 0 })

    const a = await book(u, partner, { time: '15:00' })
    expect(await counters(partner)).toMatchObject({ total_visits: 0 }) // asignada, todavía sin confirmar
    await setStatus(a, 'CONFIRMED')
    expect(await counters(partner)).toMatchObject({ total_visits: 1, completed_visits: 0 })

    // 15:05 en Argentina = 18:05 UTC: a tiempo (hasta 10 min de tolerancia).
    await asSystem(db)
    await db.query(`insert into visit_sessions (booking_id, partner_id, check_in_at) values ($1, $2, '2026-12-01T18:05:00Z')`, [a, partner])
    await setStatus(a, 'COMPLETED')
    expect(await counters(partner)).toMatchObject({ total_visits: 1, completed_visits: 1, on_time_visits: 1 })

    // 15:40 de una visita pedida para las 15:00: tarde.
    const b = await book(u, partner, { time: '15:00' })
    await setStatus(b, 'CONFIRMED')
    await asSystem(db)
    await db.query(`insert into visit_sessions (booking_id, partner_id, check_in_at) values ($1, $2, '2026-12-01T18:40:00Z')`, [b, partner])
    await setStatus(b, 'COMPLETED')
    expect(await counters(partner)).toMatchObject({ total_visits: 2, completed_visits: 2, on_time_visits: 1 })
  })

  it('una visita cancelada antes de confirmar no cuenta', async () => {
    const pu = await newUser(db, 'p')
    const partner = await newPartner(db, pu)
    const u = await newUser(db, 'c')
    const a = await book(u, partner)
    await setStatus(a, 'CANCELLED')
    expect(await counters(partner)).toMatchObject({ total_visits: 0, completed_visits: 0 })
  })

  it('un partner no puede editar sus propios contadores desde la API', async () => {
    const pu = await newUser(db, 'p')
    const partner = await newPartner(db, pu)
    await as(db, pu)
    await db.query(`update visit_partners set completed_visits = 999, tier = 'ELITE' where id = $1`, [partner]).catch(() => {})
    expect((await counters(partner)).completed_visits).toBe(0)
    expect((await counters(partner)).tier).not.toBe('ELITE')
  })
})

describe('el SQL se puede repetir', () => {
  it('correrlo de nuevo no falla ni cambia los datos', async () => {
    const pu = await newUser(db, 'p')
    const partner = await newPartner(db, pu)
    const u = await newUser(db, 'c')
    const id = await book(u, partner, { access: 'Dato' })
    await setStatus(id, 'CONFIRMED')
    const before = await counters(partner)
    await asSystem(db)
    await db.exec(readFileSync(join(process.cwd(), 'supabase', 'migrations', FILE), 'utf8'))
    expect(await counters(partner)).toEqual(before)
    const r = await db.query(`select 1 from visit_booking_access where booking_id = $1`, [id])
    expect(r.rows).toHaveLength(1)
  })
})

describe('fotos de la visita: el cliente las ve', () => {
  const PHOTOS = '20261202000002_visit_photos_requester_read.sql'
  let pdb: Db

  beforeAll(async () => {
    pdb = await createDb()
    // Almacenamiento mínimo de Supabase (el entorno de prueba no lo trae): tabla de objetos y foldername().
    await pdb.exec(`
      create schema if not exists storage;
      create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner uuid);
      create function storage.foldername(name text) returns text[] language sql immutable as $$ select string_to_array(name, '/') $$;
      grant usage on schema storage to authenticated;
      alter table storage.objects enable row level security;
      grant select on storage.objects to authenticated;
      create policy "visit_photos_own_files" on storage.objects for select
        using (bucket_id = 'visit-photos' and (storage.foldername(name))[1] = auth.uid()::text);
    `)
    await pdb.exec(readFileSync(join(process.cwd(), 'supabase', 'migrations', PHOTOS), 'utf8'))
  }, 120_000)

  async function photoSeenBy(uid: string): Promise<number> {
    await as(pdb, uid)
    return (await pdb.query(`select 1 from storage.objects where bucket_id = 'visit-photos'`)).rows.length
  }

  it('lo ve quien pidió la visita y el partner que la sacó, y nadie más', async () => {
    const pu = await newUser(pdb, 'p')
    const partner = await newPartner(pdb, pu)
    const u = await newUser(pdb, 'c')
    const otro = await newUser(pdb, 'x')
    await as(pdb, u)
    const b = (await pdb.query<{ id: string }>(
      `insert into visit_bookings (visit_code, requester_user_id, service_type, requested_date, requested_time,
         duration_minutes, location_label, price, currency, assignment_mode, assigned_partner_id, status)
       values ($1, $2, 'SHOW_PROPERTY', '2026-12-01', '15:00', 60, 'Pilar', 42, 'USD', 'VARA_MATCH', $3, 'ASSIGNED') returning id`,
      [code(), u, partner])).rows[0].id
    await asSystem(pdb)
    await pdb.query(`insert into storage.objects (bucket_id, name) values ('visit-photos', $1)`, [`${pu}/${b}/foto.jpg`])
    expect(await photoSeenBy(u)).toBe(1)
    expect(await photoSeenBy(pu)).toBe(1)
    expect(await photoSeenBy(otro)).toBe(0)
  })

  it('un partner NO asignado no puede «colar» fotos en la reserva de otra persona', async () => {
    const asignadoU = await newUser(pdb, 'p1')
    const asignado = await newPartner(pdb, asignadoU)
    const intrusoU = await newUser(pdb, 'p2')
    const u = await newUser(pdb, 'c')
    await as(pdb, u)
    const b = (await pdb.query<{ id: string }>(
      `insert into visit_bookings (visit_code, requester_user_id, service_type, requested_date, requested_time,
         duration_minutes, location_label, price, currency, assignment_mode, assigned_partner_id, status)
       values ($1, $2, 'SHOW_PROPERTY', '2026-12-01', '15:00', 60, 'Pilar', 42, 'USD', 'VARA_MATCH', $3, 'ASSIGNED') returning id`,
      [code(), u, asignado])).rows[0].id
    await asSystem(pdb)
    // El intruso sube a SU carpeta con el id de la reserva ajena.
    await pdb.query(`insert into storage.objects (bucket_id, name) values ('visit-photos', $1)`, [`${intrusoU}/${b}/colada.jpg`])
    expect(await photoSeenBy(u)).toBe(0)
  })

  it('no ve las fotos de la visita de otra persona', async () => {
    const pu = await newUser(pdb, 'p')
    const u2 = await newUser(pdb, 'c2')
    await asSystem(pdb)
    await pdb.query(`insert into storage.objects (bucket_id, name) values ('visit-photos', $1)`,
      [`${pu}/00000000-0000-0000-0000-000000000000/ajena.jpg`])
    expect(await photoSeenBy(u2)).toBe(0)
  })
})

import { CONTACTO, PROMESAS, BIEN } from '../profileTexts'
import { textProblem } from '@/lib/varaVisit/profile'

describe('perfil del partner: el servidor protege el texto público', () => {
  async function myPartner() {
    const pu = await newUser(db, 'p')
    const partner = await newPartner(db, pu)
    return { pu, partner }
  }

  it('paridad: la base y el navegador dan el mismo veredicto para cada texto', async () => {
    await asSystem(db)
    for (const t of [...CONTACTO, ...PROMESAS, ...BIEN]) {
      const r = await db.query<{ p: string | null }>(`select private.profile_text_problem($1) as p`, [t])
      expect(r.rows[0].p, t).toBe(textProblem(t))
    }
  })

  it('el partner no puede publicar contacto en el titular, la bio, la profesión ni el «sobre mí»', async () => {
    const { pu, partner } = await myPartner()
    await as(db, pu)
    for (const col of ['headline', 'bio', 'profession', 'about_why', 'about_first', 'about_promise']) {
      await rejects(db.query(`update visit_partners set ${col} = 'escribime a ana@gmail.com' where id = $1`, [partner]), /no puede incluir teléfonos, mails, redes ni enlaces/i)
    }
    await rejects(db.query(`update visit_partners set specialties = array['PH', 'llamame al 11 5555 1234'] where id = $1`, [partner]), /no puede incluir teléfonos/i)
  })

  it('también protege el nombre, la zona, las zonas de cobertura y los idiomas', async () => {
    const { pu, partner } = await myPartner()
    await as(db, pu)
    await rejects(db.query(`update visit_partners set display_name = 'Ana WhatsApp 11 5555 1234' where id = $1`, [partner]), /no puede incluir/i)
    await rejects(db.query(`update visit_partners set home_zone_label = 'wa.me/549115555' where id = $1`, [partner]), /no puede incluir/i)
    await rejects(db.query(`update visit_partners set coverage_zones = array['Pilar', 'instagram ana'] where id = $1`, [partner]), /no puede incluir/i)
    await rejects(db.query(`update visit_partners set languages = array['Español', 'ana@gmail.com'] where id = $1`, [partner]), /no puede incluir/i)
  })

  it('tampoco promesas ni garantías', async () => {
    const { pu, partner } = await myPartner()
    await as(db, pu)
    await rejects(db.query(`update visit_partners set headline = 'Garantizo que vendés rápido' where id = $1`, [partner]), /no puede prometer/i)
  })

  it('texto normal se guarda y se lee', async () => {
    const { pu, partner } = await myPartner()
    await as(db, pu)
    await db.query(`update visit_partners set headline = 'Arquitecta en Pilar', specialties = array['PH', 'terrenos'], about_why = 'Me gusta que nadie compre con miedo' where id = $1`, [partner])
    const r = await db.query<{ headline: string; specialties: string[] }>(`select headline, specialties from visit_partners where id = $1`, [partner])
    expect(r.rows[0]).toMatchObject({ headline: 'Arquitecta en Pilar', specialties: ['PH', 'terrenos'] })
  })

  it('límites: 120 en el titular, 8 especialidades de hasta 40', async () => {
    const { pu, partner } = await myPartner()
    await as(db, pu)
    await rejects(db.query(`update visit_partners set headline = $2 where id = $1`, [partner, 'a'.repeat(121)]), /check/i)
    await rejects(db.query(`update visit_partners set specialties = $2::text[] where id = $1`, [partner, Array.from({ length: 9 }, (_, i) => `e${i}`)]), /check/i)
    await rejects(db.query(`update visit_partners set specialties = array[$2] where id = $1`, [partner, 'x'.repeat(41)]), /40 caracteres/i)
  })

  it('un arreglo interno (SQL Editor) no pasa por la guarda', async () => {
    const { partner } = await myPartner()
    await asSystem(db)
    await db.query(`update visit_partners set headline = 'Contacto interno: soporte@vara.com' where id = $1`, [partner])
  })

  it('actualizar otra columna no vuelve a validar el texto (no se traba por datos viejos)', async () => {
    const { pu, partner } = await myPartner()
    await asSystem(db)
    await db.query(`update visit_partners set headline = 'Contacto interno: soporte@vara.com' where id = $1`, [partner])
    await as(db, pu)
    await db.query(`update visit_partners set max_travel_radius_km = 12 where id = $1`, [partner])
  })
})
