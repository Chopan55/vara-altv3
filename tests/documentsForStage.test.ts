import { describe, it, expect } from 'vitest'
import { documentsForStage, type OperationDocument } from '@/lib/documents/model'

const doc = (id: string, stageKey?: string): OperationDocument => ({
  id, operationId: 'op', name: id, category: 'OTROS', status: 'PENDING', version: 1, createdAt: 0, stageKey,
})

describe('documentsForStage', () => {
  const docs = [doc('a', 'stage-01'), doc('b', 'stage-02'), doc('c'), doc('d', 'stage-01')]
  it('en una etapa muestra solo lo de esa etapa', () => {
    expect(documentsForStage(docs, 'stage-01').map(d => d.id)).toEqual(['a', 'd'])
    expect(documentsForStage(docs, 'stage-02').map(d => d.id)).toEqual(['b'])
  })
  it('una etapa sin papeles queda vacía (no se llena con los de la operación entera)', () => {
    expect(documentsForStage(docs, 'stage-09')).toEqual([])
  })
  it('sin etapa devuelve todo: los de la operación entera y los de cada etapa', () => {
    expect(documentsForStage(docs)).toHaveLength(4)
  })
})
