import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => { vi.resetModules(); vi.doUnmock('@/lib/flags'); vi.unstubAllEnvs() })

describe('newOperationHref', () => {
  it('con el interruptor apagado (por defecto) lleva al alta que funciona', async () => {
    const { newOperationHref } = await import('@/lib/newOperation')
    expect(newOperationHref()).toBe('/onboarding')
  })

  it('con conversationalEntry encendido lleva a /empezar', async () => {
    vi.stubEnv('NEXT_PUBLIC_FLAGS', 'conversationalEntry')
    vi.resetModules()
    const { newOperationHref } = await import('@/lib/newOperation')
    expect(newOperationHref()).toBe('/empezar?nuevo=1')
  })
})

describe('las pantallas de venta no apuntan a la pantalla apagada', () => {
  it.each(['preparar-venta', 'precio-venta', 'interesados'])('%s usa newOperationHref', async name => {
    const { readFileSync } = await import('node:fs')
    const src = readFileSync(`src/app/${name}/page.tsx`, 'utf8')
    expect(src).toContain('newOperationHref()')
    expect(src).not.toContain('/empezar?nuevo=1')
  })
})
