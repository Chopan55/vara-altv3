import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { isPublicPath, loginPathFor } from '@/lib/auth/routeAccess'
import { exampleById } from '@/data/exampleListing'
import { legacyRedirectTarget } from '@/lib/site'

/**
 * Refresca el token de sesión en cada request.
 * Sin esto la sesión se corta sola cuando expira el access token.
 * No hace nada si Supabase todavía no está configurado.
 *
 * Migrado de middleware.ts → proxy.ts (Next.js 16: middleware está deprecado).
 * Ver: node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md
 */
export async function proxy(request: NextRequest) {
  // Direcciones viejas (vara-ar.vercel.app y otra) → itsvara.com, 308 permanente.
  // Va antes que todo, también antes de Supabase: no tiene sentido refrescar la sesión en el dominio viejo.
  const legacy = legacyRedirectTarget(request.headers?.get('host'), request.nextUrl?.pathname ?? '/', request.nextUrl?.search ?? '')
  if (legacy) return NextResponse.redirect(legacy, 308)

  // Ejemplos viejos (/analizar?ejemplo=palermo, ?ejemplo=1, …) → página fija del caso, 301 permanente.
  // No depende de la sesión ni de Supabase.
  const caseRedirect = legacyExampleRedirect(request)
  if (caseRedirect) return caseRedirect

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  // Supabase renombró la clave pública a PUBLISHABLE_KEY; aceptamos ambos nombres.
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  if (!url || !anonKey) return NextResponse.next()

  let response = NextResponse.next({ request })

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(toSet) {
        // Paso 1: actualizar cookies en el request para que route handlers las lean.
        for (const { name, value } of toSet) {
          request.cookies.set(name, value)
        }
        // Paso 2: recrear la response con el request actualizado y copiar las cookies
        // en Set-Cookie para que el browser actualice su cookie store.
        // Ambos pasos son obligatorios: sin el paso 1 los server components no ven el
        // token nuevo; sin el paso 2 el browser sigue con el token viejo y la sesión
        // aparece como expirada en el siguiente tab o recarga.
        response = NextResponse.next({ request })
        for (const { name, value, options } of toSet) {
          response.cookies.set(name, value, options)
        }
      },
    },
  })

  // Dispara el refresh del token contra el servidor de Supabase.
  // getUser() valida el JWT y rota el refresh token si está cerca de expirar.
  // No reemplazar por getSession() (no valida contra el servidor) ni por getClaims()
  // (solo decodifica el JWT local, no lo rota).
  const { data: { user } } = await supabase.auth.getUser()

  // Los route handlers aplican su propio contrato JSON (401/403) con
  // requireAuth/requireAiAccess. No convertir esos errores en una redirección HTML.
  const pathname = request.nextUrl?.pathname ?? ''
  if (pathname.startsWith('/api/')) return response

  // La demo, Costos, Labs operativos, VARA Visit interno, Partners y el resto
  // de la plataforma no son contenido público: sin sesión vuelven al login.
  // Las páginas informativas quedan visibles para que la home pueda explicar el
  // producto sin abrir datos de cuenta.
  if (!user && !isPublicPath(pathname)) {
    const loginUrl = request.nextUrl.clone()
    loginUrl.pathname = loginPathFor(pathname)
    loginUrl.search = ''
    loginUrl.searchParams.set('next', `${request.nextUrl.pathname}${request.nextUrl.search}`)
    return NextResponse.redirect(loginUrl)
  }

  return response
}

/** /analizar?ejemplo=<caso> → /casos/<caso> (sin parámetros). Un ejemplo que no existe sigue en /analizar. */
export function legacyExampleRedirect(request: NextRequest): NextResponse | null {
  if (request.nextUrl?.pathname !== '/analizar') return null
  const example = exampleById(request.nextUrl.searchParams.get('ejemplo'))
  if (!example) return null
  const target = request.nextUrl.clone()
  target.pathname = `/casos/${example.id}`
  target.search = ''
  return NextResponse.redirect(target, 301)
}

export const config = {
  matcher: [
    // Todo menos estáticos, imágenes y archivos para buscadores e IA (robots, sitemap, llms.txt,
    // manifest, íconos e imágenes para compartir). isPublicPath los deja pasar igual por si alguno entra.
    '/((?!_next/static|_next/image|ocr-assets/v7/|video/ort/|favicon.ico|robots.txt|sitemap.xml|llms.txt|manifest.webmanifest|opengraph-image|twitter-image|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml|webmanifest|mp4|webm|mp3|onnx)$).*)',
  ],
}
