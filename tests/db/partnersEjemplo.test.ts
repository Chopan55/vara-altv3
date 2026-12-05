/**
 * Los 4 partners de ejemplo (supabase/seed): se cargan completos, sin duplicar, los ve un cliente, no se puede
 * entrar con ellos y se quitan sin dejar rastros. Postgres real en memoria (PGlite).
 */
import { describe, it, expect, beforeAll, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createDb, as, asSystem, newUser, type Db } from './harness'

vi.setConfig({ testTimeout: 30_000 })

const sql = (f: string) => readFileSync(join(process.cwd(), 'supabase', 'seed', f), 'utf8')
let db: Db

beforeAll(async () => {
  db = await createDb()
  // El stub de auth.users del harness trae menos columnas que Supabase real: se completan las que usa el seed.
  await db.exec(`
    alter table auth.users add column if not exists instance_id uuid, add column if not exists aud text,
      add column if not exists role text, add column if not exists raw_app_meta_data jsonb,
      add column if not exists updated_at timestamptz, add column if not exists encrypted_password text;
  `)
}, 120_000)

const count = async (q: string) => Number((await db.query<{ n: string }>(q)).rows[0].n)

describe('partners de ejemplo', () => {
  it('carga 4 partners activos, completos, en USD y dentro de la banda', async () => {
    await asSystem(db)
    await db.exec(sql('visit_partners_ejemplo.sql'))
    const r = await db.query<{ display_name: string; status: string; tier: string; currency: string; rate_per_visit: string; onboarding_status: string; certified: boolean }>(
      `select display_name, status, tier, currency, rate_per_visit, onboarding_status, certified from visit_partners order by display_name`)
    expect(r.rows).toHaveLength(4)
    for (const p of r.rows) {
      expect(p.display_name).toMatch(/\(ejemplo\)$/)
      expect(p.status).toBe('ACTIVE')
      expect(p.onboarding_status).toBe('APPROVED')
      expect(p.certified).toBe(true)
      expect(p.currency).toBe('USD')
      expect(Number(p.rate_per_visit)).toBeGreaterThanOrEqual(25)
      expect(Number(p.rate_per_visit)).toBeLessThanOrEqual(70)
    }
    expect(new Set(r.rows.map(p => p.tier)).size).toBe(4)
  })

  it('correrlo de nuevo no duplica nada', async () => {
    await asSystem(db)
    await db.exec(sql('visit_partners_ejemplo.sql'))
    expect(await count(`select count(*) n from visit_partners`)).toBe(4)
    expect(await count(`select count(*) n from auth.users where email like 'ejemplo-partner-%@vara-demo.invalid'`)).toBe(4)
  })

  it('los perfiles quedan como partners y sin clave: nadie puede entrar con ellos', async () => {
    await asSystem(db)
    expect(await count(`select count(*) n from profiles where role = 'PARTNER' and full_name like '%(ejemplo)'`)).toBe(4)
    expect(await count(`select count(*) n from auth.users where email like 'ejemplo-partner-%' and encrypted_password is not null`)).toBe(0)
  })

  it('un cliente los ve en el marketplace', async () => {
    const client = await newUser(db, 'cliente')
    await as(db, client)
    expect(await count(`select count(*) n from visit_partners where status = 'ACTIVE'`)).toBe(4)
  })

  it('al quitarlos no queda ninguno (ni cuenta, ni perfil, ni partner)', async () => {
    await asSystem(db)
    await db.exec(sql('visit_partners_ejemplo_quitar.sql'))
    expect(await count(`select count(*) n from visit_partners`)).toBe(0)
    expect(await count(`select count(*) n from auth.users where email like 'ejemplo-partner-%'`)).toBe(0)
    expect(await count(`select count(*) n from profiles where full_name like '%(ejemplo)'`)).toBe(0)
  })
})
