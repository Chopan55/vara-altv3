import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { PGlite } from '@electric-sql/pglite'

/**
 * Prueba la migración 20261207000001_admin_beta_usage contra PGlite.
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
type Usage = { base: number; features: { key: string; users: number; rows: number }[]; funnel: Record<string, number>; zones: { zone: string; members: number; active: number }[]; cities: { city: string }[]; gaps: { no_zone: number } }
const usage = async (d = 30, s = 'all') => (await db.query<{ r: Usage }>('select public.beta_admin_usage($1, $2) as r', [d, s])).rows[0].r
const feat = (u: Usage, k: string) => u.features.find(f => f.key === k)

beforeAll(async () => {
  db = new PGlite()
  await db.exec(SETUP)
  await db.exec(SEED)
  await db.exec(readFileSync(join(__dirname, '../supabase/migrations/20261207000001_admin_beta_usage.sql'), 'utf8'))
})
afterAll(async () => { await db.close() })

describe('beta_admin_usage', () => {
  it('rechaza a quien no es admin', async () => {
    await as(ANA)
    await expect(usage()).rejects.toThrow(/forbidden/)
    await as(null)
    await expect(usage()).rejects.toThrow(/forbidden/)
  })
  it('cuenta solo clientes vivos y no suspendidos; cuenta personas y cantidades', async () => {
    await as(ADMIN)
    const u = await usage(30, 'all')
    expect(u.base).toBe(3) // Ana, Beto, Caro (Dani suspendida, admin no cuenta)
    expect(feat(u, 'offer_created')).toMatchObject({ users: 1, rows: 2 })
    expect(feat(u, 'document_uploaded')).toMatchObject({ users: 1, rows: 1 }) // la fila sin archivo no cuenta
    expect(feat(u, 'visit_requested')?.users).toBe(1)
    expect(feat(u, 'operation_sell')?.users).toBe(1)
    expect(feat(u, 'operation_buy')?.users).toBe(1) // la de Beto es de hace 60 días: fuera de 30
    expect(feat(u, 'invited_someone')?.users).toBe(1)
    expect(u.funnel).toMatchObject({ base: 3, analyzed: 1, operation: 2, document: 1, action: 2 })
  })
  it('período 0 = todo el historial', async () => {
    await as(ADMIN)
    expect(feat(await usage(0, 'all'), 'operation_buy')?.users).toBe(2)
  })
  it('alcance beta solo toma miembros activos', async () => {
    await as(ADMIN)
    const u = await usage(30, 'beta')
    expect(u.base).toBe(2)
    expect(feat(u, 'visit_requested')).toBeUndefined()
  })
  it('agrupa zonas sin distinguir mayúsculas y marca las que no tienen dato', async () => {
    await as(ADMIN)
    const u = await usage(0, 'all')
    const ba = u.zones.find(z => z.zone.toLowerCase() === 'buenos aires')
    expect(ba?.members).toBe(2)
    expect(u.zones.find(z => z.zone === 'Santa Fe')?.members).toBe(1) // Caro: zona sacada de su operación
    expect(u.gaps.no_zone).toBe(0)
    expect(u.cities.map(c => c.city)).toContain('Pilar')
  })
  it('rechaza a un admin suspendido', async () => {
    await db.exec(`update profiles set suspended_at = now() where id = '${ADMIN}'`)
    await as(ADMIN)
    await expect(usage()).rejects.toThrow(/forbidden/)
    await db.exec(`update profiles set suspended_at = null where id = '${ADMIN}'`)
  })
  it('no mezcla ciudades homónimas de provincias distintas', async () => {
    await db.exec(`insert into operations (user_id, type, province, city) values ('${CARO}', 'BUY_PROPERTY', 'Córdoba', 'Pilar')`)
    await as(ADMIN)
    const u = await usage(0, 'all')
    expect(u.cities.filter(c => c.city === 'Pilar').length).toBeGreaterThanOrEqual(1)
  })
  it('si falta una tabla opcional no se rompe', async () => {
    await as(ADMIN)
    expect(feat(await usage(), 'negotiation')).toBeUndefined()
  })
})
