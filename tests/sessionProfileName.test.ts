import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => {
  const state = { name: 'Ana' as string | null, user: { id: 'u1', user_metadata: {} } as { id: string; user_metadata: Record<string, unknown> } | null }
  const listeners: Array<(e: string) => void> = []
  const profileQuery = vi.fn(async () => ({ data: { full_name: state.name } }))
  const getUser = vi.fn(async () => ({ data: { user: state.user }, error: null }))
  const client = {
    auth: { getUser, onAuthStateChange: (cb: (e: string) => void) => { listeners.push(cb); return {} } },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: profileQuery }) }) }),
  }
  return { state, listeners, profileQuery, getUser, client }
})

vi.mock('@/lib/supabase/client', () => ({ tryCreateClient: () => h.client, isSupabaseConfigured: true }))

import { fetchProfileName } from '@/lib/supabase/operations'

beforeEach(() => { vi.stubGlobal('window', {}); h.state.name = 'Ana'; h.state.user = { id: 'u1', user_metadata: {} } })
afterEach(() => { vi.unstubAllGlobals(); h.listeners.forEach(l => l('SIGNED_OUT')); h.profileQuery.mockClear(); h.getUser.mockClear() })

describe('el nombre del perfil se pide una sola vez por pantalla', () => {
  it('12 componentes piden el nombre a la vez → 1 consulta a profiles y 1 a /auth/v1/user', async () => {
    const names = await Promise.all(Array.from({ length: 12 }, () => fetchProfileName()))
    expect(new Set(names)).toEqual(new Set(['Ana']))
    expect(h.profileQuery).toHaveBeenCalledTimes(1)
    expect(h.getUser).toHaveBeenCalledTimes(1)
  })

  it('al cambiar de cuenta devuelve el nombre de la nueva, no el de la anterior', async () => {
    expect(await fetchProfileName()).toBe('Ana')
    h.state.name = 'Beto'; h.state.user = { id: 'u2', user_metadata: {} }
    h.listeners.forEach(l => l('SIGNED_IN'))
    expect(await fetchProfileName()).toBe('Beto')
  })

  it('al cerrar sesión no devuelve el nombre anterior', async () => {
    expect(await fetchProfileName()).toBe('Ana')
    h.state.user = null
    h.listeners.forEach(l => l('SIGNED_OUT'))
    expect(await fetchProfileName()).toBeNull()
  })
})
