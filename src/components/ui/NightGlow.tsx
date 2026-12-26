import { cn } from '@/lib/utils'

/**
 * Luces difusas del fondo noche (azul a la izquierda, menta a la derecha), las mismas de la landing de Visit Partner.
 * El contenedor pone `relative isolate overflow-hidden bg-brand-950`; esto queda detrás de su contenido.
 */
export function NightGlow({ className, soft = false }: {
  className?: string
  /** Para espacios chicos (barra lateral, encabezados de pantalla): luces más chicas y tenues. */
  soft?: boolean
}) {
  if (soft) return (
    <div aria-hidden="true" className={cn('pointer-events-none absolute inset-0 -z-10 overflow-hidden', className)}>
      <div className="absolute -left-20 -top-24 h-64 w-64 rounded-full bg-glow-blue/35 blur-3xl" />
      <div className="absolute -bottom-24 -right-20 h-64 w-64 rounded-full bg-glow-mint/20 blur-3xl" />
    </div>
  )
  return (
    <div aria-hidden="true" className={cn('pointer-events-none absolute inset-0 -z-10 overflow-hidden', className)}>
      <div className="absolute -left-32 -top-40 h-[34rem] w-[34rem] rounded-full bg-glow-blue/40 blur-3xl" />
      <div className="absolute -right-24 top-10 h-[30rem] w-[30rem] rounded-full bg-glow-mint/25 blur-3xl" />
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent,rgba(24,26,58,0.9))]" />
    </div>
  )
}
