/**
 * Encabezados de seguridad para TODAS las rutas (páginas y /api).
 *
 * Qué hace cada uno:
 *  - X-Frame-Options: DENY → nadie puede meter VARA dentro de otra página (clickjacking). Se aplica de verdad.
 *  - X-Content-Type-Options: nosniff → el navegador no «adivina» el tipo de un archivo.
 *  - Referrer-Policy → a otros sitios solo les llega el dominio, no la ruta completa.
 *  - Permissions-Policy → el micrófono (voz en tiempo real) y la ubicación (VARA Visit, `lib/varaVisit/session.ts`)
 *    los puede pedir solo la propia app; cámara, pagos y USB quedan cerrados a todos, incluidos los sitios embebidos.
 *  - Content-Security-Policy-Report-Only → la política NO bloquea nada todavía: el navegador solo avisa en la
 *    consola de lo que bloquearía. Se ajusta con lo que se vea y recién después se pasa a modo que bloquea.
 *
 * Ajustes sobre la base pedida (comentados a propósito):
 *  - script-src / style-src llevan 'unsafe-inline': Next.js escribe scripts y estilos en línea al armar la página;
 *    sin esto cada página llenaría la consola de avisos falsos. Endurecerlo con nonces es un paso aparte.
 *  - media-src suma https://*.supabase.co (videos guardados en Supabase Storage); font-src y worker-src, que la
 *    base no listaba, quedan en 'self' (y blob:/data: donde la app lo usa).
 */

const supabaseHttps = 'https://*.supabase.co'
const supabaseWss = 'wss://*.supabase.co'

const cspReportOnly = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  `media-src 'self' blob: ${supabaseHttps}`,
  "font-src 'self' data:",
  `connect-src 'self' https://api.openai.com wss://api.openai.com ${supabaseHttps} ${supabaseWss}`,
  "worker-src 'self' blob:",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
].join('; ')

const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'microphone=(self), geolocation=(self), camera=(), payment=(), usb=()' },
  { key: 'Content-Security-Policy-Report-Only', value: cspReportOnly },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }]
  },
}

module.exports = nextConfig
