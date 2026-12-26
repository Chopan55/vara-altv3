'use client'

import Image from 'next/image'
import './faro.css'
// The stylesheet honors prefers-reduced-motion for every animation.
import { useEffect, useRef, type MutableRefObject } from 'react'

export type FaroMood = 'idle' | 'listening' | 'thinking' | 'speaking' | 'error' | 'greeting' | 'confirmation'

/** Original approved artwork, animated independently of the existing chat and voice engine. */
export function FaroAvatar({ state = 'idle', size = 48, levelRef, audio = false }: {
  state?: FaroMood
  size?: number
  levelRef?: MutableRefObject<number>
  audio?: boolean
}) {
  const character = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const node = character.current
    if (!node || !audio || !levelRef) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    function update() {
      if (!node) return
      const level = reduced.matches ? 0 : Math.max(0, Math.min(1, levelRef?.current ?? 0))
      node.style.setProperty('--faro-voice', String(1 + level * 0.035))
      node.style.setProperty('--faro-mouth', String(level > 0.025 ? Math.min(1, level * 3) : 0))
      frame = requestAnimationFrame(update)
    }
    frame = requestAnimationFrame(update)
    return () => { cancelAnimationFrame(frame); node.style.removeProperty('--faro-voice'); node.style.removeProperty('--faro-mouth') }
  }, [audio, levelRef])
  return (
    <span aria-hidden="true" data-faro-state={state} className="faro-avatar inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <span ref={character} className="faro-voice relative inline-flex h-full items-center justify-center">
        <span className="faro-motion"><Image src="/vara/faro/faro.svg" alt="" width={107} height={180} unoptimized className="faro-art h-full w-auto object-contain" /><span className="faro-light" /></span>
        {state === 'speaking' && audio && <span className="faro-mouth" /> }
      </span>
    </span>
  )
}
