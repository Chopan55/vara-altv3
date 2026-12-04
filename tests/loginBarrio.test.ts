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

  it('incluye a Llavecita y ventanas que titilan', () => {
    expect(html).toContain('vara-wobble')
    expect(html).toContain('vara-twinkle')
  })

  it('no captura clics', () => {
    expect(html).toContain('pointer-events-none')
  })
})
