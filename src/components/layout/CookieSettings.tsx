'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { X } from 'lucide-react'
import { readCookiePrefs, saveCookiePrefs } from '@/lib/cookiePrefs'

/** Abre el panel «Configurar cookies». Se usa en el pie de página y en la política de cookies. */
export function CookieSettingsButton({ variant = 'link' }: { variant?: 'link' | 'primary' }) {
  const [open, setOpen] = useState(false)
  const className = variant === 'primary'
    ? 'rounded-full bg-brand-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-700'
    : 'text-left hover:text-slate-900 hover:underline'
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>Configurar cookies</button>
      {open && <CookiePanel onClose={() => setOpen(false)} />}
    </>
  )
}

function CookiePanel({ onClose }: { onClose: () => void }) {
  const [measure, setMeasure] = useState(() => readCookiePrefs().measure)
  const [saved, setSaved] = useState(false)
  const [failed, setFailed] = useState(false)
  const closeRef = useRef<HTMLButtonElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onClose(); return }
      if (e.key !== 'Tab' || !boxRef.current) return
      // El foco se queda dentro del panel.
      const items = boxRef.current.querySelectorAll<HTMLElement>('button, a[href], input')
      if (!items.length) return
      const first = items[0], last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); opener?.focus() }
  }, [onClose])

  const save = (value: boolean) => {
    if (!saveCookiePrefs(value)) { setFailed(true); return }
    setFailed(false); setMeasure(value); setSaved(true); window.setTimeout(onClose, 900)
  }

  return (
    <div className="fixed inset-0 z-[10000] flex items-end justify-center bg-slate-900/50 p-3 sm:items-center" onClick={onClose}>
      <div ref={boxRef} role="dialog" aria-modal="true" aria-labelledby="cookie-title" onClick={e => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <h2 id="cookie-title" className="text-lg font-extrabold text-slate-900">Configurar cookies</h2>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Cerrar" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"><X size={18} aria-hidden="true" /></button>
        </div>
        <p className="mt-2 text-sm text-slate-600">Elegí qué podemos guardar en tu navegador. Podés cambiarlo cuando quieras.</p>

        <div className="mt-4 rounded-xl border border-slate-200 p-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-bold text-slate-900">Necesarias</p>
            <span className="text-xs font-bold text-slate-500">Siempre activas</span>
          </div>
          <p className="mt-1 text-sm text-slate-600">Mantienen tu sesión y recuerdan tu operación y tus preferencias. Sin ellas VARA no funciona.</p>
        </div>

        <div className="mt-3 rounded-xl border border-slate-200 p-3">
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span className="text-sm font-bold text-slate-900">Medición de uso</span>
            <input type="checkbox" checked={measure} onChange={e => { setMeasure(e.target.checked); setSaved(false) }} className="h-5 w-5 accent-brand-600" />
          </label>
          <p className="mt-1 text-sm text-slate-600">Un identificador al azar y pasos generales de uso, sin tu nombre ni tu mail. Nos ayuda a mejorar VARA.</p>
        </div>

        <p className="mt-3 text-xs text-slate-500">No usamos cookies de publicidad. <Link href="/cookies" onClick={onClose} className="font-semibold text-brand-600 hover:underline">Ver la política de cookies</Link></p>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row-reverse">
          <button type="button" onClick={() => save(measure)} className="rounded-full bg-brand-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-700">Guardar mi elección</button>
          <button type="button" onClick={() => save(false)} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50">Solo las necesarias</button>
        </div>
        <p role="status" className={`mt-2 min-h-4 text-center text-xs font-semibold ${failed ? 'text-red-700' : 'text-emerald-700'}`}>{failed ? 'Tu navegador no nos dejó guardar la elección. Revisá que no esté bloqueado el almacenamiento del sitio.' : saved ? 'Listo, guardamos tu elección.' : ''}</p>
      </div>
    </div>
  )
}
