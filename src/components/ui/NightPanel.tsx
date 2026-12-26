import type { ReactNode } from 'react'
import { NightGlow } from '@/components/ui/NightGlow'
import { cn } from '@/lib/utils'

/** Encabezado de una pantalla de la app sobre fondo noche: la versión chica del hero de Visit Partner. */
export function NightPanel({ eyebrow, title, lead, className, children }: {
  eyebrow?: string
  title: ReactNode
  lead?: ReactNode
  className?: string
  children?: ReactNode
}) {
  return (
    <header className={cn('on-night relative isolate overflow-hidden rounded-[var(--radius-card)] bg-brand-950 p-6 text-white sm:p-8', className)}>
      <NightGlow soft />
      {eyebrow && <p className="text-sm font-semibold text-mint">{eyebrow}</p>}
      <h1 className={cn('text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl', eyebrow && 'mt-1.5')}>{title}</h1>
      {lead && <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/80">{lead}</p>}
      {children}
    </header>
  )
}
