import { cn } from '@/lib/utils'

interface ProgressProps {
  value: number
  size?: 'sm' | 'md'
  showLabel?: boolean
  /** `night`: sobre fondo noche, barra menta. */
  tone?: 'light' | 'night'
  className?: string
}

export function Progress({ value, size = 'md', showLabel, tone = 'light', className }: ProgressProps) {
  const clamped = Math.min(100, Math.max(0, value))
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div className={cn('flex-1 rounded-full overflow-hidden', tone === 'night' ? 'bg-white/15' : 'bg-line', size === 'sm' ? 'h-1.5' : 'h-2')}>
        <div
          className={cn('h-full rounded-full transition-all duration-500', tone === 'night' ? 'bg-mint' : 'bg-brand-700')}
          style={{ width: `${clamped}%` }}
        />
      </div>
      {showLabel && <span className="text-xs font-semibold text-slate-500 w-8 text-right">{clamped}%</span>}
    </div>
  )
}
