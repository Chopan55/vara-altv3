'use client'
import { useEffect, useRef } from 'react'

/**
 * Video corto, mudo y en bucle. Solo se reproduce mientras está a la vista.
 * Con «reducir movimiento» o «ahorro de datos» no se descarga: queda la imagen de respaldo (poster).
 * Es decorativo: sin sonido y sin texto adentro (aria-hidden).
 */
export function LoopVideo({ src, poster, className = '', loop = true }: {
  src: string
  poster?: string
  className?: string
  /** `false`: se ve una vez por cada entrada en pantalla y queda en el último cuadro. */
  loop?: boolean
}) {
  const ref = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
    if (reduce || saveData) return // queda la imagen de respaldo, sin descargar el video
    el.muted = true
    if (typeof IntersectionObserver === 'undefined') { el.src = src; el.play().catch(() => {}); return }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        if (!el.getAttribute('src')) el.src = src // recién ahora se descarga
        el.play().catch(() => {})
      }
      else el.pause()
    }, { threshold: 0.2 })
    io.observe(el)
    return () => io.disconnect()
  }, [src])

  return (
    <video
      ref={ref}
      className={className}
      poster={poster}
      muted loop={loop} playsInline preload="metadata"
      aria-hidden="true" tabIndex={-1}
    />
  )
}
