import { cn } from '@/lib/utils'

/** Etiqueta corta sobre un titular. Una por sección, en minúscula y sin tracking: ancla, no grita. */
export function Eyebrow({ children, tone = 'brand', className }: { children: React.ReactNode; tone?: 'brand' | 'accent' | 'light'; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold',
        tone === 'brand' && 'bg-teal-50 text-teal-800',
        tone === 'accent' && 'bg-accent-soft text-teal-800',
        tone === 'light' && 'bg-white/10 px-3.5 py-1.5 text-emerald-200 ring-1 ring-white/15',
        className,
      )}
    >
      {children}
    </span>
  )
}
