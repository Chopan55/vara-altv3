import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { isPublicPath } from '@/lib/auth/routeAccess'
import robots from '@/app/robots'
import sitemap from '@/app/sitemap'
import { NAMED_BOTS, ROBOTS_DISALLOW, SITEMAP_ENTRIES } from '@/lib/site'

describe('archivos para buscadores e IA', () => {
  it('robots, sitemap, llms.txt, íconos e imágenes para compartir no pasan por el login', () => {
    for (const path of ['/robots.txt', '/sitemap.xml', '/llms.txt', '/manifest.webmanifest', '/favicon.ico', '/icon.svg', '/icon', '/apple-icon.png', '/opengraph-image', '/twitter-image', '/compartido/opengraph-image', '/marketing/analizar.webp', '/vara/avatar.png', '/manual/Manual_VARA.pdf']) {
      expect(isPublicPath(path), path).toBe(true)
    }
  })

  it('una ruta privada no se abre por terminar en .png ni por llamarse opengraph-image', () => {
    for (const path of ['/propiedades/123/foto.png', '/operacion/abc/opengraph-image', '/dashboard/opengraph-image', '/propiedades/x.xml']) {
      expect(isPublicPath(path), path).toBe(false)
    }
  })

  it('todas las páginas del sitemap son públicas, sin parámetros ni entradas', () => {
    for (const { path } of SITEMAP_ENTRIES) {
      expect(isPublicPath(path), path).toBe(true)
      expect(path).not.toContain('?')
      expect(['/login', '/partner/entrar', '/admin/entrar', '/onboarding']).not.toContain(path)
    }
    const urls = sitemap().map(e => e.url)
    expect(urls[0]).toBe('https://itsvara.com')
    expect(urls.every(u => u.startsWith('https://itsvara.com'))).toBe(true)
  })

  it('robots deja entrar a los bots de IA a lo público y cierra lo privado para todos', () => {
    const r = robots()
    const rules = Array.isArray(r.rules) ? r.rules : [r.rules]
    expect(r.sitemap).toBe('https://itsvara.com/sitemap.xml')
    for (const bot of ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended', 'Googlebot', 'Bingbot']) {
      expect(NAMED_BOTS).toContain(bot)
    }
    for (const rule of rules) {
      expect(rule.allow).toBe('/')
      expect(rule.disallow).toEqual(ROBOTS_DISALLOW)
    }
    // Ninguna página pública del sitemap queda bloqueada.
    for (const { path } of SITEMAP_ENTRIES) {
      if (path === '/') continue
      expect(ROBOTS_DISALLOW.some(d => path.startsWith(d)), path).toBe(false)
    }
    for (const priv of ['/api/', '/login', '/dashboard', '/partner', '/operacion']) expect(ROBOTS_DISALLOW).toContain(priv)
  })

  it('llms.txt existe y no promete lo que VARA no hace', () => {
    const txt = readFileSync('public/llms.txt', 'utf8')
    expect(txt).toMatch(/^# VARA/)
    expect(txt).toContain('No es una inmobiliaria')
    expect(txt).toContain('No reemplaza al escribano')
    expect(txt).toContain('Argentina y México')
  })
})
