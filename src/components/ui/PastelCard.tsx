import { cn } from '@/lib/utils'

const TONE = {
  lilac: 'bg-pastel-lilac',
  rose: 'bg-pastel-rose',
  sky: 'bg-pastel-sky',
  mint: 'bg-pastel-mint',
  sand: 'bg-pastel-sand',
} as const
export type PastelTone = keyof typeof TONE

/** Tarjeta pastel con borde inferior grueso oscuro («pegado»). Una por función; texto siempre ink. */
export function PastelCard({ tone = 'lilac', children, className, as: Tag = 'div' }: {
  tone?: PastelTone
  children: React.ReactNode
  className?: string
  as?: 'div' | 'article' | 'li'
}) {
  return (
    <Tag className={cn('rounded-[var(--radius-panel)] border-b-[length:var(--stick-width)] border-night p-6 text-ink', TONE[tone], className)}>
      {children}
    </Tag>
  )
}
