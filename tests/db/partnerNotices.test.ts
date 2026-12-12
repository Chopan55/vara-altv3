/**
 * Avisos del alta del partner, contra Postgres real (PGlite): los escriben los triggers,
 * cada partner ve solo los suyos y nadie los escribe desde la API.
 */

import { describe, it, expect, beforeAll, vi } from 'vitest'
import { createDb, as, asSystem, newUser, newPartner, rejects, type Db } from './harness'

vi.setConfig({ testTimeout: 60_000 })

let db: Db

beforeAll(async () => {
  db = await createDb(['20261215000000_partner_onboarding_notices.sql'])
}, 120_000)

async function kinds(uid: string): Promise<string[]> {
  await as(db, uid)
  const r = await db.query<{ kind: string }>(`select kind from partner_onboarding_notices order by created_at, kind`)
  return r.rows.map(x => x.kind)
}

async function draftPartner() {
  const pu = await newUser(db, 'p')
  const p = await newPartner(db, pu, { active: false })
  await asSystem(db)
  await db.query(`insert into partner_verifications (partner_id, user_id) values ($1, $2) on conflict do nothing`, [p, pu])
  return { p, pu }
}

describe('avisos del alta', () => {
  it('cada cambio de estado de VARA deja un aviso para el partner', async () => {
    const { p, pu } = await draftPartner()
    await asSystem(db)
    await db.query(`update partner_verifications set identity_status = 'VERIFIED' where partner_id = $1`, [p])
    await db.query(`update partner_verifications set reference_check_status = 'REJECTED' where partner_id = $1`, [p])
    await db.query(`update partner_verifications set interview_status = 'IN_REVIEW' where partner_id = $1`, [p])
    await db.query(`update partner_verifications set supervised_visits_completed = 1 where partner_id = $1`, [p])
    await db.query(`update partner_training set certification_status = 'QUIZ_PENDING' where partner_id = $1`, [p])
    await db.query(`update partner_training set certification_status = 'CERTIFIED' where partner_id = $1`, [p])
    const k = await kinds(pu)
    expect(k).toEqual(expect.arrayContaining([
      'IDENTITY_VERIFIED', 'REFERENCES_REJECTED', 'INTERVIEW_SCHEDULED', 'SUPERVISED_VISIT', 'QUIZ_PASSED', 'CERTIFIED',
    ]))
    expect(k).toHaveLength(6)
  })

  it('un update que no cambia el estado no repite el aviso', async () => {
    const { p, pu } = await draftPartner()
    await asSystem(db)
    await db.query(`update partner_verifications set identity_status = 'VERIFIED' where partner_id = $1`, [p])
    await db.query(`update partner_verifications set identity_status = 'VERIFIED', rejection_reason = null where partner_id = $1`, [p])
    expect(await kinds(pu)).toEqual(['IDENTITY_VERIFIED'])
  })

  it('activación y suspensión avisan; la pausa propia no', async () => {
    const { p, pu } = await draftPartner()
    await asSystem(db)
    await db.query(`update visit_partners set status = 'ACTIVE' where id = $1`, [p])
    await db.query(`update visit_partners set status = 'PAUSED_BY_PARTNER' where id = $1`, [p])
    await db.query(`update visit_partners set status = 'SUSPENDED' where id = $1`, [p])
    expect(await kinds(pu)).toEqual(['ACTIVATED', 'SUSPENDED'])
  })

  it('cada partner ve solo sus avisos y no puede escribirlos', async () => {
    const a = await draftPartner()
    const b = await draftPartner()
    await asSystem(db)
    await db.query(`update partner_verifications set identity_status = 'VERIFIED' where partner_id = $1`, [a.p])
    expect(await kinds(b.pu)).toEqual([])
    await as(db, b.pu)
    await rejects(db.query(
      `insert into partner_onboarding_notices (partner_id, user_id, kind, title, body) values ($1, $2, 'X', 'x', 'x')`, [b.p, b.pu]))
    await as(db, a.pu)
    await rejects(db.query(`update partner_onboarding_notices set title = 'hack'`))
  })

  it('marcar como leídos solo toca los propios', async () => {
    const a = await draftPartner()
    const b = await draftPartner()
    await asSystem(db)
    await db.query(`update partner_verifications set identity_status = 'VERIFIED' where partner_id in ($1, $2)`, [a.p, b.p])
    await as(db, a.pu)
    await db.query(`select mark_partner_notices_read()`)
    await asSystem(db)
    const r = await db.query<{ user_id: string; read: boolean }>(
      `select user_id, read_at is not null as read from partner_onboarding_notices where partner_id in ($1, $2)`, [a.p, b.p])
    expect(r.rows.find(x => x.user_id === a.pu)?.read).toBe(true)
    expect(r.rows.find(x => x.user_id === b.pu)?.read).toBe(false)
  })
})
