import { describe, it, expect } from 'vitest'
import { findKnowledge } from '@/data/knowledge'

describe('casos reales: el asistente los encuentra', () => {
  it.each([
    ['No me dieron el crédito, ¿me devuelven la reserva?', 'caso-reserva-atada-a-credito'],
    ['Dicen que aceptaron mi oferta pero no me avisaron', 'caso-aceptacion-sin-avisar'],
    ['El vendedor se arrepintió, firmamos una reserva', 'caso-reserva-que-ya-era-boleto'],
    ['El aviso dice apto crédito, ¿puede tener embargo?', 'caso-embargos-apto-credito'],
  ])('%s', (q, id) => {
    expect(findKnowledge(q, 'BUY').map(e => e.id)).toContain(id)
  })
})
