import { describe, it, expect } from 'vitest'
import { FAQS } from '@/lib/faq/faq'

// Las preguntas que usan las páginas públicas tienen que existir tal cual en FAQS (PageFaq las busca por texto).
const USADAS = [
  '¿Cuánto cuesta?', '¿VARA reemplaza al escribano o al abogado?', '¿Qué pasa si la operación se cae?',
  '¿Qué es VARA Visit?', '¿VARA es una inmobiliaria?', '¿Cómo empiezo?',
  // /vara-por-dentro
  '¿Qué es VARA?', '¿En qué países funciona?',
]

describe('PageFaq', () => {
  it('cada pregunta elegida por una página existe en FAQS', () => {
    for (const q of USADAS) expect(FAQS.some(f => f.q === q), q).toBe(true)
  })
})
