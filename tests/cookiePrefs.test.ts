import { describe, expect, it } from 'vitest'
import { parseCookiePrefs } from '@/lib/cookiePrefs'
import { FOOTER_LINKS, footerHidden } from '@/components/layout/SiteFooter'
import { isPublicPath } from '@/lib/auth/routeAccess'

describe('preferencias de cookies', () => {
  it('sin elección guardada mide (como hasta ahora) y marca que no eligió', () => {
    expect(parseCookiePrefs(null)).toEqual({ measure: true, decided: false })
  })
  it('respeta la elección de apagar la medición', () => {
    expect(parseCookiePrefs('{"measure":false,"v":1}')).toEqual({ measure: false, decided: true })
    expect(parseCookiePrefs('{"measure":true}')).toEqual({ measure: true, decided: true })
  })
  it('un valor roto no apaga ni rompe nada', () => {
    expect(parseCookiePrefs('{{no es json')).toEqual({ measure: true, decided: false })
  })
})

describe('pie de página', () => {
  it('las cinco políticas, las preguntas frecuentes y las guías existen como rutas públicas', () => {
    expect(FOOTER_LINKS).toHaveLength(9)
    for (const l of FOOTER_LINKS) expect(isPublicPath(l.href), l.href).toBe(true)
  })
  it('no aparece en pantallas de pantalla completa', () => {
    expect(footerHidden('/visit/ABC123')).toBe(true)
    expect(footerHidden('/')).toBe(false)
    expect(footerHidden('/dashboard')).toBe(false)
  })
})
