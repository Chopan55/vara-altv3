import { cn } from '@/lib/utils'
import { NightGlow } from '@/components/ui/NightGlow'

/** Franja noche con el título de una página pública. Va pegada debajo de PublicHeader. */
export function PageHero({ eyebrow, title, lead, width = 'max-w-3xl', children }: {
  eyebrow?: React.ReactNode
  title: React.ReactNode
  lead?: React.ReactNode
  width?: string
  children?: React.ReactNode
}) {
  return (
    <div className="on-night relative isolate overflow-hidden bg-brand-950 text-white">
      <NightGlow />
      <div className={cn('mx-auto px-5 pb-14 pt-10 md:pb-20 md:pt-14', width)}>
        {eyebrow && <p className="mb-3 text-sm font-semibold text-mint">{eyebrow}</p>}
        <h1 className="font-display text-4xl font-black leading-[1.06] tracking-tight text-balance md:text-5xl">{title}</h1>
        {lead && <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-300">{lead}</p>}
        {children && <div className="mt-7">{children}</div>}
      </div>
    </div>
  )
}
