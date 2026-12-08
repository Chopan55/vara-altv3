import Image from 'next/image'

/** Dos cuadros suaves: Clavi saluda y parpadea sin mover todo el cuerpo. */
export function ClaviAnimated({ className = '' }: { className?: string }) {
  return (
    <span className={`clavi-animated ${className}`} aria-hidden="true">
      <Image src="/vara/clavi.png" alt="" fill sizes="160px" priority className="clavi-frame clavi-frame-a object-contain" />
      <Image src="/vara/clavi-blink.png" alt="" fill sizes="160px" className="clavi-frame clavi-frame-b object-contain" />
    </span>
  )
}
