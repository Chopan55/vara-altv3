import { describe, expect, it } from 'vitest'
import { candidatesProvider } from '@/lib/analysis/providers'
import { latestRun } from '@/lib/analysis/latestRun'
import { createReadCache } from '@/lib/scrape/readCache'

describe('solo publica el último cálculo', () => {
  it('uno viejo que termina tarde no pisa al nuevo', () => {
    const next = latestRun()
    const viejo = next(), nuevo = next()
    expect(viejo()).toBe(false)
    expect(nuevo()).toBe(true)
  })
})

describe('las propiedades guardadas no frenan la primera pantalla', () => {
  it('el proveedor acepta la carga en curso y la espera recién al comparar', async () => {
    let done: (v: []) => void = () => {}
    const provider = candidatesProvider(new Promise<[]>(r => { done = r }))
    const out = provider.fetch({} as never)
    done([])
    expect(await out).toEqual([])
  })
})

describe('aviso ya leído', () => {
  it('se sirve de memoria hasta que vence y no crece sin límite', () => {
    const cache = createReadCache<string>(1000, 2)
    cache.set('a', 'A', 0)
    expect(cache.get('a', 500)).toBe('A')
    expect(cache.get('a', 1500)).toBeUndefined()
    cache.set('a', 'A', 0); cache.set('b', 'B', 0); cache.set('c', 'C', 0)
    expect(cache.get('a', 1)).toBeUndefined()
    expect(cache.get('c', 1)).toBe('C')
  })
})
