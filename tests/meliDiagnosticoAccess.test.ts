import { beforeEach, describe, expect, it, vi } from 'vitest'

/** /api/meli/diagnostico: solo un admin activo puede usarlo (antes respondía a cualquiera). */

type Profile = { role?: string; suspended_at?: string | null; deleted_at?: string | null } | null
let user: { id: string } | null
let profile: Profile
const fetchSpy = vi.fn()

vi.mock('@/lib/supabase/server', () => ({
  isSupabaseConfigured: true,
  createClient: async () => ({
    auth: { getUser: async () => ({ data: { user } }) },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: profile }) }) }) }),
  }),
}))

let n = 0
async function get() {
  const { GET } = await import('@/app/api/meli/diagnostico/route')
  // IP distinta por pedido para no chocar con el tope por IP.
  const req = new Request('https://vara.test/api/meli/diagnostico', { headers: { 'x-forwarded-for': `10.0.0.${++n}` } })
  const res = await GET(req)
  return { status: res.status, body: await res.json() as Record<string, unknown> }
}

describe('GET /api/meli/diagnostico', () => {
  beforeEach(() => {
    user = { id: 'admin-1' }
    profile = { role: 'ADMIN', suspended_at: null, deleted_at: null }
    delete process.env.MELI_CLIENT_ID
    delete process.env.MELI_CLIENT_SECRET
    fetchSpy.mockReset()
    vi.stubGlobal('fetch', fetchSpy)
  })

  it('sin sesión: 401 y no dice nada de las credenciales', async () => {
    user = null
    const r = await get()
    expect(r.status).toBe(401)
    expect(r.body.credenciales).toBeUndefined()
    expect(fetchSpy).not.toHaveBeenCalled()
  })
  it('una cuenta común: 403', async () => {
    profile = { role: 'CLIENT' }
    expect((await get()).status).toBe(403)
    expect(fetchSpy).not.toHaveBeenCalled()
  })
  it('un admin suspendido: 403', async () => {
    profile = { role: 'ADMIN', suspended_at: '2026-12-01', deleted_at: null }
    expect((await get()).status).toBe(403)
  })
  it('un admin activo: 200 con el diagnóstico', async () => {
    const r = await get()
    expect(r.status).toBe(200)
    expect(r.body.credenciales).toBe('faltan')
  })
})
