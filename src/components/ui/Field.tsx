import { useId } from 'react'
import { cn } from '@/lib/utils'

const CONTROL = 'min-h-11 w-full rounded-[var(--radius-btn)] border border-cream-line bg-white px-4 text-base text-ink placeholder:text-ink-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 aria-[invalid=true]:border-danger'

/** Campo con etiqueta, ayuda y error. Input y Select comparten estilo y tamaño táctil (44 px). */
function FieldShell({ label, hint, error, id, children }: { label: string; hint?: string; error?: string; id: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-ink">{label}</label>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="text-sm text-ink-soft">{hint}</p>}
      {error && <p id={`${id}-err`} role="alert" className="text-sm font-medium text-danger">{error}</p>}
    </div>
  )
}

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string }
export function Input({ label, hint, error, className, id, ...rest }: InputProps) {
  const auto = useId(); const fid = id ?? auto
  return (
    <FieldShell label={label} hint={hint} error={error} id={fid}>
      <input id={fid} aria-invalid={!!error} aria-describedby={error ? `${fid}-err` : hint ? `${fid}-hint` : undefined} className={cn(CONTROL, className)} {...rest} />
    </FieldShell>
  )
}

type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & { label: string; hint?: string; error?: string }
export function Select({ label, hint, error, className, id, children, ...rest }: SelectProps) {
  const auto = useId(); const fid = id ?? auto
  return (
    <FieldShell label={label} hint={hint} error={error} id={fid}>
      <select id={fid} aria-invalid={!!error} aria-describedby={error ? `${fid}-err` : hint ? `${fid}-hint` : undefined} className={cn(CONTROL, className)} {...rest}>{children}</select>
    </FieldShell>
  )
}
