import { cn } from '@/lib/utils'

/** Pastilla (chip): etiquetas y filtros. Si es interactiva, usar `onClick` y `selected`. */
export function Chip({ children, selected, onClick, className }: {
  children: React.ReactNode
  selected?: boolean
  onClick?: () => void
  className?: string
}) {
  const base = 'inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] px-5 text-sm font-medium'
  if (!onClick) {
    return <span className={cn(base, 'min-h-8 bg-pastel-lilac text-brand-900', className)}>{children}</span>
  }
  return (
    <button
      type="button"
      aria-pressed={!!selected}
      onClick={onClick}
      className={cn(
        base, 'min-h-11 border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2',
        selected ? 'border-brand-700 bg-brand-700 text-white' : 'border-cream-line bg-white text-ink hover:border-brand-300',
        className,
      )}
    >
      {children}
    </button>
  )
}
