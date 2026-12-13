import { NextResponse } from 'next/server'
import crypto from 'node:crypto'
import { meliAdminAllowed } from '@/lib/meli/requireAdmin'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  if (!await meliAdminAllowed()) return NextResponse.json({ error: 'Se necesita una sesión de administrador de VARA.' }, { status: 401 })
  const clientId = process.env.MELI_CLIENT_ID?.trim()
  if (!clientId) return NextResponse.json({ error: 'MercadoLibre no está configurado.' }, { status: 503 })
  const state = crypto.randomBytes(24).toString('hex')
  const redirectUri = new URL('/api/meli/callback', req.url).toString()
  const url = new URL('https://auth.mercadolibre.com.ar/authorization')
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('client_id', clientId)
  url.searchParams.set('redirect_uri', redirectUri)
  url.searchParams.set('state', state)
  const response = NextResponse.redirect(url)
  response.cookies.set('meli_oauth_state', state, { httpOnly: true, secure: true, sameSite: 'lax', maxAge: 600, path: '/' })
  return response
}
