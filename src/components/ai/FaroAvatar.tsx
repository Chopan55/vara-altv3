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
        <span className="faro-motion"><Image src="/vara/faro/faro.svg" alt="" width={107} height={180} unoptimized className="faro-art h-full w-auto object-contain" /></span>
        {state === 'speaking' && audio && <span className="faro-mouth" /> }
      </span>
      <style jsx>{`
        .faro-voice { transform: scale(var(--faro-voice, 1)); }
        .faro-mouth { position: absolute; left: 50%; top: 29%; width: 10%; height: 4%; border-radius: 50%; background: #49331e; opacity: var(--faro-mouth, 0); transform: translate(-50%, -50%) scaleY(var(--faro-mouth, 0)); pointer-events: none; }
        .faro-art { animation: faro-float 3.5s ease-in-out infinite; }
        [data-faro-state="listening"] .faro-art { animation: faro-listen 3s ease-in-out infinite; }
        [data-faro-state="thinking"] .faro-art { animation: faro-think 2s ease-in-out infinite; }
        [data-faro-state="speaking"] .faro-art { animation: none; }
        [data-faro-state="error"] .faro-art { animation: none; }
        @keyframes faro-float { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-3%) } }
        @keyframes faro-listen { 0%,100% { transform: rotate(3deg) } 50% { transform: rotate(6deg) translateY(-2%) } }
        @keyframes faro-think { 0%,100% { transform: rotate(-4deg) } 50% { transform: rotate(3deg) translateY(-3%) } }
        @media (prefers-reduced-motion: reduce) { .faro-art { animation: none !important; } .faro-voice { transform: none !important; } .faro-mouth { display: none; } }
      `}</style>
    </span>
  )
}
