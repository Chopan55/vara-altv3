import { describe, expect, it } from 'vitest'
import { profileProblem, sanitizeProfile } from '@/lib/profileEdit'

describe('Mi perfil: limpieza de lo que escribe la persona', () => {
  it('acomoda espacios y recorta el largo', () => {
    expect(sanitizeProfile({ fullName: '  Ana   María \n Pérez ', phone: ' +54 11 5555-1234 ' })).toEqual({ fullName: 'Ana María Pérez', phone: '+54 11 5555-1234' })
    expect(sanitizeProfile({ fullName: 'x'.repeat(200), phone: '1'.repeat(80) }).fullName).toHaveLength(80)
  })

  it('el teléfono solo conserva números y signos de teléfono', () => {
    expect(sanitizeProfile({ phone: 'tel: +54 (11) 5555-1234 <script>' }).phone).toBe('+54 (11) 5555-1234')
  })

  it('acepta cualquier cosa sin romperse y NO trae el rol', () => {
    for (const bad of [null, undefined, 3, 'x', [], { fullName: { a: 1 }, phone: [1] }]) {
      expect(sanitizeProfile(bad)).toEqual({ fullName: '', phone: '' })
    }
    expect(sanitizeProfile({ fullName: 'Ana', role: 'ADMIN' })).not.toHaveProperty('role')
  })
})

describe('Mi perfil: validación', () => {
  it('deja guardar nombre vacío o completo y teléfono vacío o razonable', () => {
    expect(profileProblem({ fullName: '', phone: '' })).toBeNull()
    expect(profileProblem({ fullName: 'Francisco Alonso-Hidalgo', phone: '+54 9 11 5555-1234' })).toBeNull()
  })

  it('avisa nombre sin letras o de una sola letra, y teléfono corto o largo', () => {
    expect(profileProblem({ fullName: '12345', phone: '' })).toMatch(/letras/)
    expect(profileProblem({ fullName: 'A', phone: '' })).toMatch(/nombre completo/)
    expect(profileProblem({ fullName: 'Ana', phone: '123' })).toMatch(/teléfono/)
    expect(profileProblem({ fullName: 'Ana', phone: '1'.repeat(20) })).toMatch(/teléfono/)
  })
})
