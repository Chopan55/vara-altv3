import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { startJourney, nextStep, stepsFor } from '@/lib/onboarding/guidedJourney'

const { complete } = vi.hoisted(() => ({ complete: vi.fn() }))
vi.mock('openai', () => ({ default: class { chat = { completions: { create: complete } } } }))
vi.mock('@supabase/ssr', () => ({ createServerClient: () => ({ from: vi.fn() }) }))
vi.mock('next/headers', () => ({ cookies: async () => ({ getAll: () => [] }) }))
vi.mock('@/lib/api/aiAccess', () => ({ requireAiAccess: async () => ({ userId: 'u1' }) }))

import { POST } from '@/app/api/chat/route'

const ask = (content: string, extra: Record<string, unknown> = {}) =>
  POST(new NextRequest('http://localhost/api/chat', { method: 'POST', body: JSON.stringify({ messages: [{ role: 'user', content }], ...extra }) }))

const systemOf = () => (complete.mock.calls[0][0].messages as { role: string; content: string }[])[0].content

async function* chunks(...parts: string[]) {
  for (const p of parts) yield { choices: [{ delta: { content: p } }] }
}

describe('el chat y el recorrido guiado', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '')
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '')
    vi.spyOn(console, 'error').mockImplementation(() => {})
    complete.mockImplementation(async (args: { stream?: boolean }) =>
      args.stream ? chunks('Es una guía paso a paso.') : { choices: [{ message: { content: 'Es una guía paso a paso. Abajo tenés el botón.' } }] })
  })

  it('si pide empezarlo, explica con el contenido real y ofrece el botón (no lo inicia solo)', async () => {
    const res = await ask('Quiero hacer el recorrido guiado para comprar')
    const data = await res.json()
    expect(data.journeyAction).toEqual({ kind: 'start', goal: 'BUY', label: 'Empezar el recorrido de compra' })
    const system = systemOf()
    expect(system).toContain('RECORRIDO GUIADO DE VARA')
    expect(system).toContain('todavía NO empezó')
    expect(system).toMatch(/NO digas que ya lo iniciaste/)
  })

  it('con un recorrido en curso, lo lee y ofrece seguir donde quedó', async () => {
    const state = nextStep(startJourney('BUY', 'no'))
    const res = await ask('quiero seguir con el recorrido', { journey: state })
    const data = await res.json()
    expect(data.journeyAction).toMatchObject({ kind: 'resume', href: stepsFor('BUY', 'no')[1].href })
    const system = systemOf()
    expect(system).toContain('Pasos de ESTA persona')
    expect(system).toContain('sin verificar')
  })

  it('un estado inventado por el navegador se ignora', async () => {
    const res = await ask('quiero el recorrido guiado', { journey: { version: 1, goal: 'HACK', visit: 'x', index: -5, completed: ['<script>'] } })
    const data = await res.json()
    expect(data.journeyAction).toMatchObject({ kind: 'start' })
    expect(systemOf()).toContain('todavía NO empezó')
    expect(systemOf()).not.toContain('<script>')
  })

  it('en cualquier otra pregunta no suma contenido ni botón (sin costo extra)', async () => {
    const res = await ask('¿Cuánto tarda una escritura?', { journey: startJourney('BUY', 'no') })
    const data = await res.json()
    expect(data.journeyAction).toBeUndefined()
    expect(systemOf()).not.toContain('RECORRIDO GUIADO DE VARA')
  })

  it('transmitido: la respuesta final trae el botón', async () => {
    const res = await ask('empezar el recorrido, quiero vender', { stream: true })
    const text = await res.text()
    const last = text.split('\n').filter(Boolean).map(l => JSON.parse(l)).find(e => e.t === 'f')
    expect(last.journeyAction).toEqual({ kind: 'start', goal: 'SELL', label: 'Empezar el recorrido de venta' })
  })

  it('un cuerpo enorme se rechaza antes de procesarlo', async () => {
    const big = 'a'.repeat(300_000)
    const res = await ask('hola', { relleno: big })
    expect(res.status).toBe(413)
    expect(complete).not.toHaveBeenCalled()
  })
})
