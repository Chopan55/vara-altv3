'use client'
import { useEffect } from 'react'
import { cn } from '@/lib/utils'

/** Aviso breve. role=status (no interrumpe); los errores usan role=alert. Se cierra solo a los 5 s. */
export function Toast({ message, tone = 'ok', onDone }: { message: string | null; tone?: 'ok' | 'error'; onDone: () => void }) {
  useEffect(() => {
    if (!message) return
    const t = setTimeout(onDone, 5000)
    return () => clearTimeout(t)
  }, [message, onDone])
  if (!message) return null
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={cn(
      'fixed bottom-4 left-1/2 z-50 w-[min(26rem,calc(100vw-2rem))] -translate-x-1/2 rounded-[var(--radius-btn)] px-4 py-3 text-sm font-medium text-white shadow-[var(--shadow-elevated)]',
      tone === 'error' ? 'bg-danger' : 'bg-night',
    )}>{message}</div>
  )
}
