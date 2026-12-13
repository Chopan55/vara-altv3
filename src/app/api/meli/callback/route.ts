import { NextResponse } from 'next/server'
import { saveMeliOAuth } from '@/lib/meli/oauthStore'
import { meliAdminAllowed } from '@/lib/meli/requireAdmin'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  if (!await meliAdminAllowed()) return NextResponse.json({ error: 'Se necesita una sesión de administrador de VARA.' }, { status: 401 })
  const url = new URL(req.url)
  const error = url.searchParams.get('error')
  if (error) return NextResponse.json({ error: 'MercadoLibre rechazó la autorización.' }, { status: 400 })
  const code = url.searchParams.get('code')
  const state = url.searchParams.get('state')
  const expected = req.headers.get('cookie')?.match(/(?:^|;\s*)meli_oauth_state=([^;]+)/)?.[1]
  if (!code || !state || !expected || state !== decodeURIComponent(expected)) {
    return NextResponse.json({ error: 'Autorización de MercadoLibre inválida o vencida.' }, { status: 400 })
  }

  const clientId = process.env.MELI_CLIENT_ID?.trim()
  const clientSecret = process.env.MELI_CLIENT_SECRET?.trim()
  if (!clientId || !clientSecret) return NextResponse.json({ error: 'MercadoLibre no está configurado.' }, { status: 503 })

  const tokenResponse = await fetch('https://api.mercadolibre.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({ grant_type: 'authorization_code', client_id: clientId, client_secret: clientSecret, code, redirect_uri: new URL('/api/meli/callback', req.url).toString() }),
    cache: 'no-store',
  })
  if (!tokenResponse.ok) return NextResponse.json({ error: 'MercadoLibre no aceptó el código de autorización.' }, { status: 502 })
  const token = await tokenResponse.json() as { access_token?: string; refresh_token?: string; expires_in?: number }
  if (!token.access_token || !token.refresh_token) return NextResponse.json({ error: 'MercadoLibre no devolvió los tokens esperados.' }, { status: 502 })
  await saveMeliOAuth({ accessToken: token.access_token, refreshToken: token.refresh_token, expiresAt: new Date(Date.now() + (token.expires_in ?? 21_600) * 1000).toISOString() })

  const response = new NextResponse('<!doctype html><meta charset="utf-8"><title>VARA conectado</title><h1>MercadoLibre quedó conectado a VARA.</h1><p>Ya podés cerrar esta pestaña y volver a VARA.</p>', { headers: { 'content-type': 'text/html; charset=utf-8' } })
  response.cookies.delete('meli_oauth_state')
  return response
}
