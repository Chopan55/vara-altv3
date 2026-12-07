import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { bumpSessionEpoch, forgetSessionUser, getSessionUser, SESSION_USER_TTL_MS } from '@/lib/supabase/sessionUser'

type Result = { data: { user: { id: string } | null }; error: null | { message: string } }

/** Cliente falso: cuenta cuántas veces se llamó a getUser (= pedidos a /auth/v1/user) y deja disparar eventos. */
function fakeClient(first: string | null = 'ana') {
  let current = first
  const listeners: Array<(event: string) => void> = []
  const getUser = vi.fn(async (): Promise<Result> => ({ data: { user: current ? { id: current } : null }, error: null }))
  return {
    getUser,
    client: { auth: { getUser, onAuthStateChange: (cb: (e: string) => void) => { listeners.push(cb); cb('INITIAL_SESSION'); return {} } } },
    emit: (event: string, next?: string | null) => { if (next !== undefined) current = next; listeners.forEach(l => l(event)) },
  }
}

beforeEach(() => { vi.stubGlobal('window', {}) })
afterEach(() => { vi.unstubAllGlobals() })

describe('una sola consulta de usuario por pantalla', () => {
  it('16 pedidos seguidos (como el Inicio) hacen UNA sola llamada a getUser', async () => {
    const { client, getUser } = fakeClient()
    const out = await Promise.all(Array.from({ length: 16 }, () => getSessionUser(client)))
    expect(out.every(r => r.data.user?.id === 'ana')).toBe(true)
    await getSessionUser(client)
    expect(getUser).toHaveBeenCalledTimes(1)
  })

  it('cerrar sesión: el próximo pedido ya no devuelve a la persona anterior', async () => {
    const { client, getUser, emit } = fakeClient('ana')
    expect((await getSessionUser(client)).data.user?.id).toBe('ana')
    emit('SIGNED_OUT', null)
    expect((await getSessionUser(client)).data.user).toBeNull()
    expect(getUser).toHaveBeenCalledTimes(2)
  })

  it('cambio de cuenta: entra otra persona y se la ve enseguida', async () => {
    const { client, emit } = fakeClient('ana')
    await getSessionUser(client)
    emit('SIGNED_IN', 'beto')
    expect((await getSessionUser(client)).data.user?.id).toBe('beto')
  })

  it('USER_UPDATED también renueva; INITIAL_SESSION no borra lo ya guardado', async () => {
    const { client, getUser, emit } = fakeClient('ana')
    await getSessionUser(client)
    emit('INITIAL_SESSION')
    await getSessionUser(client)
    expect(getUser).toHaveBeenCalledTimes(1)
    emit('USER_UPDATED')
    await getSessionUser(client)
    expect(getUser).toHaveBeenCalledTimes(2)
  })

  it('forgetSessionUser (al salir) renueva sin esperar el evento', async () => {
    const { client, getUser } = fakeClient()
    await getSessionUser(client)
    forgetSessionUser(client)
    await getSessionUser(client)
    expect(getUser).toHaveBeenCalledTimes(2)
  })

  it('la copia vence sola pasado el tope de tiempo', async () => {
    const { client, getUser } = fakeClient()
    await getSessionUser(client, 1_000)
    await getSessionUser(client, 1_000 + SESSION_USER_TTL_MS - 1)
    expect(getUser).toHaveBeenCalledTimes(1)
    await getSessionUser(client, 1_000 + SESSION_USER_TTL_MS)
    expect(getUser).toHaveBeenCalledTimes(2)
  })

  it('al volver a la pestaña se renueva (cambio hecho en otra pestaña o sesión revocada)', async () => {
    const { client, getUser } = fakeClient()
    await getSessionUser(client)
    bumpSessionEpoch()
    await getSessionUser(client)
    expect(getUser).toHaveBeenCalledTimes(2)
  })

  it('un error no se guarda: el siguiente pedido reintenta', async () => {
    const { client, getUser } = fakeClient()
    getUser.mockResolvedValueOnce({ data: { user: null }, error: { message: 'red caída' } })
    expect((await getSessionUser(client)).error).not.toBeNull()
    expect((await getSessionUser(client)).data.user?.id).toBe('ana')
    getUser.mockRejectedValueOnce(new Error('timeout'))
    forgetSessionUser(client)
    await expect(getSessionUser(client)).rejects.toThrow('timeout')
    expect((await getSessionUser(client)).data.user?.id).toBe('ana')
  })

  it('cada cliente tiene su propia copia', async () => {
    const a = fakeClient('ana'); const b = fakeClient('beto')
    expect((await getSessionUser(a.client)).data.user?.id).toBe('ana')
    expect((await getSessionUser(b.client)).data.user?.id).toBe('beto')
  })

  it('en el servidor no guarda nada: cada pedido va directo (nunca repite a otra persona)', async () => {
    vi.unstubAllGlobals() // sin `window`
    const { client, getUser } = fakeClient()
    await getSessionUser(client); await getSessionUser(client)
    expect(getUser).toHaveBeenCalledTimes(2)
  })

  it('funciona con un cliente sin onAuthStateChange (dobles de prueba)', async () => {
    const getUser = vi.fn(async () => ({ data: { user: { id: 'x' } } }))
    const out = await getSessionUser({ auth: { getUser } })
    expect(out.data.user.id).toBe('x')
  })
})
