/** «Dónde se traban» contra Postgres real (PGlite): la migración 20270102000000 sobre la tabla original. */

import { readFileSync } from 'node:fs'
import { describe, it, expect, beforeAll, vi } from 'vitest'
import { createDb, as, asSystem, asAnon, newUser, makeAdmin, rejects, type Db } from './harness'

vi.setConfig({ testTimeout: 30_000 })

const MIGRATION = '20270102000000_funnel_analyze_failed.sql'
let db: Db

beforeAll(async () => { db = await createDb(['20261108000000_funnel_events.sql', MIGRATION]) }, 120_000)

type Summary = { started: number; analyzed: number; stuck: number; stuck_failed: number; failed_portals: { portal: string; people: number }[] }

async function person(steps: [name: string, props?: object, env?: string][]) {
  await asSystem(db)
  const id = (await db.query<{ id: string }>('select gen_random_uuid() as id')).rows[0].id
  await asAnon(db)
  for (const [name, props = {}, env = 'production'] of steps) {
    await db.query(`select track_event($1, $2, $3, '/analizar', $4::jsonb)`, [id, name, env, JSON.stringify(props)])
  }
}

describe('embudo: empezaron y no terminaron', () => {
  it('separa a quien falló, a quien se fue y a quien terminó', async () => {
    const zp = { reason: 'unreadable', portal: 'Zonaprop' }
    await person([['visit'], ['analyze_start'], ['analyze_done']])
    await person([['visit'], ['analyze_start'], ['analyze_failed', zp], ['analyze_failed', zp]]) // dos intentos, una persona
    await person([['visit'], ['analyze_start']]) // se fue
    await person([['analyze_start'], ['analyze_failed', zp], ['analyze_start'], ['analyze_done']]) // falló y lo resolvió
    await person([['analyze_start'], ['analyze_failed', { reason: 'error', portal: null }]])
    await person([['analyze_start', {}, 'staging'], ['analyze_failed', zp, 'staging']]) // no es producción

    const admin = await newUser(db, 'admin')
    await makeAdmin(db, admin)
    await as(db, admin)
    const s = (await db.query<{ funnel_summary: Summary }>('select funnel_summary(30)')).rows[0].funnel_summary
    expect(s).toMatchObject({ started: 5, analyzed: 2, stuck: 3, stuck_failed: 2 })
    expect(s.failed_portals).toEqual([{ portal: 'Zonaprop', people: 2 }, { portal: 'Otro sitio', people: 1 }])
  })

  it('sigue siendo solo para ADMIN y se puede correr dos veces', async () => {
    await asSystem(db)
    await db.exec(readFileSync(`supabase/migrations/${MIGRATION}`, 'utf8'))
    await asAnon(db)
    await rejects(db.query('select funnel_summary(30)'))
    await as(db, await newUser(db, 'user'))
    await rejects(db.query('select funnel_summary(30)'), /forbidden/)
  })
})
