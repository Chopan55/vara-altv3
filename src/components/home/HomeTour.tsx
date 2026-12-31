'use client'
import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Check, Link2, MessageCircle, Pause, Play } from 'lucide-react'
import { NightGlow } from '@/components/ui/NightGlow'
import { HOME_TOUR as T, miles } from '@/data/homeTour'
import './portada.css'

const SECONDS = 6

/** Las pantallas repiten lo que muestra VARA en el caso Palermo: mismos textos y cifras, animados. */
function ScreenLink() {
  return (
    <>
      <p className="text-sm font-bold text-brand-900">Pegá el enlace del anuncio</p>
      <div className="mt-3 flex items-center gap-2 rounded-full border border-line bg-white px-4 py-3 text-sm">
        <Link2 size={16} className="shrink-0 text-ink-soft" aria-hidden="true" />
        <span className="tour-escribe">zonaprop.com.ar/palermo…</span>
      </div>
      <span className="tour-toque mt-3 flex items-center justify-center gap-2 rounded-full bg-action px-5 py-3 text-sm font-bold text-brand-950">Ver cuánto cuesta <ArrowRight size={16} aria-hidden="true" /></span>
    </>
  )
}

function ScreenCost() {
  const rows = [['Precio publicado', `USD ${miles(T.asking)}`], ['Gastos de compra', `USD ${miles(T.totalMin - T.asking)} a ${miles(T.totalMax - T.asking)}`]]
  return (
    <>
      <dl className="space-y-2 text-sm">
        {rows.map(([k, v], i) => (
          <div key={k} className="tour-item flex justify-between gap-3" style={{ '--d': `${0.4 + i * 0.5}s` } as React.CSSProperties}>
            <dt className="text-ink-soft">{k}</dt><dd className="font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="tour-item mt-4 rounded-2xl bg-brand-900 p-4 text-white" style={{ '--d': '1.5s' } as React.CSSProperties}>
        <p className="text-xs text-slate-300">Total para comprar, estimado por VARA</p>
        <p className="mt-1 text-xl font-extrabold tabular-nums">USD {miles(T.totalMin)} a {miles(T.totalMax)}</p>
      </div>
    </>
  )
}

function ScreenRange() {
  const at = ((T.asking - T.bandLow) / (T.bandHigh - T.bandLow)) * 100
  return (
    <>
      <p className="text-sm font-bold text-brand-900">Dónde cae el precio</p>
      <div className="relative mt-11">
        <div className="tour-barra h-3 rounded-full bg-gradient-to-r from-teal-200 to-brand-300" />
        <div className="tour-marca absolute -top-8 flex flex-col items-start" style={{ left: `${at}%` }}>
          <span className="whitespace-nowrap rounded-full bg-brand-900 px-2.5 py-0.5 text-xs font-bold tabular-nums text-white">USD {miles(T.asking)}</span>
          <span className="mt-1 h-6 w-1 rounded-full bg-brand-900" />
        </div>
      </div>
      <div className="mt-2 flex justify-between text-xs font-semibold tabular-nums text-ink-soft"><span>USD {miles(T.bandLow)}</span><span>USD {miles(T.bandHigh)}</span></div>
      <p className="mt-3 text-xs leading-relaxed text-ink-soft">Rango armado con {T.comparables} avisos parecidos. Son precios pedidos, no de venta.</p>
    </>
  )
}

function ScreenQuestions() {
  return (
    <>
      <p className="text-sm font-bold text-brand-900">Preguntale esto al vendedor</p>
      <ul className="mt-3 space-y-2.5 text-sm leading-snug">
        {T.questions.map((q, i) => (
          <li key={q} className="tour-item flex gap-2.5" style={{ '--d': `${0.4 + i * 0.6}s` } as React.CSSProperties}>
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-teal-700 text-white"><Check size={12} strokeWidth={3} aria-hidden="true" /></span>{q}
          </li>
        ))}
      </ul>
    </>
  )
}

function ScreenShare() {
  return (
    <>
      <p className="text-sm font-bold text-brand-900">¿Lo decidís con alguien más?</p>
      <p className="mt-1.5 text-sm leading-snug text-ink-soft">Mandale este análisis. Ve el precio, los comparables y los costos; no ve tus preferencias.</p>
      <span className="tour-toque mt-3 flex items-center justify-center gap-2 rounded-full bg-emerald-700 px-5 py-3 text-sm font-bold text-white"><MessageCircle size={16} aria-hidden="true" /> Compartir por WhatsApp</span>
    </>
  )
}

const STEPS = [
  { img: 'enlace', shift: 'translate-y-[12%]', title: 'Pegás el aviso.', body: 'El enlace del anuncio, de Argentina o México. Gratis y sin cuenta.', Screen: ScreenLink },
  { img: 'costo', shift: 'translate-y-[8%]', title: 'Ves cuánto necesitás en total.', body: 'El precio más los gastos de escritura e impuestos, con la fuente de cada dato.', Screen: ScreenCost },
  { img: 'comparar', shift: 'translate-y-[12%]', title: 'Lo comparás con avisos parecidos.', body: 'Sabés dónde cae el precio publicado dentro de la zona.', Screen: ScreenRange },
  { img: 'preguntas', shift: 'translate-y-[18%]', title: 'Sabés qué preguntar antes de ir.', body: 'Las preguntas clave para el vendedor, listas para copiar.', Screen: ScreenQuestions },
  { img: 'compartir', shift: 'translate-y-[10%]', title: 'Lo decidís con alguien.', body: 'Le mandás el análisis por WhatsApp a quien elija con vos.', Screen: ScreenShare },
]

/** «Así funciona»: cinco pantallas que pasan solas mientras se ven. Se frenan con pausa, al elegir una o con «reducir movimiento». */
export function HomeTour() {
  const ref = useRef<HTMLElement>(null)
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- la preferencia solo se conoce en el navegador
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) setPlaying(false)
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.35 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const running = playing && visible
  useEffect(() => {
    if (!running) return
    const t = setTimeout(() => setStep(s => (s + 1) % STEPS.length), SECONDS * 1000)
    return () => clearTimeout(t)
  }, [running, step])

  const go = (i: number) => { setPlaying(false); setStep((i + STEPS.length) % STEPS.length) }
  const { img, shift, title, body, Screen } = STEPS[step]
  const round = 'inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/20 transition-colors hover:bg-white/20'

  return (
    <section ref={ref} id="como-funciona" aria-labelledby="como-funciona-titulo" className="on-night relative isolate scroll-mt-16 overflow-hidden bg-brand-950 text-white">
      <NightGlow />
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-16 md:py-24 lg:grid-cols-[1fr_27rem] lg:items-center lg:gap-16">
        <div>
          <h2 id="como-funciona-titulo" className="font-display text-3xl font-black tracking-tight md:text-5xl">Así funciona</h2>
          {/* Compu: los cinco pasos a la vista. Celular: el paso activo (los demás se leen con las flechas). */}
          <ol className="mt-8 hidden space-y-1 lg:block">
            {STEPS.map((s, i) => (
              <li key={s.img}>
                <button type="button" onClick={() => go(i)} aria-current={i === step ? 'step' : undefined}
                  className={`relative w-full overflow-hidden rounded-2xl px-5 py-4 text-left transition-colors ${i === step ? 'bg-white/10' : 'text-slate-300 hover:bg-white/5'}`}>
                  <span className="block text-xl font-bold">{s.title}</span>
                  {i === step && <span className="mt-1 block text-slate-300">{s.body}</span>}
                  {i === step && playing && <span key={step} aria-hidden="true" data-pausa={!running} className="tour-avance absolute inset-x-0 bottom-0 h-0.5 bg-mint" style={{ '--dur': `${SECONDS}s` } as React.CSSProperties} />}
                </button>
              </li>
            ))}
          </ol>
          <div className="mt-4 min-h-[7.5rem] lg:hidden" aria-live={playing ? 'off' : 'polite'}>
            <p className="text-2xl font-bold leading-tight text-balance">{step + 1}. {title}</p>
            <p className="mt-2 text-slate-300">{body}</p>
          </div>
        </div>

        <div className="mx-auto w-full max-w-[27rem]">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] bg-brand-900 ring-1 ring-white/10">
            <div key={`f${step}`} className="tour-faro absolute inset-0">
              <Image src={`/marketing/portada/${img}.webp`} alt="" fill unoptimized sizes="432px"
                className={`tour-foto object-cover ${shift}`} />
            </div>
            <div key={`p${step}`} className="tour-pantalla absolute inset-x-5 top-5 rounded-3xl bg-surface p-5 text-ink shadow-2xl">
              <Screen />
            </div>
          </div>
          <div className="mt-5 flex items-center justify-center gap-3">
            <button type="button" className={round} onClick={() => go(step - 1)} aria-label="Paso anterior"><ArrowLeft size={18} aria-hidden="true" /></button>
            <span className="flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-4 ring-1 ring-white/20" role="img" aria-label={`Paso ${step + 1} de ${STEPS.length}`}>
              {STEPS.map((s, i) => <span key={s.img} className={`h-2 rounded-full transition-all ${i === step ? 'w-6 bg-mint' : 'w-2 bg-white/40'}`} />)}
            </span>
            <button type="button" className={round} onClick={() => go(step + 1)} aria-label="Paso siguiente"><ArrowRight size={18} aria-hidden="true" /></button>
            <button type="button" className={round} onClick={() => setPlaying(p => !p)} aria-label={playing ? 'Pausar' : 'Reproducir'}>
              {playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
            </button>
          </div>
          <p className="mt-4 text-center text-xs text-slate-300">
            <Link href={T.caseHref} className="underline underline-offset-2 hover:text-white">Caso real en {T.place}</Link>, aviso copiado el {T.copied}.
          </p>
        </div>
      </div>
    </section>
  )
}
