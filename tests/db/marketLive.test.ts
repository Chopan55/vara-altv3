import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { asAnon, asSystem, createDb, newUser, as, rejects, type Db } from './harness'

let db: Db
const claim = async (link: string, zone: string, cap = 5, hours = 168) => {
  await asSystem(db)
  const r = await db.query<{ v: string }>(`select public.market_live_claim($1,$2,$3,$4) as v`, [link, zone, cap, hours])
  return r.rows[0].v
}

beforeAll(async () => {
  db = await createDb()
  await db.exec('create role service_role nologin')
  await db.exec(readFileSync(join(process.cwd(), 'supabase/migrations/20261210000000_market_live_requests.sql'), 'utf8'))
})

describe('comparables en vivo: tope y caché en la base', () => {
  it('el primer aviso de una zona dispara un pedido', async () => {
    expect(await claim('zp-1', 'palermo')).toBe('start')
  })

  it('el mismo link no vuelve a disparar nada (caché por link): espera mientras está en curso', async () => {
    expect(await claim('zp-1', 'palermo')).toBe('wait')
  })

  it('otro aviso de la misma zona no gasta de nuevo mientras la zona está fresca', async () => {
    expect(await claim('zp-2', 'palermo')).toBe('zone_fresh')
  })

  it('una zona distinta sí puede pedir', async () => {
    expect(await claim('zp-3', 'belgrano')).toBe('start')
  })

  it('el tope diario corta y queda guardado en la base', async () => {
    // cap = 2 y ya se usaron 2 hoy (palermo y belgrano)
    expect(await claim('zp-4', 'recoleta', 2)).toBe('capped')
    const used = await db.query<{ used: number }>(`select used from market_live_quota where day = current_date`)
    expect(used.rows[0].used).toBe(2)
  })

  it('un link ya cargado figura como cached', async () => {
    await asSystem(db)
    await db.query(`update market_live_requests set status = 'ingested', ingested_at = now() where link_key = 'zp-1'`)
    expect(await claim('zp-1', 'palermo')).toBe('cached')
  })

  it('un pedido caído (más de 15 minutos sin terminar) se puede reintentar', async () => {
    await asSystem(db)
    await db.query(`update market_live_requests set created_at = now() - interval '20 minutes' where link_key = 'zp-3'`)
    expect(await claim('zp-3', 'belgrano', 10)).toBe('start')
  })

  it('rechaza parámetros inválidos', async () => {
    await rejects(claim('zp-9', 'Zona Con Espacios'), /inválidos/)
    await rejects(claim('x', 'palermo'), /inválidos/)
  })

  it('anon y authenticated no pueden ni leer las tablas ni llamar a la función', async () => {
    const uid = await newUser(db)
    for (const act of [() => asAnon(db), () => as(db, uid)]) {
      await act()
      await rejects(db.query(`select * from market_live_requests`), /permission denied/)
      await rejects(db.query(`select * from market_live_quota`), /permission denied/)
      await rejects(db.query(`select public.market_live_claim('zp-7','palermo',5,168)`), /permission denied/)
    }
    await asSystem(db)
  })
})

describe('enfriamiento de zona: un barrido colgado o fallido no permite pedirla de nuevo enseguida', () => {
  it('un pedido en curso de hace 20 minutos sigue bloqueando la zona para otros avisos', async () => {
    expect(await claim('zq-1', 'caballito', 50)).toBe('start')
    await asSystem(db)
    await db.query(`update market_live_requests set created_at = now() - interval '20 minutes' where link_key = 'zq-1'`)
    expect(await claim('zq-2', 'caballito', 50)).toBe('zone_fresh')
  })

  it('un pedido fallido bloquea la zona 6 horas y después la libera', async () => {
    expect(await claim('zq-3', 'almagro', 50)).toBe('start')
    await asSystem(db)
    await db.query(`update market_live_requests set status = 'failed' where link_key = 'zq-3'`)
    expect(await claim('zq-4', 'almagro', 50)).toBe('zone_fresh')
    await db.query(`update market_live_requests set created_at = now() - interval '7 hours' where link_key = 'zq-3'`)
    expect(await claim('zq-4', 'almagro', 50)).toBe('start')
  })
})
