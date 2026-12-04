import { describe, expect, it } from 'vitest'
import { POST } from '@/app/api/doc-intelligence/route'

describe('lector anterior /api/doc-intelligence', () => {
  it('está retirado: responde 410 y no hace nada más', async () => {
    const res = await POST()
    expect(res.status).toBe(410)
  })
})
