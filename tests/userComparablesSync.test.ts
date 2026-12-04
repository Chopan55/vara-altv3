import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ListingFacts } from '@/lib/analysis/types'

const L = (id: string): ListingFacts => ({ id, price: { amount: 100000, currency: 'USD' } } as unknown as ListingFacts)

const store = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => { store.set(k, v) },
  removeItem: (k: string) => { store.delete(k) },
})

const session = { has: true, uid: 'u1' }
const remote = { rows: [] as ListingFacts[] | null, uploaded: [] as ListingFacts[], ok: true }
vi.mock('@/lib/supabase/comparables', () => ({
  currentUserId: async () => (session.has ? session.uid : null),
  fetchRemoteComparables: async () => remote.rows,
  upsertRemoteComparables: async (l: ListingFacts[]) => { remote.uploaded.push(...l); return remote.ok },
  deleteRemoteComparable: async () => true,
}))

type P = typeof import('@/lib/analysis/providers')
let mergeComparables: P['mergeComparables'], readUserComparables: P['readUserComparables'], syncUserComparables: P['syncUserComparables']

beforeEach(async () => {
  vi.resetModules()
  ;({ mergeComparables, readUserComparables, syncUserComparables } = await import('@/lib/analysis/providers'))
  store.clear(); session.has = true; session.uid = 'u1'; remote.rows = []; remote.uploaded = []; remote.ok = true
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

  it('si la sesión cambia mientras sincroniza, no escribe nada en el navegador', async () => {
    store.set('vara_v3_comparables', JSON.stringify([L('local')]))
    remote.rows = [L('nube')]
    // la persona sale y entra otra justo mientras se sube
    const mod = await import('@/lib/supabase/comparables')
    const orig = mod.upsertRemoteComparables
    vi.spyOn(mod, 'upsertRemoteComparables').mockImplementation(async l => { session.uid = 'u2'; return orig(l) })
    expect(await syncUserComparables()).toBe(false)
    expect(readUserComparables().map(l => l.id)).toEqual(['local'])
  })

  it('con la tabla ausente no vuelve a pedir en los minutos siguientes', async () => {
    remote.rows = null
    const mod = await import('@/lib/supabase/comparables')
    const spy = vi.spyOn(mod, 'fetchRemoteComparables')
    await syncUserComparables(); await syncUserComparables()
    expect(spy).toHaveBeenCalledTimes(1)
  })
})
