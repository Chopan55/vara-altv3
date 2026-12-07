'use client'
import { useEffect, useRef, useState } from 'react'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { dayLabel, delta, linePath, niceScale, pct, sum, xTickIndices } from '@/lib/admin/chartMath'

/**
 * Gráficos del admin, hechos a mano (sin dependencias): barras diarias, líneas con varias series,
 * mini-tendencias, embudo y barras de reparto. Todos tienen eje con valores, detalle al pasar el mouse
 * (o al enfocar con teclado) y una tabla oculta para lectores de pantalla.
 *
 * Colores: orden fijo de la paleta validada de datos (azul, aqua, violeta, naranja, magenta, verde).
 * El color identifica a la serie, nunca su posición: una serie siempre se pinta igual.
 */

export { delta }

export const PALETTE = {
  blue: 'var(--color-chart-blue)',
  aqua: 'var(--color-chart-aqua)',
  violet: 'var(--color-chart-violet)',
  orange: 'var(--color-chart-orange)',
  magenta: 'var(--color-chart-magenta)',
  green: 'var(--color-chart-green)',
} as const

export const fmtNum = (n: number | null | undefined) => (n ?? 0).toLocaleString('es-AR')
export const fmtMoney = (n: number, c: string) => `${c === 'MXN' ? 'MX$' : '$'} ${Math.round(n).toLocaleString('es-AR')}`
export const fmtDate = (s: string | null | undefined) => (s ? new Date(s).toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' }) : '—')
export const fmtDateTime = (s: string | null | undefined) => (s ? new Date(s).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' }) : '—')

/** Dónde poner el globito para que no se corte en los bordes: a la izquierda, centrado o a la derecha. */
function tipSide(i: number, n: number): 'left' | 'center' | 'right' {
  if (n < 8) return 'center'
  if (i < n * 0.18) return 'left'
  if (i > n * 0.82) return 'right'
  return 'center'
}
const TIP_POS = { left: 'left-0', center: 'left-1/2 -translate-x-1/2', right: 'right-0' } as const

function Tip({ children, side }: { children: React.ReactNode; side: 'left' | 'center' | 'right' }) {
  return (
    <div role="tooltip" className={cn('pointer-events-none absolute z-20 w-max max-w-[220px] rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs text-white shadow-lg', TIP_POS[side])}>
      {children}
    </div>
  )
}

function useWidth<T extends HTMLElement>(initial = 640) {
  const ref = useRef<T>(null)
  const [w, setW] = useState(initial)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([entry]) => setW(Math.max(240, Math.round(entry.contentRect.width))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}

/** Tabla equivalente del gráfico, solo para lectores de pantalla. */
function DataTable({ caption, days, columns }: { caption: string; days: string[]; columns: { name: string; values: number[] }[] }) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <thead><tr><th scope="col">Día</th>{columns.map(c => <th key={c.name} scope="col">{c.name}</th>)}</tr></thead>
      <tbody>{days.map((d, i) => <tr key={d + i}><th scope="row">{dayLabel(d)}</th>{columns.map(c => <td key={c.name}>{c.values[i] ?? 0}</td>)}</tr>)}</tbody>
    </table>
  )
}

function Empty({ text }: { text: string }) {
  return <div className="pointer-events-none absolute inset-0 flex items-center justify-center"><span className="rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-slate-400">{text}</span></div>
}

const AXIS = 'w-9 shrink-0 pr-2 text-right text-[10px] tabular-nums text-slate-400'

/** Barras por día: lo mejor para conteos chicos, donde una línea con picos engaña. */
export function BarChart({ values, days, name, color = PALETTE.blue, height = 176 }: {
  values: number[]; days: string[]; name: string; color?: string; height?: number
}) {
  const [hover, setHover] = useState<number | null>(null)
  const n = values.length
  const { max, ticks } = niceScale(Math.max(0, ...values))
  const total = sum(values)
  const xt = xTickIndices(n, 6)
  return (
    <figure className="select-none" aria-label={`${name}: ${fmtNum(total)} en el período`}>
      <div className="relative" style={{ height: height + 22 }}>
        <div className="absolute inset-x-0 top-0" style={{ height }}>
          {ticks.map(t => (
            <div key={t} className="absolute inset-x-0 flex items-center" style={{ bottom: `${(t / max) * 100}%`, transform: 'translateY(50%)' }}>
              <span className={AXIS}>{fmtNum(t)}</span>
              <div className={cn('h-px flex-1', t === 0 ? 'bg-slate-300' : 'bg-slate-100')} />
            </div>
          ))}
          <div className="absolute inset-y-0 left-9 right-0 flex items-end gap-[2px]" onPointerLeave={() => setHover(null)}>
            {values.map((v, i) => (
              <div key={i} tabIndex={0} role="img" aria-label={`${dayLabel(days[i] ?? '')}: ${v} ${name.toLowerCase()}`}
                className="relative flex h-full flex-1 items-end outline-none"
                onPointerEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)}>
                <div className="relative w-full rounded-t-[4px] transition-opacity duration-150"
                  style={{ height: v > 0 ? `${Math.max((v / max) * 100, 2.5)}%` : '2px', background: v > 0 ? color : 'var(--color-line)', opacity: hover === null || hover === i ? 1 : 0.4 }}>
                  {hover === i && (
                    <div className={cn('absolute bottom-full mb-1.5', TIP_POS[tipSide(i, n)], 'z-20')}>
                      <Tip side={tipSide(i, n)}><b className="block text-sm tabular-nums">{fmtNum(v)}</b><span className="text-slate-300">{name} · {dayLabel(days[i] ?? '')}</span></Tip>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
          {total === 0 && <Empty text="Sin actividad en este período" />}
        </div>
        <div className="absolute inset-x-0" style={{ top: height + 6 }}>
          <div className="relative ml-9 h-4">
            {xt.map(i => (
              <span key={i} className="absolute -translate-x-1/2 whitespace-nowrap text-[10px] text-slate-400"
                style={{ left: `${((i + 0.5) / n) * 100}%`, ...(i === 0 ? { transform: 'none' } : i === n - 1 ? { transform: 'translateX(-100%)' } : {}) }}>
                {dayLabel(days[i] ?? '')}
              </span>
            ))}
          </div>
        </div>
      </div>
      <DataTable caption={name} days={days} columns={[{ name, values }]} />
    </figure>
  )
}

/** `total`: el número de la leyenda cuando `values` está suavizado (si no, es la suma de `values`). */
export type LineSeries = { name: string; color: string; values: number[]; total?: number }

/** Varias series en una línea de tiempo, con leyenda, cruz que sigue el puntero y un solo globito con todas. */
export function MultiLineChart({ series, days, height = 220 }: { series: LineSeries[]; days: string[]; height?: number }) {
  const [wrap, width] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const n = days.length
  const padL = 36, padR = 10, padT = 10, padB = 24
  const innerW = Math.max(1, width - padL - padR)
  const innerH = height - padT - padB
  const { max, ticks } = niceScale(Math.max(0, ...series.flatMap(s => s.values)))
  const xAt = (i: number) => padL + (n > 1 ? (i * innerW) / (n - 1) : innerW / 2)
  const yAt = (v: number) => padT + innerH - (v / max) * innerH
  const xt = xTickIndices(n, Math.max(3, Math.floor(width / 110)))
  const empty = series.every(s => sum(s.values) === 0)

  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const rel = (e.clientX - box.left) / box.width
    setHover(Math.min(n - 1, Math.max(0, Math.round(rel * (n - 1)))))
  }
  const hx = hover === null ? 0 : xAt(hover)
  const flip = hover !== null && hx > width * 0.62

  return (
    <figure>
      <div className="mb-3 flex flex-wrap gap-x-5 gap-y-1" aria-hidden="true">
        {series.map(s => (
          <span key={s.name} className="inline-flex items-center gap-2 text-xs text-slate-600">
            <span className="h-[3px] w-4 rounded-full" style={{ background: s.color }} />{s.name}
            <b className="tabular-nums text-slate-900">{fmtNum(s.total ?? sum(s.values))}</b>
          </span>
        ))}
      </div>
      <div ref={wrap} className="relative" style={{ height }}>
        <svg width={width} height={height} className="block overflow-visible" role="img" aria-label={series.map(s => `${s.name}: ${s.total ?? sum(s.values)}`).join('; ')}>
          {ticks.map(t => (
            <g key={t}>
              <line x1={padL} x2={width - padR} y1={yAt(t)} y2={yAt(t)} stroke={t === 0 ? 'var(--color-line-strong)' : 'var(--color-surface-alt)'} />
              <text x={padL - 8} y={yAt(t) + 3} textAnchor="end" className="fill-slate-400 text-[10px] tabular-nums">{fmtNum(t)}</text>
            </g>
          ))}
          {xt.map(i => (
            <text key={i} x={xAt(i)} y={height - 6} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'} className="fill-slate-400 text-[10px]">{dayLabel(days[i] ?? '')}</text>
          ))}
          {series.map(s => {
            const pts = s.values.map((v, i) => [xAt(i), yAt(v)] as const)
            const last = pts[pts.length - 1]
            return (
              <g key={s.name}>
                <path d={linePath(pts)} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
                {last && hover === null && <circle cx={last[0]} cy={last[1]} r={4} fill={s.color} stroke="#fff" strokeWidth={2} />}
              </g>
            )
          })}
          {hover !== null && (
            <g>
              <line x1={hx} x2={hx} y1={padT} y2={padT + innerH} stroke="var(--color-ink-soft)" strokeDasharray="3 3" />
              {series.map(s => <circle key={s.name} cx={hx} cy={yAt(s.values[hover] ?? 0)} r={4.5} fill={s.color} stroke="#fff" strokeWidth={2} />)}
            </g>
          )}
          <rect x={padL} y={padT} width={innerW} height={innerH} fill="transparent" onPointerMove={onMove} onPointerLeave={() => setHover(null)} />
        </svg>
        {hover !== null && (
          <div role="tooltip" className="pointer-events-none absolute z-20 w-max rounded-lg bg-slate-900 px-3 py-2 text-xs text-white shadow-lg"
            style={{ top: padT, left: flip ? undefined : hx + 12, right: flip ? width - hx + 12 : undefined }}>
            <p className="mb-1 text-[11px] text-slate-300">{dayLabel(days[hover] ?? '')}</p>
            {series.map(s => (
              <p key={s.name} className="flex items-center gap-2">
                <span className="h-[3px] w-3 rounded-full" style={{ background: s.color }} />
                <b className="tabular-nums">{fmtNum(s.values[hover] ?? 0)}</b>
                <span className="text-slate-300">{s.name}</span>
              </p>
            ))}
          </div>
        )}
        {empty && <Empty text="Sin actividad en este período" />}
      </div>
      <DataTable caption="Actividad por día" days={days} columns={series.map(s => ({ name: s.name, values: s.values }))} />
    </figure>
  )
}

/** Mini-tendencia sin ejes, para dentro de una tarjeta de indicador. */
export function Sparkline({ values, color = PALETTE.blue, className }: { values: number[]; color?: string; className?: string }) {
  const w = 100, h = 32
  const max = Math.max(1, ...values)
  const n = values.length
  const pts = values.map((v, i) => [n > 1 ? (i * w) / (n - 1) : w / 2, h - 3 - (v / max) * (h - 8)] as const)
  const flat = sum(values) === 0
  const line = linePath(pts)
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className={cn('h-8 w-full', className)} aria-hidden="true">
      {!flat && n > 1 && <path d={`${line} L${w},${h} L0,${h} Z`} fill={color} opacity={0.1} />}
      <path d={line} fill="none" stroke={flat ? 'var(--color-line-strong)' : color} strokeWidth={1.75} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

export function DeltaBadge({ trend }: { trend: number | null | undefined }) {
  if (trend == null) return null
  const up = trend > 0, down = trend < 0
  const Icon = up ? ArrowUpRight : ArrowDownRight
  return (
    <span title="Segunda mitad del período contra la primera" className={cn('inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums',
      up ? 'bg-emerald-50 text-emerald-700' : down ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-500')}>
      {(up || down) && <Icon size={12} aria-hidden="true" />}
      {up ? '+' : ''}{trend}%
      <span className="sr-only">{up ? ' más que en la primera mitad del período' : down ? ' menos que en la primera mitad del período' : ' sin cambios entre las dos mitades del período'}</span>
    </span>
  )
}

export function Kpi({ label, value, sub, trend, tone, spark, sparkColor }: {
  label: string; value: React.ReactNode; sub?: string; trend?: number | null; tone?: 'warn' | 'ok'
  spark?: number[]; sparkColor?: string
}) {
  return (
    <div className="flex flex-col rounded-[var(--radius-panel)] border border-cream-line bg-white p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[13px] font-medium text-slate-500">{label}</p>
        <DeltaBadge trend={trend} />
      </div>
      <p className={cn('mt-2 text-[28px] font-bold leading-none tracking-tight tabular-nums', tone === 'warn' ? 'text-amber-600' : 'text-slate-900')}>{value}</p>
      {sub && <p className="mt-1.5 text-xs text-slate-500">{sub}</p>}
      {spark && <div className="mt-auto pt-3"><Sparkline values={spark} color={sparkColor} /></div>}
    </div>
  )
}

export type FunnelRow = { key: string; label: string; count: number; fromPrevious: number | null; fromVisitors: number | null }

/** Embudo: cada paso es una barra proporcional al paso más grande (normalmente el primero). Apilado (no en columnas) para que entre en cualquier ancho. */
export function FunnelChart({ rows }: { rows: FunnelRow[] }) {
  const max = Math.max(1, ...rows.map(r => r.count))
  const pctText = (v: number | null) => (v === null ? '—' : `${v.toLocaleString('es-AR')}%`)
  return (
    <ol className="space-y-4">
      {rows.map((r, i) => {
        const w = Math.max(r.count > 0 ? 2 : 0, (r.count / max) * 100)
        const prev = i > 0 ? rows[i - 1].count : 0
        const lost = i > 0 ? Math.max(0, prev - r.count) : 0
        const grew = i > 0 && r.count > prev
        return (
          <li key={r.key}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate text-sm text-slate-700"><span className="mr-1.5 text-xs text-slate-400">{i + 1}</span>{r.label}</span>
              <b className="shrink-0 text-base tabular-nums text-slate-900">{fmtNum(r.count)}</b>
            </div>
            <div className="mt-1.5 h-2.5 rounded-full bg-slate-100" role="img" aria-label={i === 0 ? `${r.label}: ${fmtNum(r.count)}, punto de partida` : `${r.label}: ${fmtNum(r.count)}, ${pctText(r.fromVisitors)} de las visitas`}>
              <div className="h-2.5 rounded-full transition-[width] duration-300" style={{ width: `${w}%`, background: PALETTE.blue, opacity: 1 - i * 0.12 }} />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {i === 0 ? 'Punto de partida' : (
                grew ? <span className="text-amber-700">Subió respecto del paso anterior: revisá cómo se cuenta este dato.</span> : <><b className="tabular-nums text-slate-800">{pctText(r.fromPrevious)}</b> sigue del paso anterior
                  {lost > 0 && <> · <span className="tabular-nums">{fmtNum(lost)}</span> se pierden acá</>}
                  {i > 1 && <> · <span className="tabular-nums">{pctText(r.fromVisitors)}</span> de las visitas</>}</>
              )}
            </p>
          </li>
        )
      })}
    </ol>
  )
}

/** Reparto: una barra horizontal por categoría, ordenadas de mayor a menor, con el porcentaje del total. */
export function ShareBars({ rows, color = PALETTE.violet, empty = 'Sin datos todavía.' }: {
  rows: { label: string; value: number }[]; color?: string; empty?: string
}) {
  const total = sum(rows.map(r => r.value))
  const max = Math.max(1, ...rows.map(r => r.value))
  if (rows.length === 0 || total === 0) return <p className="text-sm text-slate-500">{empty}</p>
  return (
    <ul className="space-y-3">
      {[...rows].sort((a, b) => b.value - a.value).map(r => (
        <li key={r.label}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate text-slate-700">{r.label}</span>
            <span className="shrink-0 tabular-nums"><b className="text-slate-900">{fmtNum(r.value)}</b> <span className="text-xs text-slate-400">{pct(r.value, total)}%</span></span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full" style={{ width: `${Math.max(2, (r.value / max) * 100)}%`, background: color }} /></div>
        </li>
      ))}
    </ul>
  )
}
