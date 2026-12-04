import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { PGlite } from '@electric-sql/pglite'

/**
 * Prueba la migración 20261203000000_admin_pro contra una base PGlite real.
 *
 * Límite honesto: las tablas de las que depende (auth.users, profiles,
 * operations, etc.) son una copia mínima con las columnas que la migración usa,
 * verificadas contra las migraciones del repo; no se corre toda la historia de
 * migraciones ni los permisos de Supabase. Lo que prueba es la lógica de las
 * funciones, no la configuración de la base de producción.
 */

const ADMIN = '00000000-0000-0000-0000-0000000000a1'
const ADMIN2 = '00000000-0000-0000-0000-0000000000a2'
const ANA = '00000000-0000-0000-0000-0000000000b1'
const BETO = '00000000-0000-0000-0000-0000000000b2'

const SETUP = `
create role anon; create role authenticated;
create schema auth; create schema private;
create table auth.users (id uuid primary key, email varchar, created_at timestamptz default now(), last_sign_in_at timestamptz, email_confirmed_at timestamptz, banned_until timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid', true), '')::uuid $$;
create type user_role as enum ('CLIENT','PARTNER','ADMIN');
create type activity_kind as enum ('NOTE','OFFER');
create table profiles (id uuid primary key references auth.users(id) on delete cascade, full_name text, province text, phone text,
  onboarded boolean not null default false, role user_role not null default 'CLIENT', created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table operations (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, created_at timestamptz not null default now());
create table properties (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, created_at timestamptz not null default now());
create table offers (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, created_at timestamptz not null default now());
create table visit_bookings (id uuid primary key default gen_random_uuid(), requester_user_id uuid not null references auth.users(id) on delete cascade, created_at timestamptz not null default now());
create table activity_events (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, kind activity_kind not null default 'NOTE', summary text not null default 'x', created_at timestamptz not null default now());
create table safety_incidents (id uuid primary key default gen_random_uuid(), status text not null default 'OPEN');
create table identity_verifications (user_id uuid primary key references auth.users(id) on delete cascade, status text not null default 'SUBMITTED');
create table audit_events (id bigserial primary key, at timestamptz not null default now(), actor_user_id uuid, actor_role text not null default 'SYSTEM', action text not null, entity_type text not null, entity_id uuid, booking_id uuid, metadata jsonb not null default '{}'::jsonb);
create function is_admin() returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from profiles where id = auth.uid() and role = 'ADMIN') $$;
create function private.actor_role() returns text language sql stable security definer set search_path = public as $$ select coalesce((select role::text from profiles where id = auth.uid()), 'SYSTEM') $$;
create function private.audit_log(p_action text, p_entity_type text, p_entity_id uuid, p_booking_id uuid default null, p_metadata jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = public as $$ begin
  insert into audit_events (actor_user_id, actor_role, action, entity_type, entity_id, booking_id, metadata)
  values (auth.uid(), private.actor_role(), p_action, p_entity_type, p_entity_id, p_booking_id, coalesce(p_metadata, '{}'::jsonb)); end $$;
`

const SEED = `
insert into auth.users (id, email, last_sign_in_at, email_confirmed_at, created_at) values
  ('${ADMIN}', 'admin@vara.test', now(), now(), now() - interval '40 days'),
  ('${ADMIN2}', 'admin2@vara.test', now(), now(), now() - interval '30 days'),
  ('${ANA}', 'ana@mail.test', now() - interval '1 day', now(), now() - interval '10 days'),
  ('${BETO}', 'beto@mail.test', null, null, now() - interval '9 days');
insert into profiles (id, full_name, province, phone, role, created_at) values
  ('${ADMIN}', 'Admin Uno', 'CABA', null, 'ADMIN', now() - interval '40 days'),
  ('${ADMIN2}', 'Admin Dos', null, null, 'ADMIN', now() - interval '30 days'),
  ('${ANA}', 'Ana 100%_real', 'Buenos Aires', '1155550000', 'CLIENT', now() - interval '10 days'),
  ('${BETO}', 'Beto', 'Córdoba', null, 'CLIENT', now() - interval '9 days');
insert into operations (user_id) values ('${ANA}'), ('${ANA}');
insert into properties (user_id) values ('${ANA}');
insert into activity_events (user_id, created_at) values ('${ANA}', now() - interval '8 days');
insert into safety_incidents default values;
insert into identity_verifications (user_id) values ('${BETO}');
`

let db: PGlite
const as = async (uid: string | null) => { await db.exec(`select set_config('app.uid', '${uid ?? ''}', false)`) }
const call = async <T = unknown>(sql: string, params: unknown[] = []): Promise<T> => (await db.query<{ r: T }>(`select ${sql} as r`, params)).rows[0].r
const fails = async (sql: string, params: unknown[] = []) => {
  try { await db.query(`select ${sql}`, params) } catch (e) { return e as Error & { code?: string } }
  throw new Error('se esperaba un error y no hubo')
}

beforeAll(async () => {
  db = new PGlite()
  await db.exec(SETUP)
  await db.exec(readFileSync(join(__dirname, '../supabase/migrations/20261203000000_admin_pro.sql'), 'utf8'))
  await db.exec(SEED)
})
afterAll(async () => { await db.close() })

const FUNCS: [string, string, unknown[]][] = [
  ['admin_accounts_list', 'admin_accounts_list()', []],
  ['admin_account_get', 'admin_account_get($1)', [ANA]],
  ['admin_account_update', "admin_account_update($1,'x','y','z','CLIENT')", [ANA]],
  ['admin_account_set_suspended', 'admin_account_set_suspended($1,true,null)', [ANA]],
  ['admin_account_delete', "admin_account_delete($1,'',false)", [ANA]],
  ['admin_account_restore', 'admin_account_restore($1)', [ANA]],
  ['admin_billing_set', "admin_billing_set($1,'plus','active','ARS',1,1,1,null)", [ANA]],
  ['admin_billing_entry_add', "admin_billing_entry_add($1,'invoice',1,'ARS','issued',null,null)", [ANA]],
  ['admin_billing_entry_void', 'admin_billing_entry_void(1)', []],
  ['admin_note_add', "admin_note_add($1,'hola')", [ANA]],
  ['admin_audit_log_add', "admin_audit_log_add($1,'reset_password_sent')", [ANA]],
  ['admin_metrics', 'admin_metrics(7)', []],
]

const PUBLIC_FUNCS = ['admin_accounts_list(text,text,text,text,text,text,int,int)', 'admin_account_get(uuid)', 'admin_account_update(uuid,text,text,text,text)', 'admin_account_set_suspended(uuid,boolean,text)', 'admin_account_delete(uuid,text,boolean)', 'admin_account_restore(uuid)', 'admin_billing_set(uuid,text,text,text,numeric,int,int,timestamptz)', 'admin_billing_entry_add(uuid,text,numeric,text,text,text,text)', 'admin_billing_entry_void(bigint)', 'admin_note_add(uuid,text)', 'admin_audit_log_add(uuid,text)', 'admin_metrics(int)', 'admin_is_active()']

describe('permisos', () => {
  it.each(FUNCS)('%s rechaza a quien no es admin', async (_n, sql, params) => {
    await as(ANA)
    const e = await fails(sql, params)
    expect(e.message).toMatch(/forbidden/)
  })
  it.each(FUNCS)('%s rechaza a quien no tiene sesión', async (_n, sql, params) => {
    await as(null)
    expect((await fails(sql, params)).message).toMatch(/forbidden/)
  })
  it('ninguna función de admin se puede ejecutar como anon o public; las privadas tampoco', async () => {
    for (const f of PUBLIC_FUNCS) {
      const r = await db.query<{ anon: boolean; auth: boolean }>(`select has_function_privilege('anon', '${f}', 'execute') as anon, has_function_privilege('authenticated', '${f}', 'execute') as auth`)
      expect(r.rows[0], f).toEqual({ anon: false, auth: true })
    }
    for (const f of ['private.is_active_admin()', 'private.admin_guard()', 'private.admin_guard_exclusive()', 'private.other_active_admins(uuid)']) {
      const r = await db.query<{ a: boolean }>(`select has_function_privilege('authenticated', '${f}', 'execute') as a`)
      expect(r.rows[0].a, f).toBe(false)
    }
  })
  it('las tablas nuevas no se leen directo con la API', async () => {
    const r = await db.query<{ has: boolean }>(`select has_table_privilege('authenticated', 'account_billing', 'select') as has`)
    expect(r.rows[0].has).toBe(false)
  })
})

describe('lista de cuentas', () => {
  beforeAll(async () => { await as(ADMIN) })

  it('devuelve total, filas y conteos', async () => {
    const r = await call<{ total: number; rows: { email: string; operations_count: number; status: string; plan: string }[] }>('admin_accounts_list()')
    expect(r.total).toBe(4)
    const ana = r.rows.find(x => x.email === 'ana@mail.test')!
    expect(ana.operations_count).toBe(2)
    expect(ana.status).toBe('active')
    expect(ana.plan).toBe('none')
  })
  it('busca por mail, nombre y teléfono', async () => {
    expect((await call<{ total: number }>("admin_accounts_list('beto')")).total).toBe(1)
    expect((await call<{ total: number }>("admin_accounts_list('1155')")).total).toBe(1)
  })
  it('escapa % y _ en la búsqueda: no son comodines', async () => {
    // Ana se llama «Ana 100%_real»: el % y el _ tienen que buscarse como letras.
    expect((await call<{ total: number }>("admin_accounts_list('100%_real')")).total).toBe(1)
    // Como comodines, estos dos encontrarían a Ana; escapados no encuentran a nadie.
    expect((await call<{ total: number }>("admin_accounts_list('Ana%real')")).total).toBe(0)
    expect((await call<{ total: number }>("admin_accounts_list('Ana_100')")).total).toBe(0)
  })
  it('filtra por rol y estado, ordena y pagina', async () => {
    expect((await call<{ total: number }>("admin_accounts_list(null,null,'ADMIN')")).total).toBe(2)
    const sorted = await call<{ rows: { email: string }[] }>("admin_accounts_list(null,null,null,null,'email','asc',2,1)")
    expect(sorted.rows.map(x => x.email)).toEqual(['admin@vara.test', 'ana@mail.test'])
  })
  it('un orden fuera de la lista blanca no rompe ni inyecta', async () => {
    const r = await call<{ total: number }>("admin_accounts_list(null,null,null,null,'id; drop table profiles','desc')")
    expect(r.total).toBe(4)
  })
  it('limita el tamaño de página a 100', async () => {
    const r = await call<{ rows: unknown[] }>('admin_accounts_list(null,null,null,null,$1,$2,100000,0)'.replace('$1', "'created_at'").replace('$2', "'desc'"))
    expect(r.rows.length).toBeLessThanOrEqual(100)
  })
})

describe('cambios sobre la cuenta', () => {
  beforeAll(async () => { await as(ADMIN) })

  it('edita datos y deja auditoría sin datos personales', async () => {
    await call("admin_account_update($1,'Ana Nueva','1166667777','Santa Fe','CLIENT')", [ANA])
    const row = await db.query<{ metadata: unknown }>(`select metadata from audit_events where action = 'account_updated' and entity_id = $1`, [ANA])
    const meta = JSON.stringify(row.rows[0].metadata)
    expect(meta).toContain('full_name')
    expect(meta).not.toContain('Ana Nueva')
    expect(meta).not.toContain('1166667777')
    expect(meta).not.toContain('@')
  })
  it('valida el rol y los largos', async () => {
    expect((await fails("admin_account_update($1,'x','y','z','ROOT')", [ANA])).message).toMatch(/Rol inválido/)
    expect((await fails('admin_account_update($1,repeat($2,121),null,null,$3)', [ANA, 'a', 'CLIENT'])).message).toMatch(/largo/)
  })
  it('un admin no puede cambiarse su propio rol, suspenderse ni darse de baja', async () => {
    expect((await fails("admin_account_update($1,'Admin Uno',null,null,'CLIENT')", [ADMIN])).message).toMatch(/propio rol/)
    expect((await fails('admin_account_set_suspended($1,true)', [ADMIN])).message).toMatch(/vos mismo/)
    expect((await fails("admin_account_delete($1,'',false)", [ADMIN])).message).toMatch(/vos mismo/)
  })
  it('un admin suspendido pierde el acceso aunque su sesión siga viva', async () => {
    await call('admin_account_set_suspended($1,true,$2)', [ADMIN2, 'prueba'])
    await as(ADMIN2) // la sesión sigue: is_admin() de la base solo mira el rol
    expect(await call('admin_is_active()')).toBe(false)
    expect((await fails('admin_accounts_list()')).message).toMatch(/forbidden/)
    expect((await fails("admin_account_update($1,'x',null,null,'CLIENT')", [ANA])).message).toMatch(/forbidden/)
    expect((await fails('admin_metrics(7)')).message).toMatch(/forbidden/)
    await as(ADMIN)
    await call('admin_account_set_suspended($1,false)', [ADMIN2])
    expect(await call('admin_is_active()')).toBe(true)
  })
  it('dos admins no pueden dejarse mutuamente sin admin activo', async () => {
    // Lo que en la carrera real serían dos transacciones, acá son dos pasos seguidos:
    // el candado las vuelve secuenciales, y el segundo ya no es admin activo.
    await call('admin_account_set_suspended($1,true)', [ADMIN2])
    await as(ADMIN2)
    expect((await fails('admin_account_set_suspended($1,true)', [ADMIN])).message).toMatch(/forbidden/)
    await as(ADMIN)
    expect(await call('admin_is_active()')).toBe(true)
    await call('admin_account_set_suspended($1,false)', [ADMIN2])
  })
  it('un admin dado de baja tampoco entra', async () => {
    await call("admin_account_delete($1,'',false)", [ADMIN2])
    await as(ADMIN2)
    expect((await fails('admin_accounts_list()')).message).toMatch(/forbidden/)
    await as(ADMIN)
    await call('admin_account_restore($1)', [ADMIN2])
  })
  it('todo cambio queda auditado con el actor ADMIN', async () => {
    const r = await db.query<{ actor_role: string; actor_user_id: string }>(`select distinct actor_role, actor_user_id from audit_events where entity_type = 'account'`)
    expect(r.rows.every(x => x.actor_role === 'ADMIN')).toBe(true)
  })
  it('suspende y reactiva, y toca banned_until', async () => {
    await call("admin_account_set_suspended($1,true,'fraude')", [BETO])
    let u = await db.query<{ banned: boolean }>(`select banned_until is not null as banned from auth.users where id = $1`, [BETO])
    expect(u.rows[0].banned).toBe(true)
    expect((await call<{ status: string }>('admin_account_get($1)', [BETO]).then(r => (r as unknown as { account: { status: string } }).account)).status).toBe('suspended')
    await call('admin_account_set_suspended($1,false)', [BETO])
    u = await db.query(`select banned_until is not null as banned from auth.users where id = $1`, [BETO])
    expect(u.rows[0].banned).toBe(false)
  })
  it('baja lógica → restaurar; la purga exige baja previa y el mail correcto', async () => {
    expect((await fails("admin_account_delete($1,'beto@mail.test',true)", [BETO])).message).toMatch(/dar de baja/)
    expect(await call("admin_account_delete($1,'',false)", [BETO])).toEqual({ status: 'deleted' })
    expect((await fails('admin_account_set_suspended($1,false)', [BETO])).message).toMatch(/restaurala/)
    await call('admin_account_restore($1)', [BETO])
    expect((await call<{ account: { status: string } }>('admin_account_get($1)', [BETO])).account.status).toBe('active')

    await call("admin_account_delete($1,'',false)", [BETO])
    expect((await fails("admin_account_delete($1,'otro@mail.test',true)", [BETO])).message).toMatch(/no coincide/)
    expect(await call("admin_account_delete($1,' BETO@mail.test ',true)", [BETO])).toEqual({ status: 'purged' })
    expect((await db.query(`select 1 from auth.users where id = $1`, [BETO])).rows).toHaveLength(0)
    // La auditoría sobrevive al borrado y no guarda el mail.
    const a = await db.query<{ metadata: unknown }>(`select metadata from audit_events where action = 'account_purged' and entity_id = $1`, [BETO])
    expect(a.rows).toHaveLength(1)
    expect(JSON.stringify(a.rows[0].metadata)).not.toContain('beto@')
  })
})

describe('facturación y notas', () => {
  beforeAll(async () => { await as(ADMIN) })

  it('asigna plan y lo muestra en la lista y en la ficha', async () => {
    await call("admin_billing_set($1,'plus','active','ARS',50000,250,0,null)", [ANA])
    const l = await call<{ rows: { email: string; plan: string; billing_status: string }[] }>("admin_accounts_list(null,null,null,'plus')")
    expect(l.rows.map(x => x.email)).toEqual(['ana@mail.test'])
    expect(l.rows[0].billing_status).toBe('active')
  })
  it('rechaza valores fuera de rango', async () => {
    expect((await fails("admin_billing_set($1,'gold','active','ARS',1,1,1,null)", [ANA])).message).toMatch(/Plan inválido/)
    expect((await fails("admin_billing_set($1,'plus','active','EUR',1,1,1,null)", [ANA])).message).toMatch(/Moneda/)
    expect((await fails("admin_billing_set($1,'plus','active','ARS',-5,1,1,null)", [ANA])).message).toMatch(/negativos/)
    expect((await fails("admin_billing_entry_add($1,'invoice',null,'ARS','issued',null,null)", [ANA])).message).toMatch(/monto/)
  })
  it('registra movimientos y los anula sin borrarlos', async () => {
    const e = await call<{ id: number; status: string }>("admin_billing_entry_add($1,'invoice',50000,'ARS','issued','A-0001','Plan Plus')", [ANA])
    expect(e.status).toBe('issued')
    expect((await call<{ status: string }>('admin_billing_entry_void($1)', [e.id])).status).toBe('void')
    const g = await call<{ entries: { status: string }[] }>('admin_account_get($1)', [ANA])
    expect(g.entries).toHaveLength(1)
    expect(g.entries[0].status).toBe('void')
  })
  it('guarda notas y valida el largo', async () => {
    await call("admin_note_add($1,'  Pidió pasarse a Premium  ')", [ANA])
    const g = await call<{ notes: { body: string }[] }>('admin_account_get($1)', [ANA])
    expect(g.notes[0].body).toBe('Pidió pasarse a Premium')
    expect((await fails("admin_note_add($1,'   ')", [ANA])).message).toMatch(/entre 1 y 2000/)
    expect((await fails("admin_audit_log_add($1,'borrar_todo')", [ANA])).message).toMatch(/no permitida/)
  })
  it('la ficha trae conteos, actividad y el historial del equipo', async () => {
    const g = await call<{ counts: { operations: number; properties: number }; recent_activity: unknown[]; audit: { action: string }[] }>('admin_account_get($1)', [ANA])
    expect(g.counts).toMatchObject({ operations: 2, properties: 1 })
    expect(g.recent_activity).toHaveLength(1)
    expect(g.audit.map(a => a.action)).toContain('billing_set')
  })
  it('una cuenta inexistente da un error claro', async () => {
    expect((await fails('admin_account_get($1)', ['00000000-0000-0000-0000-00000000ffff'])).message).toMatch(/no existe/)
  })
})

describe('indicadores', () => {
  beforeAll(async () => { await as(ADMIN) })

  it('devuelve un punto por día, aun con días en cero', async () => {
    for (const d of [1, 7, 30, 365]) {
      const m = await call<{ days: number; series: { day: string }[] }>('admin_metrics($1)', [d])
      expect(m.days).toBe(d)
      expect(m.series).toHaveLength(d)
    }
  })
  it('acota el período a 1–365', async () => {
    expect((await call<{ days: number }>('admin_metrics(9999)')).days).toBe(365)
    expect((await call<{ days: number }>('admin_metrics(0)')).days).toBe(1)
  })
  it('suma totales, ingreso simulado y alertas', async () => {
    const m = await call<{
      totals: { accounts: number; admins: number; new_in_period: number }
      mrr: { ARS: number; simulated: boolean }
      plans: { plan: string; accounts: number }[]
      attention: { unconfirmed_7d: number; never_signed_in_7d: number; pending_identity: number; open_incidents: number }
      top_provinces: { province: string }[]
      retention: { cohort: number; returned_w1: number }
    }>('admin_metrics(30)')
    expect(m.totals.accounts).toBe(3) // Beto fue purgado en la prueba anterior
    expect(m.totals.admins).toBe(2)
    expect(m.mrr).toMatchObject({ ARS: 50000, simulated: true })
    expect(m.plans).toEqual([expect.objectContaining({ plan: 'plus', accounts: 1 })])
    expect(m.attention.open_incidents).toBe(1)
    expect(m.top_provinces.length).toBeGreaterThan(0)
    expect(m.retention.cohort).toBeGreaterThanOrEqual(0)
  })
  it('sin la tabla de identidad (caso real de producción) informa 0 y no rompe', async () => {
    await db.exec('drop table identity_verifications')
    const m = await call<{ attention: { pending_identity: number; open_incidents: number } }>('admin_metrics(7)')
    expect(m.attention.pending_identity).toBe(0)
    expect(m.attention.open_incidents).toBe(1)
    await db.exec('drop table safety_incidents')
    expect((await call<{ attention: { open_incidents: number } }>('admin_metrics(7)')).attention.open_incidents).toBe(0)
  })
  it('no explota con las tablas vacías', async () => {
    await db.exec('delete from activity_events; delete from operations; delete from properties; delete from offers; delete from visit_bookings; delete from account_billing;')
    const m = await call<{ series: { operations_created: number }[]; mrr: { ARS: number } }>('admin_metrics(30)')
    expect(m.series.every(p => p.operations_created === 0)).toBe(true)
    expect(m.mrr.ARS).toBe(0)
  })
})
