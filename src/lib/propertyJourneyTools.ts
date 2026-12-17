import type { SubjectProperty } from '@/lib/analysis/types'
import type { PublishForm } from '@/components/publicar/model'
import type { Lead } from '@/lib/sellerLeads'
import type { ReportedIssue } from '@/types/varaVisit'

/** Preguntas de visita basadas en datos disponibles. Nunca infiere defectos. */
export function visitGuide(subject: SubjectProperty): string[] {
  const f = subject.fields
  const questions: string[] = []
  if (!f.coveredArea?.value || !f.totalArea?.value)
    questions.push('¿Cuáles son las superficies cubierta y total? Pedí que te indiquen cómo se midieron.')
  if (!f.expenses?.value && f.kind?.value !== 'lot')
    questions.push('¿Cuánto se paga de gastos comunes y qué incluyen?')
  if (!f.condition?.value && f.kind?.value !== 'lot')
    questions.push('¿Qué reparaciones o reformas se hicieron y cuándo?')
  if (f.parking?.value)
    questions.push('¿La cochera está incluida y cómo figura en la documentación?')
  questions.push('Recorré los ambientes y prestá atención a luz, ruido y ventilación.')
  questions.push('¿Qué documentación está disponible para revisar antes de ofertar?')
  return questions.slice(0, 5)
}

export function reportPreview(rooms: string[], questions: string[], observations: string[], issues: ReportedIssue[]) {
  const clean = (items: string[]) => items.map(s => s.trim()).filter(Boolean)
  return {
    rooms: clean(rooms), questions: clean(questions), observations: clean(observations),
    issues: issues.filter(i => i.description.trim()).map(i => ({ ...i, description: i.description.trim() })),
  }
}

/** Material editable. La ubicación pública omite la dirección exacta por defecto. */
export function commercialKit(form: PublishForm) {
  const location = [form.neighborhood, form.city].filter(Boolean).join(', ')
  const title = form.title.trim() || [form.type, location].filter(Boolean).join(' en ')
  const details = [
    form.surface ? `${form.surface} m² totales` : '',
    form.coveredSurface ? `${form.coveredSurface} m² cubiertos` : '',
    form.rooms ? `${form.rooms} ambientes` : '',
    ...form.features,
  ].filter(Boolean)
  const summary = [title, location, details.join(' · ')].filter(Boolean).join('\n')
  const description = form.description.trim()
  return {
    instagram: [summary, description, 'Consultá por disponibilidad para visitar.'].filter(Boolean).join('\n\n'),
    whatsapp: [`Te comparto esta propiedad\n${summary}`, 'Si te interesa, podemos coordinar una visita.'].join('\n\n'),
    reel: ['Guion breve', `0–5 s · Presentá ${title}.`,
      details.length ? `5–20 s · Mostrá ${details.join(', ')}.` : '5–20 s · Mostrá los ambientes disponibles.',
      '20–30 s · Invitá a consultar por una visita.'].join('\n'),
  }
}

export function sellerActivity(leads: Lead[]) {
  return {
    inquiries: leads.length,
    visits: leads.filter(l => l.status === 'VISIT' || l.status === 'OFFER').length,
    offers: leads.filter(l => l.status === 'OFFER').length,
    active: leads.filter(l => l.status !== 'DISCARDED').length,
  }
}

export function leadNextStep(status: Lead['status']): { action: string; draft: string } | null {
  switch (status) {
    case 'INQUIRY': return { action: 'Responder la consulta', draft: 'Hola, gracias por tu consulta. ¿Qué información te gustaría conocer? Si te interesa, podemos coordinar una visita.' }
    case 'VISIT': return { action: 'Pedir una devolución', draft: 'Hola, gracias por visitar la propiedad. ¿Qué te pareció? Si te quedó alguna duda, podemos conversarla.' }
    case 'OFFER': return { action: 'Revisar la oferta recibida', draft: 'Hola, gracias por la propuesta. ¿Podés confirmar por escrito el importe, la moneda y los plazos?' }
    case 'DISCARDED': return null
  }
}

export function saleProposal(plan: import('@/lib/sellPricing').PricingPlan, province: string): string {
  const usd = (n: number) => `USD ${n.toLocaleString('es-AR')}`
  return [
    `Propuesta inicial de venta · ${province}`,
    `Rango orientativo de publicación: ${usd(plan.range.min)} a ${usd(plan.range.max)}.`,
    `Punto de partida sugerido: ${usd(plan.start)}.`,
    `Fuente: ${plan.reference.label}, referencia histórica de precios publicados por m². No representa precios de cierre ni una tasación formal.`,
    'Lanzamiento: revisá fotos, descripción y documentación antes de publicar.',
    'A los 15 días: revisá consultas y preguntas recibidas.',
    'A los 30 días: revisá visitas, ofertas y comparables actuales antes de decidir si ajustás el precio.',
  ].join('\n\n')
}
