/**
 * Foto de un aviso servida desde VARA. Los portales no dan permiso (CORS) para dibujar sus fotos en un canvas, y sin
 * eso el video 3D no se puede mostrar ni descargar. No guarda nada: pasa la imagen y listo.
 */
import { safePhotoUrl } from '@/lib/photos'

export const runtime = 'nodejs'
export const maxDuration = 15

const MAX_BYTES = 6_000_000
const TYPES = /^image\/(jpeg|png|webp|avif)\b/

const fail = (status: number) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } })

export async function GET(req: Request) {
  // Solo para las páginas de VARA: no es un servicio de imágenes para otros sitios.
  const site = req.headers.get('sec-fetch-site')
  if (site && site !== 'same-origin') return fail(403)
  const url = safePhotoUrl(new URL(req.url).searchParams.get('u'))
  if (!url) return fail(400)
  try {
    // Sin seguir redirecciones: podrían llevar fuera de los servidores permitidos.
    const res = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(10_000), headers: { Accept: 'image/webp,image/jpeg,image/png' } })
    const type = res.headers.get('content-type') ?? ''
    if (!res.ok || !res.body || !TYPES.test(type) || Number(res.headers.get('content-length') ?? 0) > MAX_BYTES) return fail(404)
    const chunks: Uint8Array[] = []
    let size = 0
    for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
      size += chunk.byteLength
      if (size > MAX_BYTES) return fail(413)
      chunks.push(chunk)
    }
    return new Response(new Blob(chunks as BlobPart[]), { headers: { 'Content-Type': type, 'Cache-Control': 'private, max-age=86400', 'X-Content-Type-Options': 'nosniff' } })
  } catch { return fail(502) }
}
