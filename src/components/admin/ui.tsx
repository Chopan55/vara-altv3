'use client'
import { Loader2, Lock } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ERROR_TEXT, type AdminError, type AccountStatus, type BillingStatus, type PlanId } from '@/lib/supabase/adminAccounts'

export function Loading() {
  return <div role="status" className="flex min-h-[40vh] items-center justify-center"><Loader2 size={22} className="animate-spin text-slate-300" aria-label="Cargando" /></div>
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
    <main className={cn('mx-auto px-4 py-6', wide ? 'max-w-6xl' : 'max-w-4xl')}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        </div>
        {actions}
      </div>
      <div className="mt-5">{children}</div>
    </main>
  )
}

export function Card({ title, children, className }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card', className)}>
      {title && <h2 className="mb-3 text-sm font-bold text-slate-800">{title}</h2>}
      {children}
    </section>
  )
}

export function PeriodPicker({ value, onChange, options = [7, 30, 90, 365] }: { value: number; onChange: (n: number) => void; options?: number[] }) {
  return (
    <div className="flex gap-2" role="group" aria-label="Período">
      {options.map(p => (
        <button key={p} type="button" onClick={() => onChange(p)} aria-pressed={value === p}
          className={cn('rounded-full border px-3 py-1.5 text-xs font-semibold',
            value === p ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300')}>
          {p === 365 ? '1 año' : `${p} días`}
        </button>
      ))}
    </div>
  )
}

const STATUS: Record<AccountStatus, { label: string; cls: string }> = {
  active: { label: 'Activa', cls: 'bg-emerald-50 text-emerald-700' },
  suspended: { label: 'Suspendida', cls: 'bg-amber-50 text-amber-700' },
  deleted: { label: 'De baja', cls: 'bg-slate-200 text-slate-600' },
}
export function StatusBadge({ status }: { status: AccountStatus }) {
  const s = STATUS[status]
  return <span className={cn('inline-block rounded-md px-1.5 py-0.5 text-[11px] font-semibold', s.cls)}>{s.label}</span>
}

export const PLAN_LABEL: Record<PlanId, string> = { none: 'Sin plan', essential: 'Essential', plus: 'Plus', premium: 'Premium' }
export const BILLING_LABEL: Record<BillingStatus, string> = {
  free_beta: 'Beta gratis', trial: 'Prueba', active: 'Activo', past_due: 'Con deuda', canceled: 'Cancelado',
}
export const ROLE_LABEL = { CLIENT: 'Cliente', PARTNER: 'Partner', ADMIN: 'Admin' } as const

export const fieldCls = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20'
export const btnPrimary = 'inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50'
export const btnGhost = 'inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-slate-300 disabled:opacity-50'
export const btnDanger = 'inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50'
