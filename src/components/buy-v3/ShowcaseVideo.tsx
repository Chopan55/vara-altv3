'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Box, Download, Pause, Play } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'
import type { PropertyAnalysis } from '@/lib/analysis/types'
import { buildShowcase, planScenes } from '@/lib/video/showcase/data'
import type { ShowcaseFormat, ShowcasePhoto, ShowcaseRenderer } from '@/lib/video/showcase'

const FORMATS: { id: ShowcaseFormat; label: string }[] = [
  { id: 'vertical', label: 'Vertical' },
  { id: 'horizontal', label: 'Horizontal' },
]

/** Video 3D del análisis. El motor 3D se descarga recién al abrirlo, para no pesar en el resultado. */
export function ShowcaseVideo({ analysis, photos }: { analysis: PropertyAnalysis; photos: string[] }) {
  const data = useMemo(() => buildShowcase(analysis), [analysis])
  const duration = useMemo(() => planScenes(data).duration, [data])
  const urls = photos.join('\n')
  const [open, setOpen] = useState(false)
  const [loaded, setLoaded] = useState<ShowcasePhoto[] | null>(null)
  const [step, setStep] = useState<string | null>(null)
  const [format, setFormat] = useState<ShowcaseFormat>('vertical')
  const [music, setMusic] = useState(true)
  const [ready, setReady] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const player = useRef<ShowcaseRenderer | null>(null)
  const at = useRef(0)
  const audio = useRef<{ ctx: AudioContext; buffer: AudioBuffer } | null>(null)
  const abort = useRef<AbortController | null>(null)

  // Fotos del aviso con su profundidad. Se piden una sola vez, recién al abrir el video.
  useEffect(() => {
    if (!open) return
    const ctl = new AbortController()
    void (async () => {
      let list: ShowcasePhoto[] = []
      try {
        const { loadShowcasePhotos } = await import('@/lib/video/showcase/loadPhotos')
        list = await loadShowcasePhotos(urls ? urls.split('\n') : [], { signal: ctl.signal, onProgress: (n, total) => setStep(`Armando las fotos en 3D: ${Math.min(n + 1, total)} de ${total}…`) })
      } catch { /* sin fotos, el video arranca en la ciudad */ }
      if (ctl.signal.aborted) return
      setStep(null)
      setLoaded(list)
    })()
    return () => ctl.abort()
  }, [open, urls])

  // Prepara la escena; se rehace al cambiar de formato.
  useEffect(() => {
    if (!open || !loaded || !canvas.current) return
    let alive = true
    setReady(false)
    setError(null)
    void (async () => {
      try {
        const { createShowcase } = await import('@/lib/video/showcase')
        if (!alive || !canvas.current) return
        const p = await createShowcase(data, format, { scale: 0.6, canvas: canvas.current, photos: loaded })
        if (!alive) return p.dispose()
        player.current = p
        // Con «menos movimiento» no arranca solo: queda el cuadro de la comparación.
        const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        if (calm && at.current === 0) at.current = planScenes(data).scenes.find(s => s.id === 'rush')!.start - 0.6
        p.draw(at.current)
        setTime(at.current)
        setReady(true)
        if (!calm) setPlaying(true)
      } catch {
        if (alive) setError('Este navegador no pudo mostrar la vista 3D. El análisis completo sigue abajo.')
      }
    })()
    return () => { alive = false; player.current?.dispose(); player.current = null }
  }, [open, format, data, loaded])

  // Reloj de reproducción, con la música enganchada al mismo instante.
  useEffect(() => {
    if (!playing || !ready) return
    let raf = 0
    let source: AudioBufferSourceNode | null = null
    let stopped = false
    const from = at.current >= duration - 0.05 ? 0 : at.current
    const began = performance.now()
    const loop = (now: number) => {
      const t = Math.min(duration, from + Math.max(0, now - began) / 1000)
      at.current = t
      player.current?.draw(Math.min(t, duration - 0.01))
      setTime(t)
      if (t >= duration) return setPlaying(false)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    if (music) void (async () => {
      try {
        if (!audio.current || Math.abs(audio.current.buffer.duration - duration) > 0.1) {
          const { soundtrack } = await import('@/lib/video/showcase/export')
          const buffer = await soundtrack(data)
          audio.current = { ctx: audio.current?.ctx ?? new AudioContext(), buffer }
        }
        if (stopped) return
        const { ctx, buffer } = audio.current
        await ctx.resume()
        if (stopped) return
        source = ctx.createBufferSource()
        source.buffer = buffer
        source.connect(ctx.destination)
        source.start(0, at.current)
      } catch { /* sin audio, el video sigue igual */ }
    })()
    const hidden = () => { if (document.hidden) setPlaying(false) }
    document.addEventListener('visibilitychange', hidden)
    return () => { stopped = true; cancelAnimationFrame(raf); source?.stop(); document.removeEventListener('visibilitychange', hidden) }
  }, [playing, ready, music, duration, data])

  useEffect(() => () => { abort.current?.abort(); void audio.current?.ctx.close() }, [])

  const seek = (t: number) => { setPlaying(false); at.current = t; setTime(t); player.current?.draw(Math.min(t, duration - 0.01)) }

  const download = useCallback(async () => {
    setPlaying(false)
    setError(null)
    setProgress(0)
    const ctl = new AbortController()
    abort.current = ctl
    try {
      const { exportShowcase } = await import('@/lib/video/showcase/export')
      const blob = await exportShowcase(data, { format, music, photos: loaded ?? [], signal: ctl.signal, onProgress: p => setProgress(Math.floor(p * 100)) })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `vara-analisis-3d-${format}.mp4`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } catch (e) {
      if (!ctl.signal.aborted) setError(e instanceof Error && e.message.startsWith('Este navegador') ? e.message : 'No se pudo crear el video. Prueba de nuevo.')
    } finally {
      setProgress(null)
    }
  }, [data, format, music, loaded])

  const busy = progress !== null
  return (
    <section className="mt-4 overflow-hidden rounded-3xl bg-brand-950 p-5 text-white sm:p-6 print:hidden" aria-labelledby="showcase-title">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-md">
          <h2 id="showcase-title" className="flex items-center gap-2 text-lg font-bold"><Box className="h-5 w-5 text-mint" aria-hidden />El análisis en 3D</h2>
          <p className="mt-1 text-sm text-brand-100">
            {data.band ? 'La propiedad y su precio frente a los avisos parecidos, en un video corto para ver o descargar.' : 'La propiedad en un video corto para ver o descargar.'}
          </p>
        </div>
        {!open && <Button variant="sun" onClick={() => setOpen(true)}><Play className="h-4 w-4" aria-hidden />Ver el video</Button>}
      </div>

      {open && (
        <div className="mt-5">
          <div className={cn('relative mx-auto overflow-hidden rounded-2xl bg-black/30 ring-1 ring-white/10', format === 'vertical' ? 'aspect-[9/16] max-w-[340px]' : 'aspect-video')}>
            <canvas ref={canvas} className="h-full w-full" role="img" aria-label={`${data.title} en ${data.place}. ${data.headline}`} />
            {!ready && !error && <p role="status" className="absolute inset-0 grid place-items-center text-sm text-brand-100">{step ?? 'Preparando la vista 3D…'}</p>}
          </div>

          <div className="mx-auto mt-3 flex max-w-xl items-center gap-3">
            <button type="button" disabled={!ready || busy} onClick={() => setPlaying(p => !p)} aria-label={playing ? 'Pausar' : 'Reproducir'}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint">
              {playing ? <Pause className="h-5 w-5" aria-hidden /> : <Play className="h-5 w-5" aria-hidden />}
            </button>
            <input type="range" min={0} max={duration} step={0.1} value={time} disabled={!ready || busy} onChange={e => seek(Number(e.target.value))}
              aria-label="Momento del video" aria-valuetext={`${Math.round(time)} de ${Math.round(duration)} segundos`} className="h-11 w-full accent-mint" />
          </div>

          <div className="mx-auto mt-2 flex max-w-xl flex-wrap items-center justify-between gap-3">
            <div className="flex gap-1 rounded-full bg-white/10 p-1" role="group" aria-label="Formato del video">
              {FORMATS.map(f => (
                <button key={f.id} type="button" aria-pressed={format === f.id} disabled={busy} onClick={() => { setPlaying(false); setFormat(f.id) }}
                  className={cn('min-h-11 rounded-full px-4 text-sm font-semibold disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint', format === f.id ? 'bg-white text-brand-950' : 'text-white hover:bg-white/10')}>
                  {f.label}
                </button>
              ))}
            </div>
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" checked={music} disabled={busy} onChange={e => setMusic(e.target.checked)} className="h-5 w-5 accent-mint" />Con música
            </label>
            {busy
              ? <Button variant="outline" onClick={() => abort.current?.abort()}>Cancelar</Button>
              : <Button variant="sun" disabled={!ready} onClick={() => void download()}><Download className="h-4 w-4" aria-hidden />Descargar video</Button>}
          </div>

          {busy && (
            <div className="mx-auto mt-3 max-w-xl">
              <div role="progressbar" aria-label="Creando el video" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} className="h-2 overflow-hidden rounded-full bg-white/15">
                <div className="h-full bg-mint" style={{ width: `${progress}%` }} />
              </div>
              <p className="mt-1.5 text-xs text-brand-100">Creando el video: {progress} %. Se arma en este dispositivo; no cierres esta página.</p>
            </div>
          )}
        </div>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-action">{error}</p>}
    </section>
  )
}
