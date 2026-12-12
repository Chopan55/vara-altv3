import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { LoginBarrio } from '@/components/auth/LoginBarrio'

describe('LoginBarrio (ilustración del login)', () => {
  const html = renderToStaticMarkup(createElement(LoginBarrio))

  it('es solo decoración: oculta para lectores de pantalla y sin texto', () => {
    expect(html).toContain('aria-hidden="true"')
    expect(html).toContain('data-testid="login-barrio"')
    expect(html.replace(/<[^>]*>/g, '').trim()).toBe('')
  })

  it('incluye a Faro y ventanas que titilan', () => {
    expect(html).toContain('data-faro-state="idle"')
    expect(html).toContain('faro-motion')
    expect(html).toContain('/vara/faro/faro.svg')
    expect(html).toContain('vara-twinkle')
  })

  it('no captura clics', () => {
    expect(html).toContain('pointer-events-none')
  })
})
