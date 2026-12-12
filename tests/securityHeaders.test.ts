import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'

const config = createRequire(import.meta.url)('../next.config.js') as {
  headers: () => Promise<Array<{ source: string; headers: Array<{ key: string; value: string }> }>>
}

async function headersFor(source = '/:path*') {
  const rules = await config.headers()
  const rule = rules.find(r => r.source === source)
  expect(rule, `falta la regla para ${source}`).toBeDefined()
  return Object.fromEntries(rule!.headers.map(h => [h.key, h.value]))
}

describe('encabezados de seguridad', () => {
  it('se aplican a todas las rutas (páginas y /api)', async () => {
    const rules = await config.headers()
    expect(rules).toHaveLength(1)
    expect(rules[0].source).toBe('/:path*')
  })

  it('nadie puede embeber VARA, no se adivinan tipos y el referrer se recorta', async () => {
    const h = await headersFor()
    expect(h['X-Frame-Options']).toBe('DENY')
    expect(h['X-Content-Type-Options']).toBe('nosniff')
    expect(h['Referrer-Policy']).toBe('strict-origin-when-cross-origin')
  })

  it('micrófono (voz) y ubicación (VARA Visit) son solo de la propia app; cámara, pagos y USB cerrados', async () => {
    const p = (await headersFor())['Permissions-Policy']
    expect(p).toContain('microphone=(self)')
    expect(p).toContain('geolocation=(self)')
    for (const f of ['camera', 'payment', 'usb']) expect(p).toContain(`${f}=()`)
  })

  it('la CSP está en modo «solo avisar» y NO existe una versión que bloquee', async () => {
    const h = await headersFor()
    expect(h['Content-Security-Policy-Report-Only']).toBeTruthy()
    expect(h['Content-Security-Policy']).toBeUndefined()
  })

  it('la CSP permite lo que la app necesita (Supabase, voz de OpenAI, imágenes, videos) y cierra lo peligroso', async () => {
    const csp = (await headersFor())['Content-Security-Policy-Report-Only']
    const dir = (name: string) => csp.split('; ').find(d => d.startsWith(`${name} `)) ?? ''
    expect(dir('default-src')).toBe("default-src 'self'")
    expect(dir('connect-src')).toEqual(expect.stringContaining('https://api.openai.com'))
    expect(dir('connect-src')).toEqual(expect.stringContaining('wss://api.openai.com'))
    expect(dir('connect-src')).toEqual(expect.stringContaining('https://*.supabase.co'))
    expect(dir('connect-src')).toEqual(expect.stringContaining('wss://*.supabase.co'))
    expect(dir('img-src')).toEqual(expect.stringMatching(/data: blob: https:/))
    expect(dir('media-src')).toEqual(expect.stringContaining('blob:'))
    expect(dir('frame-ancestors')).toBe("frame-ancestors 'none'")
    expect(dir('object-src')).toBe("object-src 'none'")
    expect(dir('base-uri')).toBe("base-uri 'self'")
  })
})
