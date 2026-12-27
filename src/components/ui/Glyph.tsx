import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Ícono de línea de VARA (reemplaza a los emojis): trazo fino, redondeado, del color del tono.
 * Solo decorativo cuando acompaña un texto (aria-hidden); si es lo único que informa, pasale `label`.
 */
export type GlyphTone = 'ok' | 'warn' | 'risk' | 'info' | 'brand' | 'muted' | 'inherit'

const TONE: Record<GlyphTone, string> = {
  ok: 'text-emerald-600',
  warn: 'text-amber-600',
  risk: 'text-red-600',
  info: 'text-brand-600',
  brand: 'text-brand-600',
  muted: 'text-slate-400',
  inherit: '',
}

export function Glyph({ icon: Icon, tone = 'inherit', size = 16, label, className }: {
  icon: LucideIcon
  tone?: GlyphTone
  size?: number
  label?: string
  className?: string
}) {
  return (
    <Icon
      size={size}
      strokeWidth={1.75}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? 'img' : undefined}
      // Si quien lo usa pasa su propio color (text-…), manda ese y no el del tono.
      className={cn('inline-block flex-shrink-0 align-[-0.2em]', !className?.includes('text-') && TONE[tone], className)}
    />
  )
}
