import { cn } from '@/lib/utils'

/** Gráficos livianos en SVG, sin dependencias: tendencia en área y tarjeta de indicador. */

export function TrendChart({ values, labels, color = '#2563eb', height = 120, label }: {
  values: number[]; labels?: string[]; color?: string; height?: number; label: string
}) {
  const w = 600
  const max = Math.max(1, ...values)
  const step = values.length > 1 ? w / (values.length - 1) : w
  const pts = values.map((v, i) => [i * step, height - 6 - (v / max) * (height - 16)] as const)
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const area = pts.length ? `${line} L${w},${height} L0,${height} Z` : ''
  const total = values.reduce((a, b) => a + b, 0)
  return (
    <figure>
      <svg viewBox={`0 0 ${w} ${height}`} className="w-full" preserveAspectRatio="none" role="img"
        aria-label={`${label}: ${total} en total, máximo diario ${max}`} style={{ height }}>
        <path d={area} fill={color} opacity="0.12" />
        <path d={line} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      </svg>
      {labels && labels.length > 1 && (
        <figcaption className="mt-1 flex justify-between text-[10px] text-slate-400">
          <span>{labels[0]}</span><span>{labels[labels.length - 1]}</span>
        </figcaption>
      )}
    </figure>
  )
}

/** Variación del último medio período contra el anterior. */
export function delta(values: number[]): number | null {
  if (values.length < 4) return null
  const h = Math.floor(values.length / 2)
  const prev = values.slice(0, h).reduce((a, b) => a + b, 0)
  const cur = values.slice(h).reduce((a, b) => a + b, 0)
  if (prev === 0) return cur === 0 ? 0 : null
  return Math.round(((cur - prev) / prev) * 100)
}

export function Kpi({ label, value, sub, trend, tone }: {
  label: string; value: React.ReactNode; sub?: string; trend?: number | null; tone?: 'warn' | 'ok'
}) {
  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-card">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={cn('mt-1 text-2xl font-extrabold tabular-nums', tone === 'warn' ? 'text-amber-700' : 'text-slate-900')}>{value}</p>
      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500">
        {trend != null && (
          <span className={cn('font-semibold', trend > 0 ? 'text-emerald-700' : trend < 0 ? 'text-red-600' : 'text-slate-400')}>
            {trend > 0 ? '▲' : trend < 0 ? '▼' : '='} {Math.abs(trend)}%
          </span>
        )}
        {sub && <span>{sub}</span>}
      </div>
    </div>
  )
}

export const fmtNum = (n: number | null | undefined) => (n ?? 0).toLocaleString('es-AR')
export const fmtMoney = (n: number, c: string) => `${c === 'MXN' ? 'MX$' : '$'} ${Math.round(n).toLocaleString('es-AR')}`
export const fmtDate = (s: string | null | undefined) => (s ? new Date(s).toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' }) : '—')
export const fmtDateTime = (s: string | null | undefined) => (s ? new Date(s).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' }) : '—')
