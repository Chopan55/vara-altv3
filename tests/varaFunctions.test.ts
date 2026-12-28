import { describe, it, expect } from 'vitest'
import { existsSync } from 'node:fs'
import { KNOWLEDGE, entryCountry } from '@/data/knowledge'
import { VARA_CONTENT, VARA_FUNCTIONS } from '@/data/varaFunctions'

describe('Todo lo que VARA hace por vos', () => {
  it.each(['AR', 'MX'] as const)('las cifras de %s coinciden con la base de conocimiento', country => {
    const all = KNOWLEDGE.filter(e => entryCountry(e) === country && e.kind !== 'product')
    const count = (kind?: string) => all.filter(e => e.kind === kind).length
    const c = VARA_CONTENT[country]
    expect({ total: c.total, risk: c.risk, architect: c.architect, decor: c.decor, process: c.process })
      .toEqual({ total: all.length, risk: count('risk'), architect: count('architect'), decor: count('decor'), process: count(undefined) })
  })

  it('cada función tiene una imagen y una pantalla que existen', () => {
    for (const f of VARA_FUNCTIONS) {
      expect(existsSync(`public${f.image}`), f.image).toBe(true)
      expect(existsSync(`src/app${f.href}/page.tsx`), f.href).toBe(true)
    }
  })
})
