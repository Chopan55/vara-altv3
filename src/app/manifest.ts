import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'VARA',
    short_name: 'VARA',
    description: 'Analiza y organiza avisos inmobiliarios.',
    lang: 'es',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#070e33',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
    share_target: {
      action: '/api/compartir-aviso',
      method: 'POST',
      enctype: 'application/x-www-form-urlencoded',
      params: { url: 'url', text: 'text' },
    },
  }
}
