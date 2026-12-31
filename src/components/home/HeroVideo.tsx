'use client'
import { useRef, useState } from 'react'
import { ArrowRight, Play, X } from 'lucide-react'

/**
 * Botón «Ver el video» y su ventana. El video (con sonido y texto en pantalla) se descarga recién al tocar.
 * En celular se ve la versión vertical y en compu la horizontal; solo baja la que corresponde.
 * Al cerrar o al terminar, lo siguiente es siempre lo mismo: pegar el aviso.
 */
export function HeroVideo() {
  const dialog = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const [wide, setWide] = useState(false)

  const show = () => { setWide(window.matchMedia('(min-width: 1024px) and (orientation: landscape)').matches); setOpen(true); dialog.current?.showModal() }
  const goToForm = () => {
    dialog.current?.close()
    const input = document.getElementById('hero-url')
    // Un cuadro después: al cerrarse, el diálogo devuelve el foco al botón que lo abrió.
    requestAnimationFrame(() => { input?.scrollIntoView({ block: 'center' }); input?.focus({ preventScroll: true }) })
  }

  return (
    <>
      <button type="button" onClick={show}
        className="mt-4 inline-flex min-h-12 items-center gap-3 rounded-full bg-white/10 py-1.5 pl-1.5 pr-5 text-base font-semibold text-white ring-1 ring-white/25 transition-colors hover:bg-white/20">
        <span className="flex size-9 items-center justify-center rounded-full bg-white text-brand-950"><Play size={16} fill="currentColor" className="ml-0.5" aria-hidden="true" /></span>
        Ver el video <span className="text-sm font-medium text-slate-300">44 segundos</span>
      </button>
      <dialog ref={dialog} aria-label="Video: cómo te ayuda VARA" onClose={() => setOpen(false)}
        onClick={e => { if (e.target === dialog.current) dialog.current?.close() }}
        className={`on-night m-auto overflow-visible bg-transparent p-0 text-white backdrop:bg-brand-950/90 ${wide ? 'w-[min(72rem,calc(100vw-4rem),calc((100dvh-10rem)*1.7778))]' : 'w-[min(24rem,calc(100vw-2rem),calc((100dvh-10rem)*0.5625))]'}`}>
        {open && (
          <div className="flex flex-col gap-3">
            <button type="button" onClick={() => dialog.current?.close()} aria-label="Cerrar el video"
              className="flex size-11 items-center justify-center self-end rounded-full bg-white text-brand-950"><X size={20} aria-hidden="true" /></button>
            <video src={`/marketing/portada/venta-${wide ? 'horizontal' : 'vertical'}.mp4`} poster={`/marketing/portada/venta-${wide ? 'horizontal' : 'vertical'}.webp`}
              width={wide ? 1920 : 1080} height={wide ? 1080 : 1920}
              controls autoPlay playsInline className={`w-full rounded-3xl bg-brand-900 object-cover ${wide ? 'aspect-video' : 'aspect-[9/16]'}`} />
            <button type="button" onClick={goToForm}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-action px-6 text-base font-bold text-brand-950 hover:bg-action-hover">
              Pegá el link del aviso <ArrowRight size={18} aria-hidden="true" />
            </button>
          </div>
        )}
      </dialog>
    </>
  )
}
