import Link from 'next/link'
import { VaraLogo } from '@/components/ui/VaraLogo'
import { ButtonLink } from '@/components/ui/Button'
import { cn } from '@/lib/utils'

/**
 * Encabezado de las páginas públicas: fondo noche, igual que la landing de Visit Partner.
 * `action` cambia el botón de la derecha (por defecto, Entrar).
 */
export function PublicHeader({ nav, action = { href: '/login', label: 'Entrar' }, className }: {
  nav?: { href: string; label: string }[]
  action?: { href: string; label: string }
  className?: string
}) {
  return (
    <header className={cn('on-night sticky top-0 z-50 bg-brand-950/95 text-white backdrop-blur-xl print:hidden', className)}>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
        <VaraLogo size={28} tone="light" />
        {nav && (
          <nav aria-label="Principal" className="hidden items-center gap-7 text-sm font-medium text-slate-200 md:flex">
            {nav.map(n => <Link key={n.href} href={n.href} className="transition-colors hover:text-white">{n.label}</Link>)}
          </nav>
        )}
        <ButtonLink href={action.href} variant="outline">{action.label}</ButtonLink>
      </div>
    </header>
  )
}
