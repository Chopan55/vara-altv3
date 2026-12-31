'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

/**
 * Barra que acompaña al bajar por la portada: la acción principal siempre a mano.
 * En celular es solo el botón, en una línea, para tapar lo menos posible del texto.
 * Aparece recién después del hero (ahí ya está el campo para pegar el link) y se esconde
 * mientras se ve un bloque marcado con `data-hide-sticky-cta` (la medición de ejemplo), para no taparlo.
 */
export function StickyCta() {
  const [scrolled, setScrolled] = useState(false)
  const [covering, setCovering] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 900)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    const blocks = Array.from(document.querySelectorAll('[data-hide-sticky-cta]'))
    const visible = new Set<Element>()
    const io = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target)
        else visible.delete(e.target)
      }
      setCovering(visible.size > 0)
    })
    blocks.forEach(b => io?.observe(b))
    return () => {
      window.removeEventListener('scroll', onScroll)
      io?.disconnect()
    }
  }, [])
  const show = scrolled && !covering

  const toHero = () => {
    const input = document.getElementById('hero-url')
    if (!input) return
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    input.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' })
    ;(input as HTMLInputElement).focus({ preventScroll: true })
  }

  return (
    <div aria-hidden={!show} inert={!show}
      className={`fixed inset-x-0 bottom-3 z-40 flex justify-center pl-4 pr-20 sm:px-4 transition-all duration-300 print:hidden ${show ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-6 opacity-0'}`}>
      <div className="flex items-center gap-2 rounded-full border border-line bg-white/95 p-1.5 sm:w-full sm:max-w-md sm:p-2 shadow-lg backdrop-blur">
        <button type="button" onClick={toHero}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-action px-4 text-sm font-bold text-brand-950 hover:bg-action-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">
          Pegá el link del aviso <ArrowRight size={16} aria-hidden="true" />
        </button>
        <Link href="/casos/vicente-lopez"
          className="hidden min-h-11 items-center justify-center rounded-full px-3 sm:inline-flex text-sm font-semibold text-brand-700 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">
          Ver ejemplo
        </Link>
      </div>
    </div>
  )
}
