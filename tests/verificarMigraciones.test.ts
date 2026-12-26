import { beforeAll, describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { PGlite } from '@electric-sql/pglite'

/**
 * supabase/verificar_migraciones.sql: consulta de solo lectura que dice qué migraciones tiene aplicadas una base.
 * Estos tests cuidan dos cosas: que cubra TODAS las migraciones del repo (si agregás una, sumala a la consulta)
 * y que no escriba nada.
 */
const ROOT = join(__dirname, '..')
const QUERY = readFileSync(join(ROOT, 'supabase/verificar_migraciones.sql'), 'utf8')
const MIGRATIONS = readdirSync(join(ROOT, 'supabase/migrations'))
  .filter(f => f.endsWith('.sql'))
  .map(f => f.replace(/\.sql$/, ''))
  .sort()

type Row = { orden: number; migracion: string; aplicada: string; marcador: string }
let db: PGlite

beforeAll(async () => {
  db = new PGlite()
  // Lo mínimo que Supabase trae de fábrica y la consulta mira.
  await db.exec(`
    create role anon; create role authenticated;
    create schema storage;
    create table storage.buckets (id text primary key, name text, public boolean);
  `)
})

describe('verificar_migraciones.sql', () => {
  it('es una sola consulta de lectura', () => {
    const body = QUERY.split('\n').filter(l => !l.trim().startsWith('--')).join('\n')
    expect(body.trim().toLowerCase().startsWith('with ')).toBe(true)
    expect(body).not.toMatch(/\b(insert\s+into|update\s+\w+\s+set|delete\s+from|drop\s|alter\s|create\s|truncate|grant\s|revoke\s)/i)
    expect(body.split(';').filter(s => s.trim()).length).toBe(1)
  })

  it('tiene una fila por cada migración del repo, sin repetir', async () => {
    const { rows } = await db.query<Row>(QUERY)
    const names = rows.map(r => r.migracion)
    expect(new Set(names).size).toBe(names.length)
    expect([...names].sort()).toEqual(MIGRATIONS)
  })

  it('en una base vacía dice NO (salvo la que se revisa a mano)', async () => {
    const { rows } = await db.query<Row>(QUERY)
    for (const r of rows) {
      expect(r.aplicada).toBe(r.migracion === '20261203000001_delete_account_fks' ? 'revisar a mano' : 'NO')
    }
  })

  it('reconoce lo aplicado por su marcador', async () => {
    await db.exec(`
      create table public.publish_requests (id int);
      insert into storage.buckets values ('documents', 'documents', false);
      create type currency_code as enum ('USD', 'ARS', 'MXN');
    `)
    const { rows } = await db.query<Row>(QUERY)
    const state = Object.fromEntries(rows.map(r => [r.migracion, r.aplicada]))
    expect(state['20260919000000_initial_schema']).toBe('sí')
    expect(state['20260919000001_storage']).toBe('sí')
    expect(state['20261211000000_auditoria_moneda_mxn']).toBe('sí')
    expect(state['20260921000000_vara_visit']).toBe('NO')
  })
})
