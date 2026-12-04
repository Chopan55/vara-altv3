import { describe, expect, it } from 'vitest'
import { mapError } from '@/lib/supabase/adminAccounts'
import { delta } from '@/components/admin/charts'

describe('mapError', () => {
  it('traduce el rechazo de la base a FORBIDDEN', () => {
    expect(mapError({ code: '42501', message: 'forbidden' }).error).toBe('FORBIDDEN')
    expect(mapError({ message: 'forbidden' }).error).toBe('FORBIDDEN')
  })
  it('avisa que falta la migración cuando la función no existe', () => {
    expect(mapError({ code: 'PGRST202', message: 'x' }).error).toBe('NOT_READY')
    expect(mapError({ code: '42883', message: 'x' }).error).toBe('NOT_READY')
  })
  it('deja pasar el motivo de una validación propia (22023)', () => {
    const r = mapError({ code: '22023', message: 'No podés suspenderte a vos mismo' })
    expect(r.error).toBe('INVALID')
    expect(r.message).toContain('suspenderte')
  })
  it('no le muestra al operador mensajes crudos de la base', () => {
    const raw = 'new row for relation "account_billing" violates check constraint'
    expect(mapError({ code: '23514', message: raw }).message).not.toContain('account_billing')
    const f = mapError({ code: '500', message: 'connection to server at 10.0.0.5 failed' })
    expect(f.error).toBe('FAILED')
    expect(f.message).not.toContain('10.0.0.5')
  })
})

describe('delta', () => {
  it('compara la segunda mitad con la primera', () => {
    expect(delta([1, 1, 2, 2])).toBe(100)
    expect(delta([2, 2, 1, 1])).toBe(-50)
  })
  it('sin base de comparación no inventa un porcentaje', () => {
    expect(delta([0, 0, 3, 3])).toBeNull()
    expect(delta([0, 0, 0, 0])).toBe(0)
    expect(delta([1, 2])).toBeNull()
  })
})
