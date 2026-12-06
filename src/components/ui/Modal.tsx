'use client'
import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'

/** Modal con <dialog> nativo: trampa de foco, Escape y fondo bloqueado vienen del navegador. */
export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const tid = useId()
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog
      ref={ref}
      aria-labelledby={tid}
      onClose={onClose}
      onClick={e => { if (e.target === ref.current) onClose() }}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-[var(--radius-panel)] border-b-[length:var(--stick-width)] border-night bg-white p-0 text-ink backdrop:bg-night/60"
    >
      <div className="flex items-start justify-between gap-4 p-6 pb-2">
        <h2 id={tid} className="text-xl font-bold [font-family:var(--font-family-serif)]">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Cerrar" className="inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-cream-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400">
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <div className="p-6 pt-2">{children}</div>
    </dialog>
  )
}
