/**
 * «Mi perfil»: lo que la persona puede cambiar de sus datos. Lógica pura (sin red), compartida por la pantalla y los tests.
 * El rol NUNCA se edita desde acá: lo decide VARA.
 */

export interface ProfileForm { fullName: string; phone: string }

const clean = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : ''

export function sanitizeProfile(raw: unknown): ProfileForm {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  // El teléfono admite número, espacios, +, guiones y paréntesis.
  const phone = clean(r.phone, 24).replace(/[^\d+\-()\s]/g, '').trim()
  return { fullName: clean(r.fullName, 80), phone }
}

/** Devuelve el motivo por el que no se puede guardar, o null si está bien. */
export function profileProblem(f: ProfileForm): string | null {
  if (f.fullName && !/\p{L}/u.test(f.fullName)) return 'El nombre tiene que tener letras.'
  if (f.fullName.length === 1) return 'Escribí tu nombre completo.'
  if (f.phone) {
    const digits = f.phone.replace(/\D/g, '')
    if (digits.length < 8 || digits.length > 15) return 'El teléfono parece incompleto. Probá con el código de área.'
  }
  return null
}
