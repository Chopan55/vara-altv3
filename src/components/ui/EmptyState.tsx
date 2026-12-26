import type { LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

/**
 * Estado vacío que enseña: ícono en un círculo suave, un título, qué va a pasar acá y UNA acción principal
 * (más un enlace alternativo). Mismo patrón en todas las pantallas para que se sienta un solo producto.
 */
export function EmptyState({ icon: Icon, title, description, primary, secondary, className, as: Heading = 'h2' }: {
  icon: LucideIcon
  title: string
  description: string
  primary?: { label: string; href: string }
  secondary?: { label: string; href: string }
  className?: string
  /** Nivel del título: h1 solo cuando la pantalla no tiene otro (por ejemplo, la 404). */
  as?: 'h1' | 'h2'
}) {
  return (
    <div className={cn('rounded-3xl border border-cream-line bg-white p-8 text-center', className)}>
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand-50">
        <Icon size={26} strokeWidth={1.75} className="text-brand-600" aria-hidden="true" />
      </div>
      <Heading className="text-xl font-bold text-slate-900 [font-family:var(--font-family-serif)]">{title}</Heading>
      <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-slate-600">{description}</p>
      {(primary || secondary) && (
        <div className="mt-5 flex flex-col items-center justify-center gap-2 sm:flex-row">
          {primary && (
            <Link href={primary.href} className="inline-flex min-h-11 items-center justify-center rounded-full bg-brand-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
              {primary.label}
            </Link>
          )}
          {secondary && (
            <Link href={secondary.href} className="inline-flex min-h-11 items-center justify-center rounded-full px-4 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
              {secondary.label}
            </Link>
          )}
        </div>
      )}
    </div>
  )
}
