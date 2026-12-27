import { listingSourceUrl } from './listingSource'

/** Mensaje de la extensión «VARA · Capturar aviso» (extension/vara-captura). Se valida: llega desde la ventana. */
export function parseExtensionCapture(data: unknown): { files: File[]; url?: string } | null {
  if (!data || typeof data !== 'object') return null
  const message = data as { source?: unknown; type?: unknown; imagenes?: unknown; url?: unknown }
  if (message.source !== 'vara-extension' || message.type !== 'captura') return null
  if (!Array.isArray(message.imagenes) || !message.imagenes.length || message.imagenes.length > 3) return null
  const files: File[] = []
  for (const [index, image] of message.imagenes.entries()) {
    const match = typeof image === 'string' ? /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(image) : null
    if (!match) return null
    try {
      const bytes = Uint8Array.from(atob(match[1]), char => char.charCodeAt(0))
      files.push(new File([bytes], `aviso-${index + 1}.jpg`, { type: 'image/jpeg' }))
    } catch { return null }
  }
  return { files, url: typeof message.url === 'string' ? listingSourceUrl(message.url) : undefined }
}
