import { beforeEach, describe, expect, it, vi } from 'vitest'
import { deleteOperationAnywhere, OPERATIONS_KEY } from '@/lib/userOperations'
import type { StoredOperation } from '@/lib/userOperations'

const fake = vi.hoisted(() => ({
  getSession: vi.fn(),
  remove: vi.fn(),
}))
vi.mock('@/lib/supabase/client', () => ({ tryCreateClient: () => ({ auth: { getSession: fake.getSession } }) }))
vi.mock('@/lib/supabase/operations', () => ({ removeOperationRemote: fake.remove }))
vi.mock('@/lib/userProperties', () => ({
  hasPendingPromotedLinks: vi.fn(), isPendingGuestProperty: vi.fn(), linkPromotedProperties: vi.fn(),
  mapPropertyId: vi.fn(), runPropertyMigration: vi.fn(), sweepPromotedLinks: vi.fn(),
}))

const a: StoredOperation = { id: 'op-a', type: 'BUY', title: 'A', status: 'ACTIVE', province: 'Buenos Aires', provinceCode: 'BA', city: '', progress: 0, createdAt: 1 }
const b: StoredOperation = { ...a, id: 'op-b', title: 'B' }

beforeEach(() => {
  const storage = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  })
  localStorage.setItem(OPERATIONS_KEY, JSON.stringify([a, b]))
  localStorage.setItem('vara_operation_id', a.id)
  localStorage.setItem('vara_op_tasks_' + a.id, '{"x":"DONE"}')
  localStorage.setItem('vara_op_tasks_' + b.id, '{"y":"DONE"}')
  localStorage.setItem('vara_buy_tasks_' + a.id, 'buy-a')
  localStorage.setItem('vara_sell_tasks_' + b.id, 'sell-b')
  localStorage.setItem('vara_properties', 'independent')
  fake.getSession.mockReset().mockResolvedValue({ data: { session: { user: { id: 'test' } } }, error: null })
  fake.remove.mockReset().mockResolvedValue(true)
})

function expectPreserved() {
  expect(JSON.parse(localStorage.getItem(OPERATIONS_KEY)!)).toEqual([a, b])
  expect(localStorage.getItem('vara_operation_id')).toBe(a.id)
  expect(localStorage.getItem('vara_op_tasks_' + a.id)).toBe('{"x":"DONE"}')
  expect(localStorage.getItem('vara_buy_tasks_' + a.id)).toBe('buy-a')
}

describe('eliminación confirmada de una operación', () => {
  it('espera la confirmación y conserva otra operación, sus tareas y propiedades', async () => {
    let release!: (value: boolean) => void
    fake.remove.mockImplementation(() => new Promise<boolean>(resolve => { release = resolve }))
    const result = deleteOperationAnywhere(a.id)
    await vi.waitFor(() => expect(fake.remove).toHaveBeenCalledWith(a.id))
    expectPreserved()
    release(true)
    expect(await result).toEqual([a.id])
    expect(JSON.parse(localStorage.getItem(OPERATIONS_KEY)!)).toEqual([b])
    expect(localStorage.getItem('vara_operation_id')).toBeNull()
    expect(localStorage.getItem('vara_op_tasks_' + a.id)).toBeNull()
    expect(localStorage.getItem('vara_op_tasks_' + b.id)).toBe('{"y":"DONE"}')
    expect(localStorage.getItem('vara_buy_tasks_' + a.id)).toBeNull()
    expect(localStorage.getItem('vara_sell_tasks_' + b.id)).toBe('sell-b')
    expect(localStorage.getItem('vara_properties')).toBe('independent')
  })

  it('no borra localmente si RLS, cero filas u otro fallo devuelve false', async () => {
    fake.remove.mockResolvedValue(false)
    await expect(deleteOperationAnywhere(a.id)).rejects.toThrow()
    expectPreserved()
  })

  it('conserva local y selección ante error de red', async () => {
    fake.remove.mockRejectedValue(new Error('offline'))
    await expect(deleteOperationAnywhere(a.id)).rejects.toThrow('offline')
    expectPreserved()
  })

  it('no confunde un error de sesión con el modo invitado', async () => {
    fake.getSession.mockResolvedValue({ data: { session: null }, error: new Error('auth') })
    await expect(deleteOperationAnywhere(a.id)).rejects.toThrow('auth')
    expectPreserved()
    expect(fake.remove).not.toHaveBeenCalled()
  })

  it('sin sesión permite borrar solo una operación local de invitado', async () => {
    fake.getSession.mockResolvedValue({ data: { session: null }, error: null })
    await expect(deleteOperationAnywhere('remote-only')).rejects.toThrow()
    expectPreserved()
    await deleteOperationAnywhere(a.id)
    expect(JSON.parse(localStorage.getItem(OPERATIONS_KEY)!)).toEqual([b])
    expect(fake.remove).not.toHaveBeenCalled()
  })

  it('limpia una operación que solo existe en la cuenta después del éxito', async () => {
    localStorage.setItem(OPERATIONS_KEY, '[]')
    await deleteOperationAnywhere(a.id)
    expect(fake.remove).toHaveBeenCalledWith(a.id)
    expect(localStorage.getItem('vara_op_tasks_' + a.id)).toBeNull()
    expect(localStorage.getItem('vara_operation_id')).toBeNull()
    expect(JSON.parse(localStorage.getItem(OPERATIONS_KEY)!)).toEqual([])
  })

  it('usa el id remoto de una migración pendiente y no elimina si falta confirmación', async () => {
    localStorage.setItem('vara_ops_idmap', JSON.stringify({ [a.id]: 'remote-a' }))
    fake.remove.mockResolvedValue(false)
    await expect(deleteOperationAnywhere(a.id)).rejects.toThrow()
    expect(fake.remove).toHaveBeenCalledWith('remote-a')
    expectPreserved()
    expect(localStorage.getItem('vara_ops_idmap')).toContain('remote-a')
  })
})
