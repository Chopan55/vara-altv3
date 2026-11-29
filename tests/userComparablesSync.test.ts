import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ListingFacts } from '@/lib/analysis/types'

const L = (id: string): ListingFacts => ({ id, price: { amount: 100000, currency: 'USD' } } as unknown as ListingFacts)

const store = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => { store.set(k, v) },
  removeItem: (k: string) => { store.delete(k) },
})

const session = { has: true }
const remote = { rows: [] as ListingFacts[] | null, uploaded: [] as ListingFacts[], ok: true }
vi.mock('@/lib/supabase/properties', () => ({ hasSession: async () => session.has }))
vi.mock('@/lib/supabase/comparables', () => ({
  fetchRemoteComparables: async () => remote.rows,
  upsertRemoteComparables: async (l: ListingFacts[]) => { remote.uploaded.push(...l); return remote.ok },
  deleteRemoteComparable: async () => true,
}))

import { mergeComparables, readUserComparables, syncUserComparables } from '@/lib/analysis/providers'

beforeEach(() => {
  store.clear(); session.has = true; remote.rows = []; remote.uploaded = []; remote.ok = true
})

describe('avisos sumados: del navegador a la cuenta', () => {
  it('une sin duplicados por id y con lo local primero', () => {
    const out = mergeComparables([L('a'), L('b')], [L('b'), L('c')])
    expect(out.map(l => l.id)).toEqual(['a', 'b', 'c'])
  })

  it('respeta el tope de 30', () => {
    const many = Array.from({ length: 40 }, (_, i) => L(`x${i}`))
    expect(mergeComparables(many, [])).toHaveLength(30)
  })

  it('sube lo que solo está en el navegador y trae lo que solo está en la cuenta', async () => {
    store.set('vara_v3_comparables', JSON.stringify([L('local')]))
    remote.rows = [L('nube')]
    expect(await syncUserComparables()).toBe(true)
    expect(remote.uploaded.map(l => l.id)).toEqual(['local'])
    expect(readUserComparables().map(l => l.id).sort()).toEqual(['local', 'nube'])
  })

  it('sin sesión no toca nada', async () => {
    session.has = false
    store.set('vara_v3_comparables', JSON.stringify([L('local')]))
    expect(await syncUserComparables()).toBe(false)
    expect(remote.uploaded).toEqual([])
  })

  it('si la tabla no existe (lectura null) no cambia nada y no rompe', async () => {
    remote.rows = null
    store.set('vara_v3_comparables', JSON.stringify([L('local')]))
    expect(await syncUserComparables()).toBe(false)
    expect(readUserComparables().map(l => l.id)).toEqual(['local'])
  })

  it('si la subida falla no pisa el navegador', async () => {
    remote.ok = false
    store.set('vara_v3_comparables', JSON.stringify([L('local')]))
    remote.rows = [L('nube')]
    expect(await syncUserComparables()).toBe(false)
    expect(readUserComparables().map(l => l.id)).toEqual(['local'])
  })
})
