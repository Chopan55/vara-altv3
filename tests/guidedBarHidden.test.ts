import { describe, expect, it } from 'vitest'
import { guidedBarHidden } from '@/lib/onboarding/spotlight'

describe('la barra del recorrido guiado no tapa las pantallas de entrada', () => {
  it('se oculta en la portada y en el login, el alta, las invitaciones y recuperar clave', () => {
    for (const p of ['/', '/login', '/auth/nueva-clave', '/onboarding', '/empezar', '/invitacion/abc123', '/beta/canjear', '/beta/CODIGO', '/partner', '/partner/entrar', '/partner/onboarding', '/vara-visit/postular']) {
      expect(guidedBarHidden(p), p).toBe(true)
    }
  })

  it('se sigue mostrando dentro de la plataforma, también en rutas que solo empiezan parecido', () => {
    for (const p of ['/dashboard', '/mi-situacion', '/propiedades', '/operacion/123', '/loginx', '/betaversion', '/onboarding-nuevo', '/vara-visit', '/vara-visit/solicitar', '/partners-info']) {
      expect(guidedBarHidden(p), p).toBe(false)
    }
  })
})
