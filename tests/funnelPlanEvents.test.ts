import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/** Todo paso que la web envía tiene que estar permitido por la base: si no, la base lo rechaza y se pierde sin avisar. */
const STEPS = [
  'visit', 'analyze_start', 'analyze_done', 'share', 'shared_view',
  'operation_created', 'invite_sent', 'plan_viewed', 'plan_selected_simulation',
  'property_saved', 'follow_started', 'analyze_failed',
]

describe('embudo: la base acepta todos los pasos que envía la web', () => {
  // Sin comentarios: un nombre solo cuenta si está en el SQL de verdad.
  const sql = readFileSync('supabase/migrations/20261129000001_funnel_plan_events.sql', 'utf8').replace(/--.*$/gm, '')
  const track = readFileSync('src/lib/funnel/track.ts', 'utf8')

  it('la migración permite todos los pasos', () => {
    const latest = readFileSync('supabase/migrations/20270102000000_funnel_analyze_failed.sql', 'utf8').replace(/--.*$/gm, '')
    for (const s of STEPS) expect(latest).toContain(`'${s}'`)
  })

  it('corre en una sola transacción y borra solo el check de la columna name', () => {
    expect(sql).toMatch(/\bbegin;/)
    expect(sql).toMatch(/\bcommit;/)
    expect(sql).toContain("attname = 'name'")
  })

  it('track.ts no envía ningún paso que la migración no conozca', () => {
    const type = track.match(/export type FunnelStep =([\s\S]*?)\n\nexport/)?.[1] ?? ''
    const used = [...type.matchAll(/'([a-z_]+)'/g)].map(m => m[1])
    expect(used.length).toBeGreaterThan(0)
    for (const u of used) expect(STEPS).toContain(u)
  })
})
