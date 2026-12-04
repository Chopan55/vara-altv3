import { beforeEach, describe, expect, it, vi } from 'vitest'

/** Ruta de invitación: quién puede usar la clave de servicio y qué topes tiene. */

type Profile = { role?: string; suspended_at?: string | null; deleted_at?: string | null } | null
let user: { id: string } | null
let profile: Profile
const invite = vi.fn()
const insert = vi.fn()

vi.mock('@/lib/supabase/server', () => ({
  isSupabaseConfigured: true,
  createClient: async () => ({
    auth: { getUser: async () => ({ data: { user } }) },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: profile }) }) }) }),
  }),
}))
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({ auth: { admin: { inviteUserByEmail: invite } }, from: () => ({ insert }) }),
}))

const req = (body: unknown) => new Request('https://vara.test/api/admin/cuentas/invitar', { method: 'POST', body: JSON.stringify(body) })
let n = 0
const mail = () => `persona${++n}@mail.test`

async function post(body: unknown) {
  const { POST } = await import('@/app/api/admin/cuentas/invitar/route')
  const res = await POST(req(body))
  return { status: res.status, body: await res.json() as { error?: string; ok?: boolean; message?: string } }
}

describe('POST /api/admin/cuentas/invitar', () => {
  beforeEach(() => {
    user = { id: `admin-${++n}` }
    profile = { role: 'ADMIN', suspended_at: null, deleted_at: null }
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://x.supabase.co'
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-key'
    invite.mockReset().mockResolvedValue({ data: { user: { id: 'nuevo' } }, error: null })
    insert.mockReset().mockResolvedValue({ error: null })
  })

  it('sin sesión: 401 y no usa la clave de servicio', async () => {
    user = null
    expect((await post({ email: mail() })).status).toBe(401)
    expect(invite).not.toHaveBeenCalled()
  })
  it('un cliente común: 403', async () => {
    profile = { role: 'CLIENT' }
    expect((await post({ email: mail() })).status).toBe(403)
    expect(invite).not.toHaveBeenCalled()
  })
  it('un admin suspendido o de baja con sesión viva: 403', async () => {
    profile = { role: 'ADMIN', suspended_at: '2026-12-01', deleted_at: null }
    expect((await post({ email: mail() })).status).toBe(403)
    profile = { role: 'ADMIN', suspended_at: null, deleted_at: '2026-12-01' }
    expect((await post({ email: mail() })).status).toBe(403)
    expect(invite).not.toHaveBeenCalled()
  })
  it('un mail inválido: 400', async () => {
    expect((await post({ email: 'no-es-un-mail' })).status).toBe(400)
  })
  it('sin la clave de servicio: NOT_READY con un mensaje claro', async () => {
    delete process.env.SUPABASE_SERVICE_ROLE_KEY
    const r = await post({ email: mail() })
    expect(r.status).toBe(503)
    expect(r.body.error).toBe('NOT_READY')
  })
  it('invita y deja la auditoría sin mail ni nombre', async () => {
    const r = await post({ email: mail(), full_name: 'Ana' })
    expect(r.body.ok).toBe(true)
    expect(invite).toHaveBeenCalledOnce()
    const row = insert.mock.calls[0][0] as Record<string, unknown>
    expect(row).toMatchObject({ action: 'account_invited', actor_role: 'ADMIN', metadata: {} })
    expect(JSON.stringify(row)).not.toContain('@')
  })
  it('un mail ya registrado: 409 sin mostrar el texto crudo', async () => {
    invite.mockResolvedValue({ data: { user: null }, error: { message: 'User already registered', status: 422 } })
    const r = await post({ email: mail() })
    expect(r.status).toBe(409)
    expect(r.body.message).toBe('Ya existe una cuenta con ese mail.')
  })
  it('el mismo mail no se invita más de 3 veces por hora', async () => {
    const e = mail()
    for (let i = 0; i < 3; i++) expect((await post({ email: e })).status).toBe(200)
    expect((await post({ email: e })).status).toBe(429)
  })
  it('un mismo admin no pasa de 30 invitaciones por hora', async () => {
    const results = []
    for (let i = 0; i < 31; i++) results.push((await post({ email: mail() })).status)
    expect(results.slice(0, 30).every(x => x === 200)).toBe(true)
    expect(results[30]).toBe(429)
  })
})
