import { describe, it, expect } from 'vitest'
import { journeyIntent, journeyPrompt, journeyAction, parseJourneyInput } from '@/lib/assistant/guidedJourney'
import { startJourney, markDone, nextStep, stepsFor } from '@/lib/onboarding/guidedJourney'

describe('asistente: qué pide la persona sobre el recorrido', () => {
  it('entiende que quiere empezarlo, con o sin objetivo', () => {
    expect(journeyIntent('Quiero hacer el recorrido guiado')).toEqual({ kind: 'start', goal: null })
    expect(journeyIntent('guiame paso a paso, quiero comprar')).toEqual({ kind: 'start', goal: 'BUY' })
    expect(journeyIntent('Llevame por el recorrido, quiero vender mi casa')).toEqual({ kind: 'start', goal: 'SELL' })
    expect(journeyIntent('quiero el recorrido: vendo una y compro otra')).toEqual({ kind: 'start', goal: 'BOTH' })
  })
  it('entiende que quiere retomarlo o que se lo expliquen', () => {
    expect(journeyIntent('seguir con el recorrido')).toEqual({ kind: 'resume' })
    expect(journeyIntent('¿en qué paso del recorrido estoy?')).toEqual({ kind: 'explain' })
    expect(journeyIntent('¿qué me falta del recorrido?')).toEqual({ kind: 'explain' })
    expect(journeyIntent('¿para qué sirve el recorrido?')).toEqual({ kind: 'explain' })
  })
  it('«guía» o «paso a paso» sueltos no lo activan (guía de documentos, negociar paso a paso)', () => {
    expect(journeyIntent('quiero la guía de usuario')).toBeNull()
    expect(journeyIntent('explicame paso a paso cómo negociar')).toBeNull()
    expect(journeyIntent('¿qué significa la guía de documentos?')).toBeNull()
    expect(journeyIntent('¿para qué sirve la guía?')).toBeNull()
  })
  it('sí entiende pedidos naturales con sus palabras', () => {
    expect(journeyIntent('llevame paso a paso, quiero comprar')).toEqual({ kind: 'start', goal: 'BUY' })
    expect(journeyIntent('mostrame la guía de VARA')).toEqual({ kind: 'start', goal: null })
    expect(journeyIntent('empezar los primeros pasos')).toEqual({ kind: 'start', goal: null })
  })
  it('si pide seguir, se retoma (aunque nombre otro objetivo; cambiarlo se hace desde el recorrido)', () => {
    expect(journeyIntent('seguí con el recorrido, ahora quiero vender')).toEqual({ kind: 'resume' })
  })
  it('no se activa con preguntas que no son del recorrido', () => {
    expect(journeyIntent('¿cuánto tarda una escritura?')).toBeNull()
    expect(journeyIntent('quiero comprar un departamento en Pilar')).toBeNull()
    expect(journeyIntent('')).toBeNull()
  })
})

describe('asistente: lo que manda el navegador no es confiable', () => {
  it('rechaza estados inventados o con pasos que no existen', () => {
    expect(parseJourneyInput('basura')).toBeNull()
    expect(parseJourneyInput({ version: 1, goal: 'HACK', visit: 'no', index: 0, completed: [], dismissed: false })).toBeNull()
    const s = parseJourneyInput({ ...startJourney('BUY', 'no'), completed: ['buy-search', 'inventado', 'sell-price'] })
    expect(s?.completed).toEqual(['buy-search']) // solo los pasos de su camino
  })
})

describe('asistente: explica con el contenido real y sin promesas', () => {
  it('lista los pasos de la persona y marca lo hecho', () => {
    const state = markDone(startJourney('SELL', 'no'), 'sell-property')
    const text = journeyPrompt(state, { kind: 'explain' })
    for (const s of stepsFor('SELL', 'no')) expect(text).toContain(s.title)
    expect(text).toMatch(/\[hecho\]/)
    expect(text).toContain('sin verificar')
  })
  it('sin recorrido, lo dice y no inventa un estado', () => {
    const text = journeyPrompt(null, { kind: 'start', goal: null })
    expect(text).toContain('todavía NO empezó')
  })
  it('no promete garantías, nombra al escribano y aclara que VARA Visit es pago', () => {
    const text = journeyPrompt(null, { kind: 'start', goal: 'BUY' }).toLowerCase()
    expect(text).toContain('escribano')
    expect(text).toContain('servicio pago')
    expect(text).not.toMatch(/garantiz|te garantiz|100%/)
  })
  it('sin recorrido empezado, muestra los pasos del objetivo que pidió', () => {
    const venta = journeyPrompt(null, { kind: 'start', goal: 'SELL' })
    for (const st of stepsFor('SELL', 'undecided')) expect(venta).toContain(st.title)
    expect(venta).toContain('venta')
    const ambas = journeyPrompt(null, { kind: 'start', goal: 'BOTH' })
    for (const st of stepsFor('BOTH', 'undecided')) expect(ambas).toContain(st.title)
  })
  it('para empezar, le indica al modelo que NO diga que ya lo inició', () => {
    expect(journeyPrompt(null, { kind: 'start', goal: null })).toMatch(/NO digas que ya lo iniciaste/)
  })
})

describe('asistente: el botón que se ofrece', () => {
  it('sin recorrido ofrece empezarlo, con el objetivo que dijo', () => {
    expect(journeyAction({ kind: 'start', goal: 'BUY' }, null)).toEqual({ kind: 'start', goal: 'BUY', label: 'Empezar el recorrido de compra' })
    expect(journeyAction({ kind: 'start', goal: null }, null)).toEqual({ kind: 'start', goal: null, label: 'Empezar el recorrido' })
  })
  it('con recorrido en curso ofrece seguir donde quedó (con la pantalla del paso)', () => {
    const s = nextStep(startJourney('BUY', 'no'))
    const a = journeyAction({ kind: 'start', goal: 'BUY' }, s) // pide su mismo objetivo
    expect(a).toMatchObject({ kind: 'resume' })
    expect((a as { href: string }).href).toBe(stepsFor('BUY', 'no')[1].href)
  })
  it('si pide otro objetivo que su recorrido activo, ofrece CAMBIARLO (no retomar el viejo)', () => {
    const venta = nextStep(startJourney('SELL', 'no'))
    const a = journeyAction({ kind: 'start', goal: 'BUY' }, venta)
    expect(a).toEqual({ kind: 'start', goal: 'BUY', label: 'Cambiar mi recorrido a compra' })
    // mismo objetivo: sigue donde quedó
    expect(journeyAction({ kind: 'start', goal: 'SELL' }, venta)).toMatchObject({ kind: 'resume' })
    // sin objetivo claro: sigue donde quedó
    expect(journeyAction({ kind: 'start', goal: null }, venta)).toMatchObject({ kind: 'resume' })
  })
  it('el prompt avisa del cambio y que no pierde lo hecho', () => {
    const venta = markDone(startJourney('SELL', 'no'), 'sell-property')
    const text = journeyPrompt(venta, { kind: 'start', goal: 'BUY' })
    expect(text).toContain('ya tiene un recorrido de venta y pidió el de compra')
    expect(text).toContain('NO pierde lo que ya hizo')
  })
  it('sin intención no hay botón', () => {
    expect(journeyAction(null, null)).toBeNull()
  })
})

import { sanitizeJourneyAction, isSafeInternalHref } from '@/lib/assistant/guidedJourney'

describe('asistente: el botón que llega de afuera se valida', () => {
  it('solo acepta enlaces internos de VARA', () => {
    for (const ok of ['/comparar', '/vara-visit/solicitar?servicio=SHOW_PROPERTY', '/dashboard']) expect(isSafeInternalHref(ok), ok).toBe(true)
    for (const bad of ['https://evil.com', '//evil.com', 'javascript:alert(1)', '/a b', '', null, 5, '/' + 'a'.repeat(250)]) expect(isSafeInternalHref(bad), String(bad)).toBe(false)
  })
  it('acepta un botón bien formado y descarta lo raro', () => {
    expect(sanitizeJourneyAction({ kind: 'start', goal: 'BUY', label: 'Empezar' })).toEqual({ kind: 'start', goal: 'BUY', label: 'Empezar' })
    expect(sanitizeJourneyAction({ kind: 'start', goal: 'HACK', label: 'Empezar' })).toEqual({ kind: 'start', goal: null, label: 'Empezar' })
    expect(sanitizeJourneyAction({ kind: 'resume', label: 'Seguir', href: '/comparar' })).toEqual({ kind: 'resume', label: 'Seguir', href: '/comparar' })
    expect(sanitizeJourneyAction({ kind: 'resume', label: 'Seguir', href: 'https://evil.com' })).toBeNull()
    expect(sanitizeJourneyAction({ kind: 'otra', label: 'x' })).toBeNull()
    expect(sanitizeJourneyAction({ kind: 'start', label: '   ' })).toBeNull()
    expect(sanitizeJourneyAction(null)).toBeNull()
    expect(sanitizeJourneyAction('texto')).toBeNull()
  })
})
