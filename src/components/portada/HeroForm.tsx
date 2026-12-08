'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { normalizeListingUrl } from '@/components/home/HeroAnalyze'

const COPY = {
  buy: { sub: 'Pegá el link de un aviso y Vara lo mide contra los parecidos de la zona.', lab: 'Link del aviso', ph: 'zonaprop.com.ar/…', go: 'Medir aviso' },
  sell: { sub: 'Pegá el link de un aviso parecido al tuyo y mirá a cuánto está el metro en la zona.', lab: 'Link de un aviso parecido', ph: 'argenprop.com/…', go: 'Medir aviso' },
} as const

/** Selector comprar/vender + campo de link. Un único botón primario: lleva a la medición que ya existe (/analizar). */
export function HeroForm() {
  const router = useRouter()
  const [mode, setMode] = useState<keyof typeof COPY>('buy')
  const [url, setUrl] = useState('')
  const [error, setError] = useState<string | null>(null)
  const c = COPY[mode]

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = normalizeListingUrl(url)
    if (!clean) { setError('Pegá el link completo del aviso (por ejemplo, el de Zonaprop o Inmuebles24).'); return }
    setError(null)
    router.push(`/analizar?url=${encodeURIComponent(clean)}`)
  }

  return (
    <>
      <p className="sub">{c.sub}</p>
      <div className="seg" role="group" aria-label="Qué querés hacer">
        <button type="button" aria-pressed={mode === 'buy'} onClick={() => setMode('buy')}>Quiero comprar</button>
        <button type="button" aria-pressed={mode === 'sell'} onClick={() => setMode('sell')}>Quiero vender</button>
      </div>
      <form onSubmit={submit} noValidate>
        <label className="lbl" htmlFor="portada-link">{c.lab}</label>
        <div className="field">
          <input className="inp" id="portada-link" type="url" inputMode="url" autoComplete="off" placeholder={c.ph}
            value={url} onChange={e => { setUrl(e.target.value); if (error) setError(null) }}
            aria-invalid={!!error} aria-describedby={error ? 'portada-error' : 'portada-help'} />
          <button className="btn" type="submit">{c.go}</button>
        </div>
        {error
          ? <p className="help" id="portada-error" role="alert" style={{ color: '#ffb48f' }}>{error}</p>
          : <p className="help" id="portada-help">Gratis, sin cuenta y sin comisión. Argentina y México.</p>}
      </form>
    </>
  )
}
