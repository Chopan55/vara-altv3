import Link from 'next/link'
import { cn } from '@/lib/utils'

type Variant = 'primary' | 'sun' | 'outline' | 'dark' | 'secondary' | 'ghost'
type Size = 'md' | 'lg'

const VARIANT: Record<Variant, string> = {
  primary: 'bg-brand-900 text-white hover:bg-brand-600',
  // Amarillo de la landing de Visit Partner (elegido por Pancho el 26/12/2026): la acción principal sobre fondo noche. Una por pantalla.
  sun: 'bg-action text-brand-950 hover:bg-action-hover font-bold shadow-[0_10px_40px_-10px_rgba(252,211,77,0.7)]',
  // Compañero del amarillo sobre noche.
  outline: 'text-white ring-1 ring-white/30 hover:bg-white/10',
  dark: 'bg-night text-white hover:bg-night-soft',
  secondary: 'bg-white text-ink border border-line hover:border-brand-400 hover:text-brand-700',
  ghost: 'text-brand-700 hover:bg-brand-50',
}
const SIZE: Record<Size, string> = {
  md: 'min-h-11 px-5 py-2.5 text-sm',
  lg: 'min-h-12 px-7 py-3.5 text-base',
}

interface Props {
  href: string
  variant?: Variant
  size?: Size
  className?: string
  children: React.ReactNode
}

/** Botón-enlace de la marca. Un solo primario por vista; el resto, secondary o ghost. */
export function ButtonLink({ href, variant = 'primary', size = 'md', className, children }: Props) {
  return (
    <Link
      href={href}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2',
        VARIANT[variant], SIZE[size], className,
      )}
    >
      {children}
    </Link>
  )
}

interface BtnProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
}

/** Botón de acción (no navega). Mismas variantes que ButtonLink; táctil mínimo 44 px. */
export function Button({ variant = 'primary', size = 'md', className, type = 'button', ...rest }: BtnProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2',
        VARIANT[variant], SIZE[size], className,
      )}
      {...rest}
    />
  )
}
