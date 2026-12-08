import Image from 'next/image'

/** Clavi queda quieta: solo parpadean los ojos y saluda la mano. */
export function ClaviAnimated({ className = '' }: { className?: string }) {
  return (
    <span className={`clavi-animated ${className}`} aria-hidden="true">
      <Image src="/vara/clavi.png" alt="" fill sizes="160px" priority className="object-contain" />
      <Image src="/vara/clavi-blink.png" alt="" fill sizes="160px" className="clavi-overlay clavi-face-overlay object-contain" />
      <Image src="/vara/clavi-blink.png" alt="" fill sizes="160px" className="clavi-overlay clavi-hand-overlay object-contain" />
    </span>
  )
}
