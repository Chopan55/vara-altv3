'use client'

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Camera, Check, ExternalLink, ImagePlus, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { CAPTURE_BREAK, listingCaptureFacts } from '@/lib/scrape/listingCaptureFacts'
import { photoFromCaptures, photoFromFile } from '@/lib/scrape/listingPhoto'
import { readListingImages } from '@/lib/scrape/listingOcr'
import { listingSourceUrl } from '@/lib/scrape/listingSource'
import { canCaptureTab, startTabCapture, type TabCapture } from '@/lib/scrape/tabCapture'
import { ManualForm, SECONDARY_BTN, type ManualListing } from './ManualForm'

export type OnCapture = (listing: ManualListing, url?: string) => void

type Device = 'tab' | 'iphone' | 'android' | 'other'

/** Dónde está la persona: con captura de pestaña VARA saca las imágenes; en un teléfono se explica con qué botones. */
export function captureDevice(userAgent: string, tabCapture: boolean): Device {
  if (/iPhone|iPod/.test(userAgent)) return 'iphone'
  if (/Android/.test(userAgent)) return 'android'
  return tabCapture ? 'tab' : 'other'
}

const HOW_TO_SHOOT: Record<Exclude<Device, 'tab'>, string> = {
  iphone: 'Aprieta a la vez el botón lateral y el de subir volumen.',
  android: 'Aprieta a la vez el botón de encendido y el de bajar volumen.',
  other: 'Usa la captura de pantalla de tu dispositivo.',
}

const noSubscribe = () => () => undefined
const PRIMARY = 'inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-700 px-5 text-base font-semibold text-white transition hover:bg-brand-800 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700'
const LINK = 'min-h-11 text-sm font-medium text-brand-700 underline disabled:opacity-50'

function GuideStep({ n, now, title, children }: { n: number; now: number; title: string; children?: ReactNode }) {
  const done = n < now
  const active = n === now
  return (
    <li className="flex gap-3" aria-current={active ? 'step' : undefined}>
      <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold',
        done ? 'bg-teal-100 text-teal-800' : active ? 'bg-brand-700 text-white' : 'border border-slate-300 text-slate-500')}>
        {done ? <Check size={16} aria-label="Listo" /> : n}
      </span>
      <div className="min-w-0 flex-1 pt-0.5">
        <p className={cn('text-base', active ? 'font-semibold text-slate-900' : 'text-slate-600')}>{title}</p>
        {active && children && <div className="mt-2 space-y-3">{children}</div>}
      </div>
    </li>
  )
}

/** Dibujo de un aviso con lo que tiene que verse en la imagen. */
function WhatToShow() {
  return (
    <div aria-hidden="true" className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3">
      <div className="w-16 shrink-0 space-y-1 rounded-lg border-2 border-slate-700 p-1.5">
        <div className="h-7 rounded bg-slate-200" />
        <div className="h-3 rounded bg-teal-300" />
        <div className="h-1.5 rounded bg-slate-200" />
        <div className="h-3 w-2/3 rounded bg-teal-300" />
      </div>
      <p className="text-sm text-slate-700">Que se vean el <b>precio</b>, los <b>metros</b> y el <b>barrio</b>. Si no entran en una, saca dos o tres.</p>
    </div>
  )
}

export function ImageCapture({ onCapture, onStart, mx = false, actionLabel, disabled = false, url }: {
  onCapture: OnCapture; onStart?: () => void; mx?: boolean; actionLabel?: string; disabled?: boolean
  /** Enlace del aviso, para abrirlo antes de capturarlo. */
  url?: string
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [progress, setProgress] = useState(0)
  const [text, setText] = useState('')
  const [photo, setPhoto] = useState<string>()
  const [round, setRound] = useState(0)
  const [reads, setReads] = useState(0)
  const [shots, setShots] = useState<number | null>(null)
  const [opened, setOpened] = useState(false)
  const current = useRef<AbortController | null>(null)
  const tab = useRef<TabCapture | null>(null)
  const mounted = useRef(true)
  const status = useRef<HTMLDivElement | null>(null)
  const photoPicker = useRef<HTMLInputElement | null>(null)
  const picker = useRef<HTMLInputElement | null>(null)
  const device = useSyncExternalStore<Device>(noSubscribe, () => captureDevice(navigator.userAgent, canCaptureTab()), () => 'other')
  const source = listingSourceUrl(url ?? '')
  const facts = useMemo(() => listingCaptureFacts(text, mx, url), [text, mx, url])
  const locked = busy || disabled || shots !== null

  // En una ventana chica los datos leídos quedaban fuera de la vista y parecía que no había pasado nada.
  useEffect(() => { if (busy || reads) status.current?.scrollIntoView({ block: 'start' }) }, [busy, reads])
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false; current.current?.abort(); tab.current?.cancel() }
  }, [])

  async function captureTab() {
    setError('')
    onStart?.()
    setShots(0)
    const title = document.title
    try {
      const capture = await startTabCapture(count => {
        setShots(count)
        // La persona está mirando el aviso: el avance se ve en el nombre de la pestaña de VARA.
        document.title = `✓ ${count} ${count === 1 ? 'captura' : 'capturas'} · vuelve a VARA`
      })
      tab.current = capture
      if (!mounted.current) { capture.cancel(); return }
      const files = await capture.files
      if (!mounted.current) return
      if (files.length) void read(files)
    } catch (err) {
      // Cerrar el selector sin elegir pestaña no es un error.
      if (!(err instanceof DOMException && err.name === 'NotAllowedError')) {
        setError('El navegador no dejó capturar la pestaña. Saca tú una captura del aviso y súbela aquí.')
      }
    } finally {
      document.title = title
      setShots(null)
      tab.current = null
    }
  }

  async function read(files: File[]) {
    current.current?.abort()
    const controller = new AbortController()
    current.current = controller
    onStart?.()
    setBusy(true)
    setProgress(0)
    setError('')
    try {
      const found = photoFromCaptures(files)
      const extracted = await readListingImages(files, controller.signal, setProgress)
      if (!extracted) throw new Error('La captura no tiene texto legible. Prueba con otra donde se vean el precio y los metros.')
      setText(before => [before, extracted].filter(Boolean).join(CAPTURE_BREAK))
      setReads(n => n + 1)
      const image = await found
      // La primera foto manda: otra captura no pisa la que ya está ni la que eligió la persona.
      if (image && !controller.signal.aborted) setPhoto(before => before ?? image)
    } catch (err) {
      if (!controller.signal.aborted) {
        setError(err instanceof Error && /^(Elige |La captura )/.test(err.message)
          ? err.message : 'No pudimos leer la captura. Prueba con otra imagen.')
      }
    } finally {
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  // Pegar una imagen funciona en cualquier parte de la pantalla, sin tener que buscar un cuadro.
  const paste = useRef<(files: File[]) => void>(() => undefined)
  useEffect(() => { paste.current = files => { if (!locked) void read(files) } })
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const files = Array.from(event.clipboardData?.files ?? []).filter(item => item.type.startsWith('image/'))
      if (!files.length) return
      event.preventDefault()
      paste.current(files)
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [])

  const pick = () => picker.current?.click()
  const step = shots !== null ? 3 : opened ? 2 : 1
  const open = source ? (
    <>
      <a href={source} target="_blank" rel="noopener noreferrer" onClick={() => setOpened(true)} className={PRIMARY}>
        Abrir el aviso <ExternalLink size={16} aria-hidden="true" />
      </a>
      <button type="button" onClick={() => setOpened(true)} className={LINK}>Ya lo tengo abierto</button>
    </>
  ) : (
    <button type="button" onClick={() => setOpened(true)} className={PRIMARY}>Ya lo tengo abierto</button>
  )

  return (
    <section className="min-w-0 space-y-3" aria-label="Leer el aviso con capturas">
      <input ref={picker} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden aria-label="Elegir capturas" disabled={locked}
        onChange={e => {
          const files = Array.from(e.currentTarget.files ?? [])
          e.currentTarget.value = ''
          if (files.length) void read(files)
        }} />

      <input ref={photoPicker} type="file" accept="image/jpeg,image/png,image/webp" hidden aria-label="Elegir foto"
        onChange={e => {
          const file = e.currentTarget.files?.[0]
          e.currentTarget.value = ''
          if (file) void photoFromFile(file).then(image => { if (image) setPhoto(image); else setError('No pudimos abrir esa foto. Prueba con otra.') })
        }} />

      {!text && !busy && (
        <div className="rounded-2xl border border-brand-200 bg-brand-50 p-4">
          {device === 'tab' ? (
            <ol className="space-y-4">
              <GuideStep n={1} now={step} title="Abre el aviso y vuelve a VARA">{open}</GuideStep>
              <GuideStep n={2} now={step} title="Elige la pestaña del aviso">
                <p className="text-sm text-slate-700">El navegador te va a mostrar tus pestañas. Toca la del aviso y luego «Compartir».</p>
                <p className="text-sm text-slate-700">Te llevamos al aviso: <b>baja despacio hasta el final</b> y vuelve aquí. VARA saca las capturas sola.</p>
                <button type="button" disabled={locked} onClick={() => void captureTab()} className={PRIMARY}>
                  <Camera size={18} aria-hidden="true" /> Capturar el aviso
                </button>
                <p className="text-xs text-slate-600">Solo vemos la pestaña que elijas, y las imágenes no salen de tu computadora.</p>
              </GuideStep>
              <GuideStep n={3} now={step} title="Baja por el aviso y vuelve a VARA">
                <p role="status" className="text-sm text-slate-700">
                  {!shots ? 'Esperando que elijas la pestaña…' : `${shots} ${shots === 1 ? 'captura lista' : 'capturas listas'}. Sigue bajando o termina.`}
                </p>
                <button type="button" disabled={!shots} onClick={() => tab.current?.finish()} className={PRIMARY}>Ya está, leer los datos</button>
                <button type="button" disabled={!shots} onClick={() => tab.current?.cancel()} className={LINK}>Cancelar</button>
              </GuideStep>
            </ol>
          ) : (
            <ol className="space-y-4">
              <GuideStep n={1} now={step} title="Abre el aviso">{open}</GuideStep>
              <GuideStep n={2} now={step} title="Saca una captura y vuelve a VARA">
                <p className="text-sm text-slate-700">{HOW_TO_SHOOT[device]}</p>
                <WhatToShow />
                <button type="button" disabled={locked} onClick={pick} className={PRIMARY}>
                  <ImagePlus size={18} aria-hidden="true" /> Ya la saqué, elegirla
                </button>
              </GuideStep>
              <GuideStep n={3} now={step} title="VARA lee los datos y los revisas" />
            </ol>
          )}
          {shots === null && (device === 'tab' || step === 1) && (
            <p className="mt-3 border-t border-brand-200 pt-2 text-sm text-slate-600">
              ¿Ya tienes capturas? <button type="button" disabled={locked} onClick={pick} className={LINK}>Súbelas</button>
              {device === 'tab' && ' o pégalas aquí mismo.'}
            </p>
          )}
        </div>
      )}

      <div ref={status} className="scroll-mt-20 space-y-3">
        {busy && (
          <div className="flex items-center gap-3 rounded-2xl border border-brand-200 bg-brand-50 p-4">
            <Loader2 size={22} className="shrink-0 animate-spin text-brand-700" aria-hidden="true" />
            <p role="status" className="flex-1 text-sm font-medium text-slate-900">Leyendo el aviso…{progress ? ` ${Math.round(progress * 100)} %` : ''}</p>
            <button type="button" className={LINK} onClick={() => { current.current?.abort(); setBusy(false) }}>Cancelar</button>
          </div>
        )}
        {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2.5 text-sm text-rose-800">{error}</p>}
      </div>
      {/* Queda montado mientras lee otra captura, para no perder lo que la persona ya corrigió. */}
      {text && (
        <div className={cn('rounded-2xl border border-brand-200 bg-white p-4', busy && 'hidden')}>
          <h2 className="text-base font-semibold text-slate-900">Esto leímos del aviso</h2>
          <p className="mt-1 text-sm text-slate-600">Revisa el precio y corrige lo que haga falta.</p>
          <div className="mt-3 flex items-center gap-3">
            {photo
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={photo} alt="Foto del aviso" className="h-20 w-28 shrink-0 rounded-xl bg-slate-100 object-cover" />
              : <span className="flex h-20 w-28 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-400"><Camera size={20} aria-hidden="true" /></span>}
            <div className="min-w-0 text-sm text-slate-600">
              <p>{photo ? 'Con esta foto la vas a reconocer.' : 'No encontramos la foto. Puedes sumar una.'}</p>
              <button type="button" disabled={locked} onClick={() => photoPicker.current?.click()} className={LINK}>{photo ? 'Cambiar foto' : 'Agregar foto'}</button>
            </div>
          </div>
          <ManualForm key={round} mx={mx} onSubmit={listing => onCapture({ ...listing, photo })} capture={facts} disabled={locked} actionLabel={actionLabel} />
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-200 pt-3">
            <button type="button" disabled={locked} onClick={pick} className={SECONDARY_BTN}>
              <ImagePlus size={16} aria-hidden="true" /> Sumar otra captura
            </button>
            <button type="button" disabled={locked} className={LINK} onClick={() => { setText(''); setPhoto(undefined); setError(''); setRound(n => n + 1) }}>Empezar de nuevo</button>
          </div>
        </div>
      )}
    </section>
  )
}
