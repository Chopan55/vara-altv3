'use client'
import { useEffect, useState } from 'react'

/**
 * Video de fondo en bucle. Solo se carga si hay pantalla ancha, la persona no pidió menos movimiento
 * y no está ahorrando datos ni tiene conexión lenta. Sin eso, queda la foto de respaldo (el que lo renderiza).
 */
export function LoopBackground({ src, className }: { src: string; className?: string }) {
  const [ok, setOk] = useState(false)
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    const wide = window.matchMedia('(min-width: 1024px)')
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
    const slow = !!conn && (conn.saveData === true || conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g')
    const update = () => setOk(!reduce.matches && wide.matches && !slow)
    update()
    reduce.addEventListener('change', update)
    wide.addEventListener('change', update)
    return () => { reduce.removeEventListener('change', update); wide.removeEventListener('change', update) }
  }, [])
  if (!ok) return null
  return <video aria-hidden="true" tabIndex={-1} src={src} muted loop autoPlay playsInline preload="auto" disablePictureInPicture className={className} />
}
