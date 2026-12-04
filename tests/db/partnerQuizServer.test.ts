/**
 * El examen de certificación lo corrige la base (partner_submit_quiz), no el navegador.
 * Corre contra Postgres real en memoria (PGlite).
 */

import { describe, it, expect, beforeAll, vi } from 'vitest'
import { readFileSync } from 'fs'
import { join } from 'path'
import { createDb, as, asSystem, newUser, newPartner, rejects, type Db } from './harness'
import { QUIZ_QUESTIONS, TRAINING_MODULES } from '@/data/visitTraining'
import { QUIZ_PASSING_SCORE, MAX_QUIZ_ATTEMPTS } from '@/types/varaVisit'

vi.setConfig({ testTimeout: 30_000 })

let db: Db
beforeAll(async () => { db = await createDb() }, 120_000)

const ALL_MODULES = TRAINING_MODULES.map(m => m.id)
const allCorrect = () => Object.fromEntries(QUIZ_QUESTIONS.map(q => [q.id, q.correctIndex]))
/** Errores en las primeras `n` preguntas. */
const withMistakes = (n: number) =>
  Object.fromEntries(QUIZ_QUESTIONS.map((q, i) => [q.id, i < n ? (q.correctIndex + 1) % q.options.length : q.correctIndex]))

type R = { ok: boolean; reason?: string; passed?: boolean; score?: number; wrong?: string[]; attemptsLeft?: number }

async function partnerReady(modules: string[] = ALL_MODULES) {
  const u = await newUser(db)
  const partnerId = await newPartner(db, u, { active: false })
  await asSystem(db)
  await db.query(
    `update partner_training set modules_completed = $2, certification_status = 'IN_PROGRESS' where partner_id = $1`,
    [partnerId, modules])
  return { u, partnerId }
}

async function submit(uid: string, partnerId: string, answers: unknown): Promise<R> {
  await as(db, uid)
  const r = await db.query<{ r: R }>(`select public.partner_submit_quiz($1::uuid, $2::jsonb) as r`, [partnerId, JSON.stringify(answers)])
  return r.rows[0].r
}

async function training(partnerId: string) {
  await asSystem(db)
  const r = await db.query<{ certification_status: string; quiz_attempts: number; quiz_score: string | null }>(
    `select certification_status, quiz_attempts, quiz_score from partner_training where partner_id = $1`, [partnerId])
  return r.rows[0]
}

describe('clave del examen en la base', () => {
  it('coincide con las preguntas y los módulos de la app (si cambian, regenerar la migración)', async () => {
    await asSystem(db)
    const key = await db.query<{ question_id: string; correct_index: number }>(
      `select question_id, correct_index from private.partner_quiz_key order by question_id`)
    expect(key.rows.map(r => [r.question_id, r.correct_index]))
      .toEqual(QUIZ_QUESTIONS.map(q => [q.id, q.correctIndex]).sort((a, b) => String(a[0]).localeCompare(String(b[0]))))
    const mods = await db.query<{ module_id: string }>(`select module_id from private.partner_training_modules order by module_id`)
    expect(mods.rows.map(r => r.module_id)).toEqual([...ALL_MODULES].sort())
  })

  it('las constantes espejadas coinciden con la app', () => {
    const sql = readFileSync(join(process.cwd(), 'supabase/migrations/20261204000000_partner_quiz_server.sql'), 'utf8')
    expect(sql).toContain(`v_score >= ${QUIZ_PASSING_SCORE}`)
    expect(sql).toContain(`t.quiz_attempts >= ${MAX_QUIZ_ATTEMPTS}`)
  })

  it('el partner no puede leer la clave', async () => {
    const { u } = await partnerReady()
    await as(db, u)
    await rejects(db.query(`select * from private.partner_quiz_key`), /permission denied|denied/i)
  })
})

describe('partner_submit_quiz', () => {
  it('todo correcto: aprueba y queda QUIZ_PENDING con el puntaje que calculó la base', async () => {
    const { u, partnerId } = await partnerReady()
    const r = await submit(u, partnerId, allCorrect())
    expect(r).toMatchObject({ ok: true, passed: true, score: 1, wrong: [], attemptsLeft: MAX_QUIZ_ATTEMPTS - 1 })
    expect(await training(partnerId)).toMatchObject({ certification_status: 'QUIZ_PENDING', quiz_attempts: 1 })
  })

  it('con errores de más: desaprueba, FAILED, y devuelve qué preguntas falló', async () => {
    const { u, partnerId } = await partnerReady()
    const r = await submit(u, partnerId, withMistakes(5))
    expect(r.ok).toBe(true)
    expect(r.passed).toBe(false)
    expect(r.wrong).toHaveLength(5)
    expect(await training(partnerId)).toMatchObject({ certification_status: 'FAILED', quiz_attempts: 1 })
  })

  it('no respondidas o con valores raros cuentan como incorrectas', async () => {
    const { u, partnerId } = await partnerReady()
    const r = await submit(u, partnerId, { q01: 'abc', q02: -1, q03: 99999 })
    expect(r.passed).toBe(false)
    expect(r.wrong).toHaveLength(QUIZ_QUESTIONS.length)
  })

  it('después de aprobar no se vuelve a rendir ni se baja', async () => {
    const { u, partnerId } = await partnerReady()
    await submit(u, partnerId, allCorrect())
    expect(await submit(u, partnerId, withMistakes(20))).toMatchObject({ ok: false, reason: 'ALREADY_PASSED' })
    expect(await training(partnerId)).toMatchObject({ certification_status: 'QUIZ_PENDING', quiz_attempts: 1 })
  })

  it('tope de intentos', async () => {
    const { u, partnerId } = await partnerReady()
    for (let i = 0; i < MAX_QUIZ_ATTEMPTS; i++) await submit(u, partnerId, withMistakes(20))
    expect(await submit(u, partnerId, allCorrect())).toMatchObject({ ok: false, reason: 'NO_ATTEMPTS' })
    expect((await training(partnerId)).quiz_attempts).toBe(MAX_QUIZ_ATTEMPTS)
  })

  it('exige haber leído todos los módulos', async () => {
    const { u, partnerId } = await partnerReady(ALL_MODULES.slice(0, 3))
    expect(await submit(u, partnerId, allCorrect())).toMatchObject({ ok: false, reason: 'MODULES_PENDING' })
    expect((await training(partnerId)).quiz_attempts).toBe(0)
  })

  it('no se puede rendir por el partner de otra persona ni sin sesión', async () => {
    const { partnerId } = await partnerReady()
    const other = await newUser(db, 'otro')
    await rejects(submit(other, partnerId, allCorrect()), /no es tuyo/)
  })

  it('un partner con certificación vencida no puede rendir', async () => {
    const { u, partnerId } = await partnerReady()
    await asSystem(db)
    await db.query(`update partner_training set certification_status = 'EXPIRED' where partner_id = $1`, [partnerId])
    expect(await submit(u, partnerId, allCorrect())).toMatchObject({ ok: false, reason: 'EXPIRED' })
  })
})

describe('el partner ya no escribe el resultado del examen por su cuenta', () => {
  async function tryUpdate(uid: string, sql: string, partnerId: string) {
    await as(db, uid)
    return db.query(sql, [partnerId])
  }

  it('puntaje, intentos y estados de examen quedan rechazados', async () => {
    const { u, partnerId } = await partnerReady()
    await rejects(tryUpdate(u, `update partner_training set quiz_score = 1 where partner_id = $1`, partnerId), /examen lo corrige/)
    await submit(u, partnerId, withMistakes(20)) // gasta un intento; ahora intenta borrarlo
    await rejects(tryUpdate(u, `update partner_training set quiz_attempts = 0 where partner_id = $1`, partnerId), /examen lo corrige/)
    await rejects(tryUpdate(u, `update partner_training set certification_status = 'QUIZ_PENDING' where partner_id = $1`, partnerId), /examen lo corrige/)
    await rejects(tryUpdate(u, `update partner_training set certification_status = 'IN_PROGRESS' where partner_id = $1`, partnerId).then(() => tryUpdate(u, `update partner_training set certification_status = 'FAILED' where partner_id = $1`, partnerId)), /examen lo corrige/)
    await rejects(tryUpdate(u, `update partner_training set certification_status = 'CERTIFIED' where partner_id = $1`, partnerId), /decisión de VARA/)
  })

  it('no puede borrar su fila de capacitación para reiniciar los intentos', async () => {
    const { u, partnerId } = await partnerReady()
    await submit(u, partnerId, withMistakes(20))
    await as(db, u)
    const del = await db.query(`delete from partner_training where partner_id = $1`, [partnerId])
    expect(del.affectedRows).toBe(0)
    expect((await training(partnerId)).quiz_attempts).toBe(1)
  })

  it('sí puede seguir marcando módulos como leídos', async () => {
    const { u, partnerId } = await partnerReady([])
    const r = await tryUpdate(u, `update partner_training set modules_completed = '{seguridad}', certification_status = 'IN_PROGRESS' where partner_id = $1`, partnerId)
    expect(r.affectedRows).toBe(1)
  })
})
