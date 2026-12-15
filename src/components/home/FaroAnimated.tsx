/* eslint-disable @next/next/no-img-element -- Faro usa GIFs animados que deben conservar sus frames. */
export type FaroState = 'idle' | 'listening' | 'thinking' | 'success' | 'calm'

export function FaroAnimated({ className = '', state = 'idle' }: { className?: string; state?: FaroState }) {
  const image = state === 'success' ? '/vara/faro/faro-lights.gif' : '/vara/faro/faro-idle-v2.gif'
  return <span className={`faro-animated faro-animated--${state} ${className}`} role="img" aria-label="Faro, la guía de VARA">
    <img src={image} alt="" aria-hidden="true" />
    <span className="faro-animated__halo" aria-hidden="true" />
  </span>
}
