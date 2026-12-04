/**
 * Avance del recorrido guiado en la cuenta, contra Postgres real (PGlite).
 *
 * Lo que tiene que valer siempre: cada persona ve y cambia solo su fila; anónimos no acceden;
 * el servidor nunca pisa un avance nuevo con uno viejo; el SQL se puede correr dos veces sin romper
 * nada y no toca otras tablas.
 */

import { describe, it, expect, beforeAll, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createDb, as, asSystem, asAnon, newUser, rejects, type Db } from './harness'

vi.setConfig({ testTimeout: 30_000 })

const FILE = '20261202000000_user_guided_journey.sql'
let db: Db

beforeAll(async () => {
  db = await createDb([FILE])
}, 120_000)

const journey = (updatedAt: number, extra: Record<string, unknown> = {}) =>
  JSON.stringify({ version: 1, goal: 'BUY', visit: 'no', index: 1, completed: ['buy-search'], dismissed: false, updatedAt, ...extra })

async function save(uid: string, updatedAt: number) {
  await as(db, uid)
  // Igual que la app: upsert sin user_id (lo completa auth.uid()).
  await db.query(
    `insert into user_guided_journey (state) values ($1::jsonb)
       on conflict (user_id) do update set state = excluded.state`,
    [journey(updatedAt)],
  )
}

async function read(uid: string) {
  await as(db, uid)
  return (await db.query<{ state: { updatedAt: number } }>(`select state from user_guided_journey`)).rows
}

describe('user_guided_journey', () => {
  it('cada persona guarda y lee solo lo suyo', async () => {
    const a = await newUser(db, 'a')
    const b = await newUser(db, 'b')
    await save(a, 100)
    await save(b, 200)
    expect((await read(a)).map(r => r.state.updatedAt)).toEqual([100])
    expect((await read(b)).map(r => r.state.updatedAt)).toEqual([200])
  })

  it('nadie cambia ni borra la fila de otra persona', async () => {
    const a = await newUser(db, 'a')
    const b = await newUser(db, 'b')
    await save(a, 100)
    await as(db, b)
    await db.query(`update user_guided_journey set state = $1::jsonb where user_id = $2`, [journey(999), a])
    await db.query(`delete from user_guided_journey where user_id = $1`, [a])
    expect((await read(a)).map(r => r.state.updatedAt)).toEqual([100])
  })

  it('no se puede crear una fila a nombre de otra persona', async () => {
    const a = await newUser(db, 'a')
    const b = await newUser(db, 'b')
    await as(db, b)
    await rejects(
      db.query(`insert into user_guided_journey (user_id, state) values ($1, $2::jsonb)`, [a, journey(1)]),
      /row-level security/i,
    )
  })

  it('anónimos no acceden', async () => {
    const a = await newUser(db, 'a')
    await save(a, 100)
    await asAnon(db)
    await rejects(db.query(`select * from user_guided_journey`), /permission denied/i)
  })

  it('el servidor descarta una escritura más vieja y acepta una más nueva', async () => {
    const a = await newUser(db, 'a')
    await save(a, 500)
    await save(a, 100) // otra pestaña con el avance desactualizado
    expect((await read(a))[0].state.updatedAt).toBe(500)
    await save(a, 900)
    expect((await read(a))[0].state.updatedAt).toBe(900)
  })

  it('la fecha de guardado la pone el servidor, no el cliente', async () => {
    const a = await newUser(db, 'a')
    await as(db, a)
    await db.query(
      `insert into user_guided_journey (state, updated_at) values ($1::jsonb, '2001-01-01') on conflict (user_id) do nothing`,
      [journey(1)],
    )
    await db.query(`update user_guided_journey set state = $1::jsonb, updated_at = '2001-01-01'`, [journey(2)])
    const r = await db.query<{ year: number }>(`select extract(year from updated_at)::int as year from user_guided_journey`)
    expect(r.rows[0].year).toBeGreaterThan(2020)
  })

  it('rechaza lo que no es un objeto o es demasiado grande', async () => {
    const a = await newUser(db, 'a')
    await as(db, a)
    await rejects(db.query(`insert into user_guided_journey (state) values ('[1,2]'::jsonb)`), /check/i)
    await rejects(
      db.query(`insert into user_guided_journey (state) values ($1::jsonb)`, [journey(1, { pad: 'x'.repeat(5000) })]),
      /check/i,
    )
  })

  it('un estado dañado no rompe la guarda ni deja pasar escrituras', async () => {
    const a = await newUser(db, 'a')
    await as(db, a)
    await db.query(`insert into user_guided_journey (state) values ('{"updatedAt":"basura"}'::jsonb)`)
    await db.query(`update user_guided_journey set state = $1::jsonb`, [journey(10)])
    expect((await read(a))[0].state.updatedAt).toBe(10)
  })

  it('la gente logueada solo tiene los cuatro permisos que la app necesita (sin TRUNCATE, que se saltea la protección)', async () => {
    const a = await newUser(db, 'a')
    await as(db, a)
    await rejects(db.query(`truncate user_guided_journey`), /permission denied/i)
    await asSystem(db)
    const r = await db.query<{ privilege_type: string }>(
      `select privilege_type from information_schema.role_table_grants
        where table_name = 'user_guided_journey' and grantee = 'authenticated' order by 1`)
    expect(r.rows.map(x => x.privilege_type)).toEqual(['DELETE', 'INSERT', 'SELECT', 'UPDATE'])
  })

  it('correr el SQL dos veces no falla ni borra datos', async () => {
    const a = await newUser(db, 'a')
    await save(a, 321)
    await asSystem(db)
    await db.exec(readFileSync(join(process.cwd(), 'supabase', 'migrations', FILE), 'utf8'))
    expect((await read(a)).map(r => r.state.updatedAt)).toEqual([321])
  })

  it('al borrarse la cuenta se borra su avance', async () => {
    const a = await newUser(db, 'a')
    await save(a, 1)
    await asSystem(db)
    await db.query(`delete from auth.users where id = $1`, [a])
    const r = await db.query(`select 1 from user_guided_journey where user_id = $1`, [a])
    expect(r.rows).toHaveLength(0)
  })
})
