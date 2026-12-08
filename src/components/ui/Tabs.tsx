'use client'
import { useId, useRef } from 'react'
import { cn } from '@/lib/utils'

/** Pestañas accesibles (flechas ← → y Home/End). Pensadas para Comprar / Vender. */
export function Tabs({ tabs, value, onChange, idPrefix, className }: {
  tabs: { id: string; label: string }[]
  value: string
  onChange: (id: string) => void
  /** Prefijo de los ids: la pestaña es `${idPrefix}-tab-${id}` y el panel que controla es `${idPrefix}-panel`. */
  idPrefix?: string
  className?: string
}) {
  const autoId = useId()
  const uid = idPrefix ?? autoId
  const refs = useRef<Record<string, HTMLButtonElement | null>>({})
  function onKey(e: React.KeyboardEvent, i: number) {
    const last = tabs.length - 1
    const next = e.key === 'ArrowRight' ? (i === last ? 0 : i + 1) : e.key === 'ArrowLeft' ? (i === 0 ? last : i - 1) : e.key === 'Home' ? 0 : e.key === 'End' ? last : -1
    if (next < 0) return
    e.preventDefault()
    onChange(tabs[next].id)
    refs.current[tabs[next].id]?.focus()
  }
  return (
    <div role="tablist" aria-orientation="horizontal" className={cn('inline-flex rounded-[var(--radius-pill)] bg-cream-deep p-1', className)}>
      {tabs.map((t, i) => (
        <button
          key={t.id}
          ref={el => { refs.current[t.id] = el }}
          role="tab"
          id={`${uid}-tab-${t.id}`}
          aria-controls={`${uid}-panel`}
          aria-selected={value === t.id}
          tabIndex={value === t.id ? 0 : -1}
          onClick={() => onChange(t.id)}
          onKeyDown={e => onKey(e, i)}
          className={cn(
            'min-h-11 rounded-[var(--radius-pill)] px-6 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400',
            value === t.id ? 'bg-night text-white' : 'text-ink hover:bg-white',
          )}
        >{t.label}</button>
      ))}
    </div>
  )
}
