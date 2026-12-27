import { describe, expect, it } from 'vitest'
import { parseExtensionCapture } from '@/lib/scrape/extensionCapture'
import manifest from '../extension/vara-captura/manifest.json'

const image = `data:image/jpeg;base64,${Buffer.from('foto').toString('base64')}`
const message = { source: 'vara-extension', type: 'captura', imagenes: [image], url: 'https://departamento.mercadolibre.com.mx/MLM-1' }

describe('captura de la extensión', () => {
  it('convierte las imágenes en archivos y conserva el enlace', () => {
    const result = parseExtensionCapture(message)
    expect(result?.files.map(f => [f.type, f.size])).toEqual([['image/jpeg', 4]])
    expect(result?.url).toBe(message.url)
  })
  it('rechaza mensajes ajenos, más de 3 imágenes o imágenes que no son JPEG', () => {
    expect(parseExtensionCapture({ ...message, source: 'otro' })).toBeNull()
    expect(parseExtensionCapture({ ...message, imagenes: [image, image, image, image] })).toBeNull()
    expect(parseExtensionCapture({ ...message, imagenes: ['https://x.test/a.jpg'] })).toBeNull()
    expect(parseExtensionCapture({ ...message, imagenes: [] })).toBeNull()
  })
  it('descarta un enlace que no sea http', () => {
    expect(parseExtensionCapture({ ...message, url: 'javascript:alert(1)' })?.url).toBeUndefined()
  })
  it('la extensión no pide acceso permanente a los portales', () => {
    expect(manifest.permissions).toEqual(['activeTab', 'scripting', 'storage'])
    expect(manifest).not.toHaveProperty('host_permissions')
    expect(manifest.content_scripts.flatMap(s => s.matches)).toEqual(['https://itsvara.com/*', 'https://www.itsvara.com/*'])
  })
})
