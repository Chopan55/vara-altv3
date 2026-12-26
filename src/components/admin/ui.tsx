'use client'
import { Lock } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ERROR_TEXT, type AdminError, type AccountStatus, type BillingStatus, type PlanId } from '@/lib/supabase/adminAccounts'

export function Loading() {
  return (
    <div role="status" aria-label="Cargando" className="animate-pulse space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[0, 1, 2, 3].map(i => <div key={i} className="h-[132px] rounded-[var(--radius-panel)] bg-cream-line/60" />)}</div>
      <div className="h-64 rounded-[var(--radius-panel)] bg-cream-line/60" />
      <span className="sr-only">Cargando</span>
    </div>
  )
}

export function ErrorBox({ error, message }: { error: AdminError; message?: string }) {
  return (
    <div role="alert" className="flex min-h-[40vh] items-center justify-center px-4 text-center">
      <div><Lock size={26} className="mx-auto text-slate-300" aria-hidden="true" />
        <p className="mt-2 text-sm text-slate-600">{error === 'FAILED' || error === 'INVALID' ? (message || ERROR_TEXT[error]) : ERROR_TEXT[error]}</p></div>
    </div>
  )
}

export function Page({ title, subtitle, actions, children, wide }: {
  title: string; subtitle?: string; actions?: React.ReactNode; children: React.ReactNode; wide?: boolean
}) {
  return (
    <main id="main-content" tabIndex={-1} className={cn('mx-auto w-full px-4 py-6 sm:px-8 sm:py-8', wide ? 'max-w-[1240px]' : 'max-w-4xl')}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[28px] font-extrabold tracking-tight text-ink">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        </div>
        {actions}
      </div>
      <div className="mt-6">{children}</div>
    </main>
  )
}

export function Card({ title, subtitle, aside, children, className }: {
  title?: string; subtitle?: string; aside?: React.ReactNode; children: React.ReactNode; className?: string
}) {
  return (
    <section className={cn('min-w-0 rounded-[var(--radius-panel)] border border-cream-line bg-white p-5', className)}>
      {(title || aside) && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-sm font-semibold text-slate-900">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          {aside}
        </div>
      )}
      {children}
    </section>
  )
}

export function PeriodPicker({ value, onChange, options = [7, 30, 90, 365] }: { value: number; onChange: (n: number) => void; options?: number[] }) {
  return (
    <div className="inline-flex rounded-full border border-slate-200 bg-white p-0.5 shadow-card" role="group" aria-label="Período">
      {options.map(p => (
        <button key={p} type="button" onClick={() => onChange(p)} aria-pressed={value === p}
          className={cn('rounded-full px-3 py-1.5 text-xs font-semibold transition-colors',
            value === p ? 'bg-night text-white' : 'text-slate-600 hover:bg-slate-100')}>
          {p === 0 ? 'Todo' : p === 365 ? '1 año' : `${p} días`}
        </button>
      ))}
    </div>
  )
}

const STATUS: Record<AccountStatus, { label: string; cls: string }> = {
  active: { label: 'Activa', cls: 'bg-emerald-50 text-emerald-700' },
  suspended: { label: 'Suspendida', cls: 'bg-amber-50 text-amber-700' },
  deleted: { label: 'Desactivada', cls: 'bg-slate-200 text-slate-600' },
}
export function StatusBadge({ status }: { status: AccountStatus }) {
  const s = STATUS[status]
  return <span className={cn('inline-block rounded-md px-1.5 py-0.5 text-[11px] font-semibold', s.cls)}>{s.label}</span>
}

export const PLAN_LABEL: Record<PlanId, string> = { none: 'Sin plan', essential: 'Essential', plus: 'Plus', premium: 'Premium' }
export const BILLING_LABEL: Record<BillingStatus, string> = {
  free_beta: 'Beta gratuita', trial: 'Prueba', active: 'Activo', past_due: 'Con deuda', canceled: 'Cancelado',
}
export const ROLE_LABEL = { CLIENT: 'Cliente', PARTNER: 'Visit Partner', ADMIN: 'Administrador' } as const

export const fieldCls = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20'
export const btnPrimary = 'inline-flex items-center justify-center gap-1.5 rounded-full bg-brand-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-600 disabled:opacity-50'
export const btnGhost = 'inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-slate-300 disabled:opacity-50'
export const btnDanger = 'inline-flex items-center justify-center gap-1.5 rounded-full border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50'
