import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { PGlite } from '@electric-sql/pglite'

/**
 * Prueba la migración 20261208000000_assistant_usage contra PGlite.
 * Límite honesto: las tablas son una copia mínima con las columnas que la función usa; no corre toda la historia de migraciones.
 */
const ADMIN = '00000000-0000-0000-0000-0000000000a1'
const ANA = '00000000-0000-0000-0000-0000000000b1'
const BETO = '00000000-0000-0000-0000-0000000000b2'
const CARO = '00000000-0000-0000-0000-0000000000b3'
const DANI = '00000000-0000-0000-0000-0000000000b4'

const SETUP = `
create role anon; create role authenticated;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid', true), '')::uuid $$;
create type user_role as enum ('CLIENT','PARTNER','ADMIN');
create table profiles (id uuid primary key references auth.users(id), province text, role user_role not null default 'CLIENT', deleted_at timestamptz, suspended_at timestamptz);
create function public.beta_is_admin() returns boolean language sql stable security definer as $$ select exists (select 1 from profiles where id = auth.uid() and role = 'ADMIN') $$;
create table beta_members (user_id uuid primary key, status text not null default 'ACTIVE', invited_by uuid, created_at timestamptz not null default now());
create table operations (id uuid primary key default gen_random_uuid(), user_id uuid not null, type text not null, province text, city text, created_at timestamptz not null default now());
create table properties (id uuid primary key default gen_random_uuid(), user_id uuid not null, province text, city text, created_at timestamptz not null default now());
create table offers (id uuid primary key default gen_random_uuid(), user_id uuid not null, created_at timestamptz not null default now());
create table operation_documents (id uuid primary key default gen_random_uuid(), user_id uuid not null, storage_path text, created_at timestamptz not null default now());
create table visit_bookings (id uuid primary key default gen_random_uuid(), requester_user_id uuid not null, created_at timestamptz not null default now());
`
const SEED = `
insert into auth.users values ('${ADMIN}'),('${ANA}'),('${BETO}'),('${CARO}'),('${DANI}');
insert into profiles (id, province, role, suspended_at) values
 ('${ADMIN}', null, 'ADMIN', null), ('${ANA}', 'Buenos Aires', 'CLIENT', null), ('${BETO}', 'buenos aires', 'CLIENT', null),
 ('${CARO}', null, 'CLIENT', null), ('${DANI}', 'Córdoba', 'CLIENT', now());
insert into beta_members (user_id, invited_by) values ('${ANA}', null), ('${BETO}', '${ANA}');
insert into operations (user_id, type, province, city) values ('${ANA}', 'SELL_PROPERTY', 'Buenos Aires', 'Pilar'), ('${CARO}', 'BUY_PROPERTY', 'Santa Fe', 'Rosario');
insert into operations (user_id, type, province, city, created_at) values ('${BETO}', 'BUY_PROPERTY', 'Buenos Aires', 'Tigre', now() - interval '60 days');
insert into properties (user_id, province, city) values ('${ANA}', 'Buenos Aires', 'Pilar');
insert into operation_documents (user_id, storage_path) values ('${ANA}', 'x/y.pdf'), ('${ANA}', null);
insert into offers (user_id) values ('${ANA}'), ('${ANA}');
insert into visit_bookings (requester_user_id) values ('${CARO}');
`
let db: PGlite
const as = async (uid: string | null) => { await db.exec(`select set_config('app.uid', '${uid ?? ''}', false)`) }
type Usage = { features: { key: string; users: number; rows: number }[]; gaps: { assistant_tracked: boolean } }
const usage = async () => (await db.query<{ r: Usage }>('select public.beta_admin_usage(30, $1) as r', ['all'])).rows[0].r

beforeAll(async () => {
  db = new PGlite()
  await db.exec(SETUP)
  await db.exec(SEED)
  await db.exec(readFileSync(join(__dirname, '../supabase/migrations/20261208000000_assistant_usage.sql'), 'utf8'))
})
afterAll(async () => { await db.close() })

describe('uso del asistente', () => {
  it('sin sesión o con canal raro no registra nada', async () => {
    await as(null)
    await db.query(`select log_assistant_use('chat')`)
    await as(ANA)
    await db.query(`select log_assistant_use('otro')`)
    expect((await db.query('select count(*)::int as n from assistant_usage')).rows[0]).toEqual({ n: 0 })
  })
  it('registra solo quién, canal y cuándo (la tabla no tiene contenido)', async () => {
    const cols = (await db.query<{ column_name: string }>(`select column_name from information_schema.columns where table_name = 'assistant_usage' order by 1`)).rows.map(r => r.column_name)
    expect(cols).toEqual(['channel', 'created_at', 'id', 'user_id'])
  })
  it('aparece en las estadísticas del admin, por canal', async () => {
    await as(ANA); await db.query(`select log_assistant_use('chat')`); await db.query(`select log_assistant_use('chat')`); await db.query(`select log_assistant_use('voice')`)
    await as(CARO); await db.query(`select log_assistant_use('chat')`)
    await as(ADMIN)
    const u = await usage()
    expect(u.gaps.assistant_tracked).toBe(true)
    expect(u.features.find(f => f.key === 'assistant_chat')).toMatchObject({ users: 2, rows: 3 })
    expect(u.features.find(f => f.key === 'assistant_voice')).toMatchObject({ users: 1, rows: 1 })
  })
  it('pone un tope por hora a quien llama la función directo', async () => {
    await as(BETO)
    for (let i = 0; i < 305; i++) await db.query(`select log_assistant_use('chat')`)
    expect((await db.query<{ n: number }>(`select count(*)::int as n from assistant_usage where user_id = '${BETO}'`)).rows[0].n).toBe(300)
  })
  it('un admin suspendido sigue sin poder leer', async () => {
    await db.exec(`update profiles set suspended_at = now() where id = '${ADMIN}'`)
    await as(ADMIN)
    await expect(usage()).rejects.toThrow(/forbidden/)
  })
})
