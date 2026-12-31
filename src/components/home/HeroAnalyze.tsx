'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AlertCircle, ArrowRight, Link2 } from 'lucide-react'

/** Acepta "zonaprop.com.ar/..." sin https:// y descarta lo que no es un link. */
export function normalizeListingUrl(raw: string): string | null {
  const t = raw.trim()
  if (!t) return null
  const withScheme = /^https?:\/\//i.test(t) ? t : `https://${t}`
  try {
    const u = new URL(withScheme)
    if (!u.hostname.includes('.') || /\s/.test(t)) return null
    return u.toString()
  } catch {
    return null
  }
}

/**
 * La puerta de entrada: pegás el link del aviso y vas directo al análisis.
 * Sin cuenta ni formularios. `children` va entre el campo y los enlaces (en la portada, el botón del video).
 */
export function HeroAnalyze({ children }: { children?: React.ReactNode }) {
  const router = useRouter()
  const [url, setUrl] = useState('')
  const [error, setError] = useState<string | null>(null)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = normalizeListingUrl(url)
    if (!clean) return setError('Pegá el enlace completo del anuncio (por ejemplo, el de Zonaprop o Inmuebles24).')
    setError(null)
    router.push(`/analizar?url=${encodeURIComponent(clean)}`)
  }

  return (
    <div className="mt-9 max-w-2xl text-left">
      <form onSubmit={submit} className="flex flex-col gap-2 rounded-[1.75rem] bg-white p-2 shadow-2xl transition-shadow focus-within:ring-2 focus-within:ring-action sm:rounded-full sm:flex-row">
        <label htmlFor="hero-url" className="sr-only">Enlace del anuncio</label>
        <div className="flex min-w-0 flex-1 items-center gap-2 px-3">
          <Link2 size={18} className="flex-shrink-0 text-ink-soft" aria-hidden="true" />
          <input
            id="hero-url"
            value={url}
            onChange={e => { setUrl(e.target.value); if (error) setError(null) }}
            type="text"
            inputMode="url"
            autoComplete="off"
            placeholder="Pegá el enlace del anuncio"
            aria-invalid={!!error}
            aria-describedby={error ? 'hero-url-error' : 'hero-url-hint'}
            className="min-w-0 flex-1 bg-transparent py-3 text-base text-ink outline-none focus-visible:!outline-none placeholder:text-ink-soft"
          />
        </div>
        <button type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-action px-6 py-3.5 text-base font-bold text-brand-950 transition-colors hover:bg-action-hover">
          Ver cuánto cuesta <ArrowRight size={18} aria-hidden="true" />
        </button>
      </form>
      {error ? (
        <p id="hero-url-error" role="alert" className="mt-2 flex items-start gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-800">
          <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />{error}
        </p>
      ) : (
        <p id="hero-url-hint" className="mt-2 px-1 text-sm text-slate-300">
          Gratis y sin cuenta. Anuncios de Argentina y México. Si un portal impide leer el enlace, pegá el texto o ingresá el precio.
        </p>
      )}
      {children}
      {/* Para seguir una operación (compra o venta) se entra con la cuenta: el único acceso de clientes es Entrar. */}
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium">
        <Link href="/login" className="text-white hover:underline">Entrar</Link>
        <Link href="/analizar" className="text-white hover:underline">No tengo el enlace</Link>
        <Link href="/casos/vicente-lopez" className="text-white hover:underline">Ver un ejemplo real</Link>
        <Link href="#como-funciona" className="text-slate-300 hover:text-white">Ver cómo funciona</Link>
      </div>
    </div>
  )
}
