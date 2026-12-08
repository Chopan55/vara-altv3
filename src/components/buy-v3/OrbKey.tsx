'use client'

import { useEffect, useRef, type MutableRefObject } from 'react'
import type { OrbState } from './orb'

/**
 * Llavecita en el centro del orbe: llave blanca con carita, sin nada sobre los ojos que parezca ceño.
 * Late con el volumen de la voz (levelRef) y se queda quieta si la persona pidió menos movimiento.
 * Es decorativa: no cambia lo que dice el análisis.
 */
export function OrbKey({ size, state, levelRef }: { size: number; state: OrbState; levelRef?: MutableRefObject<number> }) {
  const box = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = box.current
    if (!el) return
    const reset = () => { el.style.transform = '' }
    // Solo late mientras suena o escucha; quieta no gasta nada. Se frena con la pestaña oculta y con «reducir movimiento» (en vivo).
    if (!levelRef || (state !== 'speaking' && state !== 'listening')) { reset(); return }
    let mq: MediaQueryList | null = null
    try { mq = window.matchMedia('(prefers-reduced-motion: reduce)') } catch { /* sin matchMedia */ }
    let raf = 0
    let smooth = 0
    const stop = () => { cancelAnimationFrame(raf); raf = 0 }
    const tick = () => {
      smooth += ((levelRef.current ?? 0) - smooth) * 0.2
      el.style.transform = `scale(${(1 + Math.min(1, smooth) * 0.16).toFixed(3)})`
      raf = requestAnimationFrame(tick)
    }
    const sync = () => {
      stop()
      if (mq?.matches || document.hidden) { reset(); return }
      raf = requestAnimationFrame(tick)
    }
    sync()
    mq?.addEventListener?.('change', sync)
    document.addEventListener('visibilitychange', sync)
    return () => { stop(); reset(); mq?.removeEventListener?.('change', sync); document.removeEventListener('visibilitychange', sync) }
  }, [levelRef, state])

  const w = Math.round(size * 0.4)
  return (
    <span ref={box} aria-hidden="true" data-state={state}
      style={{ position: 'absolute', left: '50%', top: '50%', width: w, height: w * 1.3, marginLeft: -w / 2, marginTop: -(w * 1.3) / 2, pointerEvents: 'none', willChange: 'transform' }}>
      <svg viewBox="-6.5 -8.5 120 156" width="100%" height="100%" fill="none" className={state === 'thinking' ? 'vara-wobble' : undefined}
        style={{ filter: 'drop-shadow(0 2px 8px rgba(40,30,120,.35))' }}>
        <rect x="53" y="72" width="14" height="62" rx="7" fill="#fff" />
        <rect x="64" y="104" width="18" height="9" rx="3.5" fill="#fff" />
        <rect x="64" y="119" width="12" height="9" rx="3.5" fill="#fff" />
        <circle cx="60" cy="40" r="35" fill="#fff" />
        <circle cx="60" cy="40" r="26" fill="#5b5ceb" fillOpacity="0.9" />
        <g className="vara-blink" style={{ transformOrigin: '60px 40px' }}>
          <ellipse cx="50" cy="38" rx="3.8" ry="5.2" fill="#fff" />
          <ellipse cx="70" cy="38" rx="3.8" ry="5.2" fill="#fff" />
        </g>
        <path d="M52 50 Q60 58 68 50" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </span>
  )
}
