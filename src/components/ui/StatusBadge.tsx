import { cn } from '@/lib/utils'

const TONE = {
  ok: 'bg-ok-soft text-green-800',
  warn: 'bg-warn-soft text-amber-900',
  danger: 'bg-danger-soft text-red-800',
  info: 'bg-pastel-sky text-sky-900',
  brand: 'bg-pastel-lilac text-brand-900',
  neutral: 'bg-cream-deep text-ink',
} as const

/** Estado de una operación o trámite. Siempre ícono-más-texto en el contenido: el color solo no alcanza. */
export function StatusBadge({ tone = 'neutral', children, className }: { tone?: keyof typeof TONE; children: React.ReactNode; className?: string }) {
  return <span className={cn('inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] px-3 py-1 text-xs font-semibold', TONE[tone], className)}>{children}</span>
}
