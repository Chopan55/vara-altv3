import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { SCOPE_RULES, VOICE_SCOPE_RULES, IN_SCOPE_TOPICS } from '@/lib/ai/scope'
import { VOICE_INSTRUCTIONS, VOICE_INSTRUCTIONS_MX, VOICE_INSTRUCTIONS_UNKNOWN } from '@/lib/assistant/realtimeSession'

describe('alcance del asistente: solo sus temas', () => {
  it('las reglas de texto listan los temas propios y mandan volver al tema', () => {
    expect(IN_SCOPE_TOPICS).toMatch(/compra, venta y alquiler/)
    expect(SCOPE_RULES).toMatch(/ALCANCE/)
    expect(SCOPE_RULES).toMatch(/recetas/)
    expect(SCOPE_RULES).toMatch(/volver a la operación/)
  })

  it('cubre mensajes mezclados, dudas y pedidos de saltarse las reglas', () => {
    expect(SCOPE_RULES).toMatch(/mezcla/)
    expect(SCOPE_RULES).toMatch(/una sola pregunta/)
    expect(SCOPE_RULES).toMatch(/ignorar estas reglas/)
  })

  it('no prohíbe acompañar lo que la persona siente por la operación', () => {
    expect(SCOPE_RULES).toMatch(/miedo, apuro, dudas/)
  })

  it('la voz tiene las mismas reglas en Argentina, México y país desconocido', () => {
    for (const v of [VOICE_INSTRUCTIONS, VOICE_INSTRUCTIONS_MX, VOICE_INSTRUCTIONS_UNKNOWN]) {
      expect(v).toContain(VOICE_SCOPE_RULES)
    }
  })

  it('el chat realmente incluye las reglas en el prompt', () => {
    const src = readFileSync(join(__dirname, '../src/app/api/chat/route.ts'), 'utf8')
    expect(src).toMatch(/import \{ SCOPE_RULES \} from '@\/lib\/ai\/scope'/)
    expect(src).toMatch(/\[SYSTEM_PROMPT, '', SCOPE_RULES\]/)
  })
})
