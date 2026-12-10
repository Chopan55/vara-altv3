import Image from 'next/image'

export type ClaviMood = 'friendly' | 'firm' | 'difficult' | 'collaborative' | 'caution'
export type ClaviState = 'idle' | 'listening' | 'thinking' | 'speaking'

/** Clavi v2: cuerpo estable; solo ojos y mano cambian de cuadro. */
export function ClaviAnimated({ className = '', mood = 'friendly', state = 'idle' }: {
  className?: string
  mood?: ClaviMood
  state?: ClaviState
}) {
  return (
    <span className={`clavi-animated ${className}`} data-mood={mood} data-state={state} role="img" aria-label="Clavi, la guía de VARA">
      <Image src="/vara/clavi-v2.png" alt="" fill sizes="160px" priority className="object-contain" />
      <Image src="/vara/clavi-v2-blink.png" alt="" fill sizes="160px" className="clavi-v2-face object-contain" />
      <Image src="/vara/clavi-v2-blink.png" alt="" fill sizes="160px" className="clavi-v2-hand object-contain" />
    </span>
  )
}
