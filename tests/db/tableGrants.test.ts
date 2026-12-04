/**
 * Permisos de tablas en un proyecto Supabase NUEVO (sin permisos automáticos).
 *
 * Reproduce lo que pasó en el proyecto de prueba: sin la migración de permisos,
 * un usuario logueado no puede ni crear una operación. Con ella puede, y las
 * tablas que las migraciones cerraron siguen cerradas.
 */

import { describe, it, expect, beforeAll, vi } from 'vitest'
import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

vi.setConfig({ testTimeout: 30_000 })

const STUB = `
create role anon nologin;
create role authenticated nologin;
create role service_role nologin;
create schema auth;
create table auth.users (
  id uuid primary key default gen_random_uuid(),
  email text,
  email_confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  raw_user_meta_data jsonb not null default '{}'::jsonb
);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
`
// OJO: sin "alter default privileges": así nacen los proyectos nuevos.

const FILES = [
  '20260919000000_initial_schema.sql',
  '20260921000000_vara_visit.sql',
  '20261005000000_visit_hardening.sql',
  '20261010000000_contact_requests.sql',
  '20261106000000_email_alerts.sql',
  '20261108000000_funnel_events.sql',
  '20261203000000_beta_fundadores.sql',
  '20261203000001_delete_account_fks.sql',
]
const GRANTS = '20261203000002_table_grants.sql'

async function build(withGrants: boolean): Promise<PGlite> {
  const db = new PGlite({ extensions: { pgcrypto } })
  await db.exec(STUB)
  for (const f of [...FILES, ...(withGrants ? [GRANTS] : [])]) {
    await db.exec(readFileSync(join(process.cwd(), 'supabase', 'migrations', f), 'utf8'))
  }
  return db
}

async function asUser(db: PGlite, uid: string) {
  await db.exec('reset role')
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid])
  await db.exec('set role authenticated')
}

async function fails(p: Promise<unknown>): Promise<boolean> {
  try { await p; return false } catch { return true }
}

const UID = 'b0000000-0000-4000-8000-000000000001'

describe('permisos de tablas en un proyecto nuevo', () => {
  let sin: PGlite
  let con: PGlite

  beforeAll(async () => {
    sin = await build(false)
    con = await build(true)
    for (const db of [sin, con]) {
      await db.exec('reset role')
      await db.query(`insert into auth.users (id, email, email_confirmed_at) values ($1, 'p@test.invalid', now())`, [UID])
    }
  }, 120_000)

  it('sin la migración, un usuario no puede crear una operación (el problema real)', async () => {
    await asUser(sin, UID)
    expect(await fails(sin.query(`insert into operations (user_id, type, title) values ($1, 'BUY_PROPERTY', 'x')`, [UID]))).toBe(true)
  })

  it('con la migración, un usuario crea y lee su operación', async () => {
    await asUser(con, UID)
    await con.query(`insert into operations (user_id, type, title) values ($1, 'BUY_PROPERTY', 'x')`, [UID])
    const r = await con.query(`select count(*)::int as n from operations`)
    expect((r.rows[0] as { n: number }).n).toBe(1)
  })

  it('con la migración, el servidor (service_role) puede leer perfiles', async () => {
    await con.exec('reset role')
    await con.exec('set role service_role')
    const r = await con.query(`select count(*)::int as n from profiles`)
    expect((r.rows[0] as { n: number }).n).toBeGreaterThanOrEqual(0)
  })

  it('con la migración, lo que estaba cerrado sigue cerrado', async () => {
    await asUser(con, UID)
    expect(await fails(con.query(`insert into beta_invites (inviter_id, expires_at) values ($1, now() + interval '1 day')`, [UID]))).toBe(true)
    expect(await fails(con.query(`select * from beta_settings`))).toBe(true)
    expect(await fails(con.query(`select * from visit_pins`))).toBe(true)
    expect(await fails(con.query(`delete from audit_events`))).toBe(true)
  })

  it('con la migración, un usuario sin sesión no puede leer operaciones ni escribir nada', async () => {
    await con.exec('reset role')
    await con.query(`select set_config('request.jwt.claim.sub', '', false)`)
    await con.exec('set role anon')
    const r = await con.query(`select count(*)::int as n from operations`)
    expect((r.rows[0] as { n: number }).n).toBe(0) // RLS: no ve nada
    expect(await fails(con.query(`insert into operations (user_id, type, title) values ($1, 'BUY_PROPERTY', 'x')`, [UID]))).toBe(true)
  })

  it('en un proyecto viejo (con permisos ya otorgados) no cambia nada, ni lo recortado a propósito', async () => {
    const viejo = await build(false)
    await viejo.exec('reset role')
    await viejo.exec('grant usage on schema public to anon, authenticated, service_role')
    await viejo.exec('grant all on all tables in schema public to anon, authenticated, service_role')
    await viejo.exec('revoke all on operations from anon')
    await viejo.exec('revoke truncate, references, trigger on operations from authenticated')
    const antes = await viejo.query(
      `select grantee, table_name, privilege_type from information_schema.role_table_grants
       where table_schema = 'public' order by 1, 2, 3`)
    await viejo.exec(readFileSync(join(process.cwd(), 'supabase', 'migrations', GRANTS), 'utf8'))
    const despues = await viejo.query(
      `select grantee, table_name, privilege_type from information_schema.role_table_grants
       where table_schema = 'public' order by 1, 2, 3`)
    expect(despues.rows).toEqual(antes.rows)
  })

  it('es idempotente: correrla dos veces no falla', async () => {
    await con.exec('reset role')
    await con.exec(readFileSync(join(process.cwd(), 'supabase', 'migrations', GRANTS), 'utf8'))
  })
})
