import { FaroAvatar } from '@/components/ai/FaroAvatar'

/** Compatibilidad de los puntos de entrada antiguos: Faro es la única mascota. */
export function LlavecitaMascot({ size = 64, className = '' }: { size?: number; className?: string }) {
  return <span className={className}><FaroAvatar size={size} /></span>
}
