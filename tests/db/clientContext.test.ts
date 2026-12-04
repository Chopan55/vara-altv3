/**
 * «Mi situación» (operation_client_context): solo la dueña de la operación lee y escribe su fila.
 * Corre contra Postgres real en memoria (PGlite).
 */
import { describe, it, expect, beforeAll, vi } from 'vitest'
import { createDb, as, asAnon, asSystem, newUser, rejects, type Db } from './harness'

vi.setConfig({ testTimeout: 30_000 })

let db: Db
beforeAll(async () => { db = await createDb(['20261204000002_client_context.sql']) }, 120_000)

async function operationOf(owner: string): Promise<string> {
  await asSystem(db)
  return (await db.query<{ id: string }>(
    `insert into operations (user_id, type, title) values ($1, 'BUY_PROPERTY', 'Depto') returning id`, [owner])).rows[0].id
}

describe('operation_client_context', () => {
  it('la dueña guarda y lee su situación', async () => {
    const u = await newUser(db); const op = await operationOf(u)
    await as(db, u)
    await db.query(`insert into operation_client_context (operation_id, user_id, motivo, dolor, gustos) values ($1,$2,'SEPARACION','los papeles','{jardin}')`, [op, u])
    const r = await db.query<{ motivo: string; gustos: string[] }>(`select motivo, gustos from operation_client_context where operation_id = $1`, [op])
    expect(r.rows).toEqual([{ motivo: 'SEPARACION', gustos: ['jardin'] }])
    await db.query(`update operation_client_context set objetivo = 'mudarme en marzo' where operation_id = $1`, [op])
  })

  it('otra persona no la ve, no la pisa ni la borra', async () => {
    const a = await newUser(db); const b = await newUser(db); const op = await operationOf(a)
    await as(db, a)
    await db.query(`insert into operation_client_context (operation_id, user_id, dolor) values ($1,$2,'privado')`, [op, a])
    await as(db, b)
    expect((await db.query(`select * from operation_client_context`)).rows).toHaveLength(0)
    await db.query(`update operation_client_context set dolor = 'hackeado' where operation_id = $1`, [op])
    await db.query(`delete from operation_client_context where operation_id = $1`, [op])
    await asSystem(db)
    expect((await db.query<{ dolor: string }>(`select dolor from operation_client_context where operation_id = $1`, [op])).rows).toEqual([{ dolor: 'privado' }])
  })

  it('no se puede colgar una situación de la operación de otra persona', async () => {
    const a = await newUser(db); const b = await newUser(db); const opDeA = await operationOf(a)
    await as(db, b)
    await rejects(db.query(`insert into operation_client_context (operation_id, user_id, dolor) values ($1,$2,'x')`, [opDeA, b]), /row-level security/)
  })

  it('sin sesión no se ve ni se escribe nada', async () => {
    const a = await newUser(db); const op = await operationOf(a)
    await asAnon(db)
    await rejects(db.query(`select * from operation_client_context`), /permission denied/)
    await rejects(db.query(`insert into operation_client_context (operation_id, user_id) values ($1,$2)`, [op, a]), /permission denied/)
  })

  it('los textos tienen tope de largo en la base', async () => {
    const u = await newUser(db); const op = await operationOf(u)
    await as(db, u)
    await rejects(db.query(`insert into operation_client_context (operation_id, user_id, dolor) values ($1,$2,$3)`, [op, u, 'a'.repeat(401)]), /check/)
  })

  it('si se borra la operación, se borra su situación', async () => {
    const u = await newUser(db); const op = await operationOf(u)
    await as(db, u)
    await db.query(`insert into operation_client_context (operation_id, user_id, dolor) values ($1,$2,'x')`, [op, u])
    await asSystem(db)
    await db.query(`delete from operations where id = $1`, [op])
    expect((await db.query(`select 1 from operation_client_context where operation_id = $1`, [op])).rows).toHaveLength(0)
  })
})
