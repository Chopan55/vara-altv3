import { describe, expect, it } from 'vitest'
import { execSync } from 'node:child_process'
import { FAQS, FAQ_TOPICS, KEY_QUESTIONS } from '@/lib/faq/faq'
import { SITEMAP_ENTRIES } from '@/lib/site'
import { isPublicPath } from '@/lib/auth/routeAccess'

describe('preguntas frecuentes', () => {
  it('cada pregunta tiene un tema que existe en la página única', () => {
    const ids = FAQ_TOPICS.map(t => t.id)
    for (const f of FAQS) expect(ids, f.q).toContain(f.topic)
  })

  it('las preguntas clave de la portada existen', () => {
    for (const q of KEY_QUESTIONS) expect(FAQS.map(f => f.q)).toContain(q)
  })

  it('la primera oración de cada respuesta no es un «Sí.» o «No.» suelto', () => {
    for (const f of FAQS) expect(f.a, f.q).not.toMatch(/^(Sí|No)\.\s/)
  })

  it('FAQPage solo en /preguntas-frecuentes', () => {
    const files = execSync('grep -rl "faqJsonLd(" src/app src/components || true', { encoding: 'utf8' }).trim().split('\n').filter(Boolean)
    expect(files).toEqual(['src/app/preguntas-frecuentes/page.tsx'])
  })

  it('es pública y está en el sitemap', () => {
    expect(isPublicPath('/preguntas-frecuentes')).toBe(true)
    expect(SITEMAP_ENTRIES.map(e => e.path)).toContain('/preguntas-frecuentes')
  })
})
