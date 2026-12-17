import { describe, expect, it } from 'vitest'
import { breadcrumbJsonLd, faqJsonLd, pageMetadata, serializeJsonLd, serviceJsonLd, siteJsonLd } from '@/lib/seo'

describe('metadata por página', () => {
  it('cada página tiene canonical, Open Graph y Twitter propios', () => {
    const m = pageMetadata({ path: '/planes', title: 'Planes', description: 'Desc' })
    expect(m.alternates?.canonical).toBe('/planes')
    expect(m.openGraph).toMatchObject({ title: 'Planes · VARA', description: 'Desc', url: '/planes', locale: 'es_AR', siteName: 'VARA', type: 'website' })
    expect(m.twitter).toMatchObject({ card: 'summary_large_image', title: 'Planes · VARA', description: 'Desc' })
  })

  it('el título absoluto no suma « · VARA»', () => {
    const m = pageMetadata({ path: '/', title: 'VARA: comprá o vendé', description: 'D', absoluteTitle: true })
    expect(m.title).toEqual({ absolute: 'VARA: comprá o vendé' })
    expect((m.openGraph as { title: string }).title).toBe('VARA: comprá o vendé')
  })
})

describe('JSON-LD', () => {
  it('escapa < > & para que un texto no pueda cerrar el script', () => {
    const out = serializeJsonLd({ a: '</script><script>alert(1)</script> &  ' })
    expect(out).not.toContain('<')
    expect(out).not.toContain('>')
    expect(out).not.toContain('&')
    expect(out).not.toContain(' ')
    expect(JSON.parse(out).a).toBe('</script><script>alert(1)</script> &  ')
  })

  it('Organization y WebSite sin reseñas ni ratings', () => {
    const s = JSON.stringify(siteJsonLd())
    expect(s).toContain('"Organization"')
    expect(s).toContain('"WebSite"')
    expect(s).not.toMatch(/Review|AggregateRating|ratingValue/)
  })

  it('migas de pan con URLs absolutas y posiciones', () => {
    const b = breadcrumbJsonLd([{ name: 'Planes', path: '/planes' }])
    expect(b.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Inicio', item: 'https://itsvara.com' },
      { '@type': 'ListItem', position: 2, name: 'Planes', item: 'https://itsvara.com/planes' },
    ])
  })

  it('Service sin precio ni Offer', () => {
    const s = JSON.stringify(serviceJsonLd({ name: 'VARA Visit', description: 'd', path: '/vara-visit', serviceType: 't' }))
    expect(s).not.toMatch(/Offer|price/)
  })

  it('FAQPage con pregunta y respuesta tal cual', () => {
    const f = faqJsonLd([{ q: '¿Qué es VARA?', a: 'Una plataforma.' }])
    expect(f.mainEntity[0]).toEqual({ '@type': 'Question', name: '¿Qué es VARA?', acceptedAnswer: { '@type': 'Answer', text: 'Una plataforma.' } })
  })
})
