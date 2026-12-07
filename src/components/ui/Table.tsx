import { cn } from '@/lib/utils'

/** Tabla con scroll horizontal en pantallas chicas (no rompe el ancho de la página). */
export function Table({ caption, head, children, className }: { caption: string; head: string[]; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('overflow-x-auto rounded-[var(--radius-card)] border border-cream-line bg-white', className)}>
      <table className="w-full min-w-[32rem] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-cream-deep text-ink">
          <tr>{head.map(h => <th key={h} scope="col" className="px-4 py-3 font-semibold">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-cream-line text-ink">{children}</tbody>
      </table>
    </div>
  )
}
