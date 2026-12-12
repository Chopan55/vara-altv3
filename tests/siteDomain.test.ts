import { describe, expect, it } from 'vitest'
import { legacyRedirectTarget } from '@/lib/site'

/** Dominio oficial itsvara.com: redirección de las direcciones viejas de Vercel. */
describe('redirección a itsvara.com', () => {
  it('vara-ar.vercel.app redirige a itsvara.com con la misma ruta y parámetros', () => {
    expect(legacyRedirectTarget('vara-ar.vercel.app', '/como-usar', '?x=1')).toBe('https://itsvara.com/como-usar?x=1')
    expect(legacyRedirectTarget('VARA-AR.vercel.app:443', '/', '')).toBe('https://itsvara.com/')
    expect(legacyRedirectTarget('vara-altv3-woad.vercel.app', '/login', '')).toBe('https://itsvara.com/login')
  })
  it('no toca itsvara.com, los previews de Vercel ni la API', () => {
    expect(legacyRedirectTarget('itsvara.com', '/', '')).toBeNull()
    expect(legacyRedirectTarget('vara-ar-git-feature-x-chopan55.vercel.app', '/', '')).toBeNull()
    expect(legacyRedirectTarget('vara-ar-abc123.vercel.app', '/', '')).toBeNull()
    expect(legacyRedirectTarget('localhost:3000', '/', '')).toBeNull()
    expect(legacyRedirectTarget('vara-ar.vercel.app', '/api/v3/market/sweep/cron', '')).toBeNull()
    expect(legacyRedirectTarget(undefined, '/', '')).toBeNull()
  })
})
