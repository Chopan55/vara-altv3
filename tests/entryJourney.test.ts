/**
 * Entry journey: Home → Entrar → /login → /dashboard · Home sin accesos a /onboarding ·
 * /login con sesión redirige · el login de Visit Partners no se rompe.
 */
import { existsSync, readFileSync } from 'node:fs'
import { createElement, isValidElement, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const redirectMock = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`)
})
const getUserMock = vi.fn()

vi.mock('next/navigation', () => ({
  redirect: (url: string) => redirectMock(url),
  useRouter: () => ({ push: () => {}, replace: () => {}, refresh: () => {} }),
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock('@/lib/supabase/server', () => ({ getCurrentUser: () => getUserMock() }))

// La home real, sin sus secciones pesadas: lo que se prueba son los enlaces del header y del hero.
vi.mock('@/components/home/HeroInteractive', () => ({ HeroInteractive: () => null }))
vi.mock('@/components/home/ContactForm', () => ({ ContactForm: () => null }))
vi.mock('@/components/home/FaqAssistant', () => ({ FaqAssistant: () => null }))
vi.mock('@/components/ui/ProductFrame', () => ({ ProductFrame: () => null }))
vi.mock('@/components/home/HomeSections', () => {
  const none = () => null
  return {
    ParadigmSection: none, BenefitsSection: none, AnalyzeSection: none, CompareSection: none, OperationSection: none,
    NegotiateSection: none, VisitSection: none, JourneySection: none, AiSection: none, ProductsSection: none, TrustSection: none,
  }
})

import LandingPage from '@/app/page'
import LoginPage from '@/app/login/page'
import PartnerEntryPage from '@/app/partner/entrar/page'
import { AuthScreen } from '@/components/auth/AuthScreen'
import { loginRedirect, postLoginTarget, safeNext } from '@/lib/auth/entryJourney'

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

/** Enlaces de un HTML: texto visible → href. */
function linksOf(html: string) {
  const links: { text: string; href: string }[] = []
  for (const m of html.matchAll(/<a\b[^>]*?href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
    links.push({ href: m[1], text: m[2].replace(/<[^>]+>/g, '').trim() })
  }
  return links
}

/** Enlaces de la home: texto visible → href. */
function homeLinks() {
  return linksOf(renderToStaticMarkup(createElement(LandingPage)))
}

/** Las secciones reales (el resto de este archivo las reemplaza por un doble para probar solo header y hero). */
async function productLinks() {
  const actual = await vi.importActual<typeof import('@/components/home/HomeSections')>('@/components/home/HomeSections')
  return linksOf(renderToStaticMarkup(createElement(actual.ProductsSection)))
}

describe('home pública: el único acceso de clientes es Entrar → /login', () => {
  it('el "Entrar" de la portada va a /login (único acceso de clientes)', () => {
    const entrar = homeLinks().filter(l => /^Entrar/.test(l.text))
    expect(entrar).toEqual([{ text: 'Entrar', href: '/login' }])
  })

  it('el header tiene un "Entrar" visible (no se esconde en el celular)', () => {
    const html = renderToStaticMarkup(createElement(LandingPage))
    const header = html.split('</header>')[0]
    expect(linksOf(header).filter(l => l.text === 'Entrar')).toEqual([{ text: 'Entrar', href: '/login' }])
    expect(header).not.toMatch(/hidden[^"]*sm:inline/)
  })

  it('la portada no enlaza a /onboarding (ni con intent)', async () => {
    expect(homeLinks().some(l => l.href.includes('/onboarding'))).toBe(false)
    expect((await productLinks()).some(l => l.href.includes('/onboarding'))).toBe(false)
    expect(renderToStaticMarkup(createElement(LandingPage))).not.toContain('onboarding')
    // las secciones reales tampoco lo mencionan
    expect(read('src/components/home/HomeSections.tsx')).not.toContain('/onboarding')
    expect(read('src/app/page.tsx')).not.toContain('/onboarding')
  })

  it('no hay CTAs "Empezar"', async () => {
    expect(homeLinks().filter(l => /^Empezar/i.test(l.text))).toEqual([])
    expect((await productLinks()).filter(l => /^Empezar/i.test(l.text))).toEqual([])
    expect(read('src/app/page.tsx')).not.toMatch(/>\s*Empezar\b/)
  })

  it('VARA Comprar y VARA Vender muestran "Entrar a VARA" → /login; VARA Visit no cambia', async () => {
    const links = await productLinks()
    expect(links.filter(l => l.text === 'Entrar a VARA')).toEqual([
      { text: 'Entrar a VARA', href: '/login' },
      { text: 'Entrar a VARA', href: '/login' },
    ])
    expect(links.find(l => l.text === 'Ver cómo funciona')?.href).toBe('/vara-visit')
  })

  it('«Cómo mide» navega a una ancla de la propia portada que existe', () => {
    const html = renderToStaticMarkup(createElement(LandingPage))
    expect(homeLinks().find(l => l.text === 'Cómo mide')?.href).toBe('#como')
    expect(html).toContain('id="como"')
  })

  it('el gancho de la portada es pegar el link del aviso (medición gratis, sin cuenta)', () => {
    const html = renderToStaticMarkup(createElement(LandingPage))
    expect(html).toContain('id="portada-link"')
    expect(html).toContain('Medir aviso')
    expect(html).toContain('Gratis, sin cuenta y sin comisión')
    expect(read('src/components/portada/HeroForm.tsx')).toMatch(/router\.push\(`\/analizar\?url=/)
  })

  it('la ruta /onboarding sigue existiendo: solo dejó de ser un acceso de la portada', () => {
    expect(existsSync(new URL('../src/app/onboarding/page.tsx', import.meta.url))).toBe(true)
  })
})

describe('/login', () => {
  beforeEach(() => {
    redirectMock.mockClear()
    getUserMock.mockReset()
  })
  const render = (next?: string | string[]) => LoginPage({ searchParams: Promise.resolve(next === undefined ? {} : { next }) })

  it('con sesión válida redirige a /dashboard y no muestra el formulario', async () => {
    getUserMock.mockResolvedValue({ id: 'u1' })
    await expect(render()).rejects.toThrow('NEXT_REDIRECT:/dashboard')
    expect(redirectMock).toHaveBeenCalledWith('/dashboard')
  })

  it('con sesión y un next interno seguro, va ahí', async () => {
    getUserMock.mockResolvedValue({ id: 'u1' })
    await expect(render('/operacion/abc?tab=docs')).rejects.toThrow('NEXT_REDIRECT:/operacion/abc?tab=docs')
    await expect(render(['/comparar', '/otro'])).rejects.toThrow('NEXT_REDIRECT:/comparar')
  })

  it('con sesión, un next externo o que vuelve al login se ignora (sin open redirect ni loop)', async () => {
    getUserMock.mockResolvedValue({ id: 'u1' })
    for (const bad of ['https://evil.com', '//evil.com', '/\\evil.com', '/login', '/login?next=/dashboard', '/partner/entrar']) {
      redirectMock.mockClear()
      await expect(render(bad)).rejects.toThrow('NEXT_REDIRECT:/dashboard')
    }
  })

  it('sin sesión muestra el login de cliente (login / signup / reset) y no redirige', async () => {
    getUserMock.mockResolvedValue(null)
    const el = (await render()) as ReactElement<{ audience: string }>
    expect(isValidElement(el)).toBe(true)
    expect(el.type).toBe(AuthScreen)
    expect(el.props.audience).toBe('client')
    expect(redirectMock).not.toHaveBeenCalled()
  })

  it('si no se puede verificar la sesión (Supabase sin configurar) también muestra el login', async () => {
    getUserMock.mockResolvedValue(null)
    expect(((await render()) as ReactElement).type).toBe(AuthScreen)
  })
})

describe('login de Visit Partners', () => {
  it('sigue siendo su propia puerta: AuthScreen audience partner, sin chequeo de sesión ni redirect', () => {
    redirectMock.mockClear()
    getUserMock.mockClear()
    const el = PartnerEntryPage() as ReactElement<{ audience: string }>
    expect(el.type).toBe(AuthScreen)
    expect(el.props.audience).toBe('partner')
    expect(getUserMock).not.toHaveBeenCalled()
    expect(redirectMock).not.toHaveBeenCalled()
  })

  it('el partner termina en /partner y el cliente en /dashboard', () => {
    expect(postLoginTarget('partner', null)).toBe('/partner')
    expect(postLoginTarget('client', null)).toBe('/dashboard')
    expect(postLoginTarget('partner', '/partner/visitas')).toBe('/partner/visitas')
    expect(postLoginTarget('partner', '/partner/entrar')).toBe('/partner')
  })

  it('la home sigue enlazando a Visit Partners', () => {
    expect(homeLinks().some(l => l.href === '/partner/entrar')).toBe(true)
  })
})

describe('reglas puras del journey', () => {
  it('safeNext solo acepta rutas internas que no sean pantallas de login', () => {
    expect(safeNext('/dashboard')).toBe('/dashboard')
    expect(safeNext('/operacion/1#docs')).toBe('/operacion/1#docs')
    expect(safeNext(null)).toBe('/dashboard')
    expect(safeNext('', '/x')).toBe('/x')
    expect(safeNext('dashboard')).toBe('/dashboard')
    expect(safeNext('/login/')).toBe('/dashboard')
  })

  it('loginRedirect: redirige solo con sesión', () => {
    expect(loginRedirect(false, '/comparar')).toBeNull()
    expect(loginRedirect(true, undefined)).toBe('/dashboard')
    expect(loginRedirect(true, '/comparar')).toBe('/comparar')
  })
})

describe('/empezar sigue siendo experimental', () => {
  it('se mantiene detrás del flag conversationalEntry y no es el destino por defecto del login', () => {
    expect(read('src/app/empezar/page.tsx')).toContain("isEnabled('conversationalEntry')")
    expect(read('src/components/auth/AuthScreen.tsx')).not.toMatch(/conversationalEntry|'\/empezar'/)
    expect(read('src/app/page.tsx')).not.toMatch(/href="\/empezar|href="#empezar/)
  })
})
