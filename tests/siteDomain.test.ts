import { describe, expect, it } from 'vitest'
import { legacyRedirectTarget, SITE_URL, SITEMAP_PATHS } from '@/lib/site'
import robots from '@/app/robots'
import sitemap from '@/app/sitemap'
import { isPublicPath } from '@/lib/auth/routeAccess'

/** Dominio oficial itsvara.com: redirección de las direcciones viejas, robots y sitemap. */
describe('dirección oficial', () => {
  it('vara-ar.vercel.app redirige a itsvara.com con la misma ruta y parámetros', () => {
    expect(legacyRedirectTarget('vara-ar.vercel.app', '/como-usar', '?x=1')).toBe('https://itsvara.com/como-usar?x=1')
    expect(legacyRedirectTarget('VARA-AR.vercel.app:443', '/', '')).toBe('https://itsvara.com/')
    expect(legacyRedirectTarget('vara-altv3-woad.vercel.app', '/login', '')).toBe('https://itsvara.com/login')
  })
  it('no toca itsvara.com, los previews de Vercel ni la API', () => {
    expect(legacyRedirectTarget('itsvara.com', '/', '')).toBeNull()
    expect(legacyRedirectTarget('vara-ar-git-feature-x-chopan55.vercel.app', '/', '')).toBeNull()
    expect(legacyRedirectTarget('vara-ar-abc123.vercel.app', '/', '')).toBeNull()
    expect(legacyRedirectTarget('localhost:3000', '/', '')).toBeNull()
    expect(legacyRedirectTarget('vara-ar.vercel.app', '/api/v3/market/sweep/cron', '')).toBeNull()
    expect(legacyRedirectTarget(undefined, '/', '')).toBeNull()
  })
  it('robots.txt apunta al sitemap oficial y cierra la API', () => {
    const r = robots()
    expect(r.sitemap).toBe(`${SITE_URL}/sitemap.xml`)
    const rule = Array.isArray(r.rules) ? r.rules[0] : r.rules
    expect(rule.disallow).toContain('/api/')
  })
  it('el sitemap solo lista páginas públicas con itsvara.com', () => {
    const urls = sitemap().map(e => e.url)
    expect(urls[0]).toBe('https://itsvara.com')
    expect(urls.every(u => u.startsWith('https://itsvara.com'))).toBe(true)
    for (const p of SITEMAP_PATHS) expect(isPublicPath(p)).toBe(true)
  })
  it('robots.txt y sitemap.xml no se mandan al login', () => {
    expect(isPublicPath('/robots.txt')).toBe(true)
    expect(isPublicPath('/sitemap.xml')).toBe(true)
  })
})
