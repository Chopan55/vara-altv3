import { cn } from '@/lib/utils'

/** Reserva de espacio mientras llega un dato real. No simula contenido; respeta «menos movimiento» (globals.css). */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('vara-shimmer rounded-[var(--radius-btn)]', className)} />
}
