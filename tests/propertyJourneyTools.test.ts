import { describe, expect, it } from 'vitest'
import { visitGuide, commercialKit, reportPreview, sellerActivity, leadNextStep, saleProposal } from '@/lib/propertyJourneyTools'
import { EMPTY_FORM } from '@/components/publicar/model'
import type { SubjectProperty } from '@/lib/analysis/types'
import type { Lead } from '@/lib/sellerLeads'

const subject = (fields: SubjectProperty['fields']): SubjectProperty => ({
  id: 'test', url: '', source: '', country: 'AR', priceProvenance: 'UNKNOWN', fields, photos: [],
})
const lead = (status: Lead['status']): Lead => ({ id: status, name: 'Persona', source: 'Otro', status, note: '', createdAt: 1 })

describe('guía de visita', () => {
  it('pregunta por datos faltantes sin afirmar defectos', () => {
    const guide = visitGuide(subject({}))
    expect(guide.length).toBeLessThanOrEqual(5)
    expect(guide.join(' ')).toContain('superficies')
    expect(guide.join(' ')).toContain('documentación')
  })
  it('omite gastos comunes para terrenos', () => {
    const guide = visitGuide(subject({ kind: { value: 'lot', status: 'CONFIRMED' } }))
    expect(guide.join(' ')).not.toContain('gastos comunes')
  })
})

describe('kit comercial', () => {
  it('usa los datos disponibles y omite la dirección exacta', () => {
    const kit = commercialKit({ ...EMPTY_FORM, title: 'Departamento', address: 'Calle privada 123', neighborhood: 'Palermo', surface: '80', features: ['Balcón'] })
    expect(kit.instagram).toContain('80 m²')
    expect(kit.whatsapp).toContain('Palermo')
    expect(Object.values(kit).join(' ')).not.toContain('Calle privada 123')
    expect(kit.reel).toContain('30 s')
  })
  it('no inventa características cuando faltan datos', () => {
    expect(commercialKit(EMPTY_FORM).instagram).not.toContain('0 m²')
  })
})

describe('reporte y seguimiento', () => {
  it('limpia listas sin inventar observaciones', () => {
    expect(reportPreview([' Cocina ', ' '], [], [' Ruido '], [])).toEqual({
      rooms: ['Cocina'], questions: [], observations: ['Ruido'], issues: [],
    })
  })
  it('distingue etapas de visitas verificadas', () => {
    expect(sellerActivity(['INQUIRY', 'VISIT', 'OFFER', 'DISCARDED'].map(s => lead(s as Lead['status']))))
      .toEqual({ inquiries: 4, visits: 2, offers: 1, active: 3 })
  })
  it('no recomienda contactar descartados', () => {
    expect(leadNextStep('DISCARDED')).toBeNull()
    expect(leadNextStep('OFFER')?.draft).toContain('por escrito')
  })
  it('explica los límites de la referencia de precio', () => {
    const proposal = saleProposal({ reference: { min: 100, max: 200, label: 'Referencia' }, range: { min: 100, max: 200 }, start: 150, fallback: 140 }, 'CABA')
    expect(proposal).toContain('No representa precios de cierre')
    expect(proposal).toContain('USD 150')
  })
})
