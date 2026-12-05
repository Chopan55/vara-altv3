import { describe, expect, it } from 'vitest'
import { ADMIN_HOME, ADMIN_LOGIN_PATH, adminNext } from '@/lib/auth/adminAccess'
import { isPublicPath } from '@/lib/auth/routeAccess'
import { safeNext } from '@/lib/auth/entryJourney'

describe('ingreso propio del admin', () => {
  it('la pantalla de entrada es pública y el resto de /admin no', () => {
    expect(isPublicPath(ADMIN_LOGIN_PATH)).toBe(true)
    expect(isPublicPath('/admin')).toBe(false)
    expect(isPublicPath('/admin/cuentas')).toBe(false)
  })
  it('después de entrar solo vuelve a rutas de /admin', () => {
    expect(adminNext('/admin/cuentas')).toBe('/admin/cuentas')
    expect(adminNext('/admin/cuentas?x=1')).toBe('/admin/cuentas?x=1')
    expect(adminNext('/admin')).toBe('/admin')
  })
  it('rechaza destinos ajenos, dobles barras, barra invertida y la propia entrada', () => {
    for (const bad of [null, undefined, '', 'https://evil.com', '//evil.com', '/\\evil', '/dashboard', '/administrador', '/admin/entrar', '/admin/entrar?next=/admin']) {
      expect(adminNext(bad as string | null | undefined)).toBe(ADMIN_HOME)
    }
  })
  it('el login de clientes nunca manda a la entrada del admin como destino', () => {
    expect(safeNext('/admin/entrar')).toBe('/dashboard')
  })
})
