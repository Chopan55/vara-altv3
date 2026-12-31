import { afterEach, describe, expect, it, vi } from 'vitest'
import { addUserComparable } from '@/lib/analysis/providers'
import { onePerKey } from '@/lib/onePerKey'

describe('guardar dos veces a la vez', () => {
  it('comparte un solo guardado y permite reintentar después', async () => {
    const run = vi.fn(async () => true)
    const save = onePerKey<object, boolean>()
    const key = {}
    expect(await Promise.all([save(key, run), save(key, run)])).toEqual([true, true])
    expect(run).toHaveBeenCalledTimes(1)
    await save(key, run)
    expect(run).toHaveBeenCalledTimes(2)
  })
})

describe('aviso sumado para comparar', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('dice si el navegador no lo pudo guardar', () => {
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => { throw new Error('lleno') } })
    expect(addUserComparable({ id: 'x' } as never)).toBe(false)
  })
})
