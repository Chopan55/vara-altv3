import { describe, it, expect, beforeEach, vi } from 'vitest'

const store = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
})
vi.mock('@/lib/supabase/candidates', () => ({ hasSession: async () => false }))

const { renameProperty, NAME_MAX } = await import('@/lib/candidates/rename')

const url = 'https://portal.test/aviso-1'
beforeEach(() => {
  store.clear()
  store.set('vara_candidates', JSON.stringify([{ id: 'cand_1', title: 'Título del aviso', sourceUrl: url, source: 'imported', status: 'SAVED' }]))
  store.set('vara_imported_properties', JSON.stringify([{ url, importedAt: 5, data: { title: 'Título del aviso', price: 100 } }]))
})
const read = (k: string) => JSON.parse(store.get(k)!)

describe('cambiar el nombre de una propiedad sin cuenta', () => {
  it('queda en la lista y en la copia que usa Comparar, sin perder datos', async () => {
    expect(await renameProperty({ id: 'cand_1', sourceUrl: url }, '  La del patio ')).toBe(true)
    expect(read('vara_candidates')[0].title).toBe('La del patio')
    expect(read('vara_imported_properties')[0].data).toEqual({ title: 'La del patio', price: 100 })
  })

  it('no acepta un nombre vacío y recorta uno demasiado largo', async () => {
    expect(await renameProperty({ id: 'cand_1', sourceUrl: url }, '   ')).toBe(false)
    expect(read('vara_candidates')[0].title).toBe('Título del aviso')
    await renameProperty({ id: 'cand_1', sourceUrl: url }, 'x'.repeat(200))
    expect(read('vara_candidates')[0].title).toHaveLength(NAME_MAX)
  })
})
