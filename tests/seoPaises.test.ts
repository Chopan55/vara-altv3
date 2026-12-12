import { describe, expect, it } from 'vitest'
import { COUNTRY_LANDINGS, countryCosts, countryGuides } from '@/data/countries'
import { caseById } from '@/lib/cases'
import { SITEMAP_ENTRIES } from '@/lib/site'
import { isPublicPath } from '@/lib/auth/routeAccess'
import sitemap from '@/app/sitemap'
import { metadata as arMeta } from '@/app/ar/page'
import { metadata as mxMeta } from '@/app/mx/page'
import { metadata as homeMeta } from '@/app/page'

describe('portadas por país', () => {
  it('cada país tiene costos de su guía, casos y guías existentes', () => {
    for (const c of Object.values(COUNTRY_LANDINGS)) {
      expect(countryCosts(c).items.length).toBeGreaterThan(3)
      expect(countryGuides(c)).toHaveLength(c.guides.length)
      for (const id of c.cases) expect(caseById(id)).not.toBeNull()
      expect(c.description.length).toBeLessThanOrEqual(200)
    }
  })

  it('México usa tú y Argentina vos', () => {
    expect(COUNTRY_LANDINGS.MX.h1).toMatch(/^Compra o vende/)
    expect(COUNTRY_LANDINGS.AR.h1).toMatch(/^Comprá o vendé/)
    expect(JSON.stringify(COUNTRY_LANDINGS.MX)).not.toMatch(/escribano|expensas|vendés|comprás/)
    expect(JSON.stringify(COUNTRY_LANDINGS.AR)).not.toMatch(/notario|ISAI/)
  })

  it('hreflang y canonical en /, /ar y /mx', () => {
    const langs = { 'es-AR': '/ar', 'es-MX': '/mx', 'x-default': '/' }
    for (const [m, path] of [[homeMeta, '/'], [arMeta, '/ar'], [mxMeta, '/mx']] as const) {
      expect(m.alternates?.canonical).toBe(path)
      expect(m.alternates?.languages).toEqual(langs)
    }
    expect((mxMeta.openGraph as { locale?: string }).locale).toBe('es_MX')
  })

  it('son públicas y están en el sitemap con alternativas', () => {
    expect(isPublicPath('/ar')).toBe(true)
    expect(isPublicPath('/mx')).toBe(true)
    expect(SITEMAP_ENTRIES.map(e => e.path)).toEqual(expect.arrayContaining(['/ar', '/mx']))
    const entry = sitemap().find(e => e.url.endsWith('/mx'))
    expect(entry?.alternates?.languages).toMatchObject({ 'es-AR': 'https://itsvara.com/ar', 'x-default': 'https://itsvara.com' })
  })
})
