import { describe, expect, it } from 'vitest'
import { missingSituationDocs } from '@/lib/documents/situations'

describe('papeles por herencia o separación', () => {
  it('no repite los que ya están', () => {
    const all = missingSituationDocs('HERENCIA', [])
    expect(all).toHaveLength(2)
    expect(missingSituationDocs('HERENCIA', [all[0].name.toUpperCase()])).toHaveLength(1)
  })

  it('usa los nombres de México', () => {
    expect(missingSituationDocs('SEPARACION', [], 'MX').map(d => d.name)).toContain('Convenio de liquidación de sociedad conyugal')
  })
})
