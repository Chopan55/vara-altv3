'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from 'react'

/**
 * Movimiento de la portada. Una sola fuente de verdad: `still`.
 * - Arranca quieto si el sistema pide «reducir movimiento».
 * - El botón «Pausar movimiento» lo alterna (WCAG 2.2.2).
 * El servidor renderiza todo en su estado final: sin JS o sin movimiento, la portada se lee completa.
 */
const Ctx = createContext<{ still: boolean; toggle: () => void }>({ still: false, toggle: () => {} })

const RM = '(prefers-reduced-motion: reduce)'
const subscribeRM = (cb: () => void) => { const mq = matchMedia(RM); mq.addEventListener('change', cb); return () => mq.removeEventListener('change', cb) }

export function PortadaShell({ children }: { children: ReactNode }) {
  const system = useSyncExternalStore(subscribeRM, () => matchMedia(RM).matches, () => false)
  const [manual, setManual] = useState<boolean | null>(null)
  const still = manual ?? system
  const toggle = useCallback(() => setManual(!still), [still])
  return (
    <Ctx.Provider value={{ still, toggle }}>
      <div className={`portada${still ? ' still' : ''}`}>{children}</div>
    </Ctx.Provider>
  )
}

export function usePortadaMotion() {
  return useContext(Ctx)
}

export function PausarMovimiento() {
  const { still, toggle } = usePortadaMotion()
  return (
    <button className="motion" type="button" aria-pressed={still} onClick={toggle}>
      {still ? 'Activar movimiento' : 'Pausar movimiento'}
    </button>
  )
}

export type Step = [ms: number, run: () => void]
export interface LoopDef {
  /** Pasos del ciclo, en ms desde el inicio. El primero debe dejar todo en el estado de partida. */
  seq: () => Step[]
  /** Largo del ciclo en ms (después de esto se repite). */
  len: number
  /** Estado final, quieto. */
  final: () => void
}

/**
 * Corre un loop solo mientras está en pantalla (IntersectionObserver).
 * Fuera de pantalla, o con movimiento pausado, queda en el estado final.
 * Todo se hace con clases (transform/opacity en CSS): nada de re-render por cuadro.
 */
export function usePortadaLoop(ref: RefObject<HTMLElement | null>, make: () => LoopDef) {
  const { still } = usePortadaMotion()
  const makeRef = useRef(make)
  useEffect(() => { makeRef.current = make })

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const def = makeRef.current()
    let timers: ReturnType<typeof setTimeout>[] = []
    let running = false
    const stop = () => { timers.forEach(clearTimeout); timers = []; running = false }
    const run = () => {
      stop(); running = true
      timers = def.seq().map(([ms, fn]) => setTimeout(fn, ms))
      timers.push(setTimeout(() => { if (running) run() }, def.len))
    }
    if (still) { def.final(); return stop }
    def.final()
    const io = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (e.isIntersecting) { if (!running) run() } else { stop(); def.final() }
      }
    }, { threshold: 0.25 })
    io.observe(el)
    return () => { io.disconnect(); stop() }
  }, [ref, still])
}
