import { describe, expect, it } from 'vitest'
import { NextRequest } from 'next/server'
import { legacyExampleRedirect } from '@/proxy'
import { CASE_IDS, caseById, caseSummary } from '@/lib/cases'
import { SITEMAP_ENTRIES } from '@/lib/site'
import { isPublicPath } from '@/lib/auth/routeAccess'

const req = (url: string) => new NextRequest(new URL(url, 'https://itsvara.com'))

describe('casos reales con dirección fija', () => {
  it('las direcciones viejas redirigen con 301 a /casos/<caso>, sin parámetros', () => {
    for (const [from, to] of [['/analizar?ejemplo=palermo', '/casos/palermo'], ['/analizar?ejemplo=1', '/casos/palermo'], ['/analizar?ejemplo=vicente-lopez', '/casos/vicente-lopez'], ['/analizar?ejemplo=cdmx&utm=x', '/casos/cdmx']]) {
      const r = legacyExampleRedirect(req(from))
      expect(r?.status, from).toBe(301)
      expect(r?.headers.get('location'), from).toBe(`https://itsvara.com${to}`)
    }
  })

  it('sin ejemplo o con uno que no existe, /analizar no redirige', () => {
    for (const u of ['/analizar', '/analizar?url=https://x.com', '/analizar?ejemplo=otro', '/casos/palermo?ejemplo=1']) expect(legacyExampleRedirect(req(u)), u).toBeNull()
  })

  it('son públicas, están en el sitemap con su fecha real y muestran fuente y precio', () => {
    expect(CASE_IDS).toEqual(['palermo', 'vicente-lopez', 'cdmx'])
    for (const id of CASE_IDS) {
      expect(isPublicPath(`/casos/${id}`)).toBe(true)
      const e = caseById(id)!
      const entry = SITEMAP_ENTRIES.find(s => s.path === `/casos/${id}`)
      expect(entry?.lastModified).toBe(e.copiedAt)
      const s = caseSummary(e)
      expect(s.price).toMatch(/^(USD|MXN) /)
      expect(s.comparables).toHaveLength(e.comparables.length)
    }
  })
})
