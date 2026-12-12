import { describe, expect, it } from 'vitest'
import { GUIDES } from '@/data/guides'
import { SITEMAP_ENTRIES } from '@/lib/site'
import { isPublicPath } from '@/lib/auth/routeAccess'

describe('guías', () => {
  it('cada guía es pública, está en el sitemap con su fecha de revisión y cita fuentes oficiales', () => {
    expect(isPublicPath('/guias')).toBe(true)
    for (const g of GUIDES) {
      expect(isPublicPath(`/guias/${g.slug}`), g.slug).toBe(true)
      expect(SITEMAP_ENTRIES.find(e => e.path === `/guias/${g.slug}`)?.lastModified).toBe(g.reviewed)
      expect(g.reviewed).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(g.sources.length, g.slug).toBeGreaterThan(0)
      for (const s of g.sources) expect(s.url, s.label).toMatch(/^https:\/\/[^/]*(gob\.ar|gov\.ar|gob\.mx|buenosaires\.gob\.ar)\//)
    }
  })

  it('no hay cifras sueltas (porcentajes o montos) sin una fuente al lado', () => {
    for (const g of GUIDES) {
      const text = [g.answer, ...g.sections.flatMap(s => [...s.paragraphs, ...(s.list ?? [])])].join(' ')
      expect(text, g.slug).not.toMatch(/\d+\s?%|USD\s?\d|\$\s?\d|MXN\s?\d/)
    }
  })

  it('la respuesta directa responde sola y los títulos tienen largo razonable', () => {
    for (const g of GUIDES) {
      expect(g.answer.length, g.slug).toBeGreaterThan(120)
      expect(g.title.length + ' · VARA'.length, g.slug).toBeLessThanOrEqual(75)
      expect(g.description.length, g.slug).toBeLessThanOrEqual(200)
    }
  })
})
