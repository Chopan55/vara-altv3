'use client'

import { useEffect, useMemo, useState } from 'react'
import { Activity, AudioLines, Brain, Check, Eye, Gauge, Mic2, Pause, Play, Sparkles, WandSparkles } from 'lucide-react'
import { ClaviAnimated, type ClaviMood, type ClaviState } from '@/components/home/ClaviAnimated'

type LabState = ClaviState | 'joy' | 'surprise' | 'doubt' | 'empathy'
type Viseme = 'rest' | 'aa' | 'ee' | 'oh' | 'mm'

const STATES: Array<{ id: LabState; label: string; detail: string }> = [
  { id: 'idle', label: 'Reposo', detail: 'Respira y observa sin robar atención.' },
  { id: 'listening', label: 'Escucha', detail: 'Inclina apenas la postura y sostiene la mirada.' },
  { id: 'thinking', label: 'Piensa', detail: 'Busca una respuesta sin gesticular de más.' },
  { id: 'speaking', label: 'Habla', detail: 'Acompaña la voz con microgestos.' },
  { id: 'joy', label: 'Alegría', detail: 'Celebra un avance real, no una animación vacía.' },
  { id: 'surprise', label: 'Sorpresa', detail: 'Amplía la mirada por un instante.' },
  { id: 'doubt', label: 'Duda', detail: 'Pide revisar un dato antes de avanzar.' },
  { id: 'empathy', label: 'Empatía', detail: 'Baja el ritmo y acompaña una situación sensible.' },
]

const MOODS: Array<{ id: ClaviMood; label: string }> = [
  { id: 'friendly', label: 'Amigable' },
  { id: 'collaborative', label: 'Colaborativo' },
  { id: 'firm', label: 'Firme' },
  { id: 'difficult', label: 'Difícil' },
  { id: 'caution', label: 'Cautela' },
]

const VISEMES: Array<{ id: Viseme; label: string }> = [
  { id: 'rest', label: 'Silencio' },
  { id: 'aa', label: 'AA' },
  { id: 'ee', label: 'EE' },
  { id: 'oh', label: 'OH' },
  { id: 'mm', label: 'MM' },
]

function runtimeState(state: LabState): ClaviState {
  if (state === 'joy' || state === 'surprise' || state === 'doubt' || state === 'empathy') return 'speaking'
  return state
}

export function ClaviLabClient() {
  const [state, setState] = useState<LabState>('idle')
  const [mood, setMood] = useState<ClaviMood>('friendly')
  const [viseme, setViseme] = useState<Viseme>('rest')
  const [playing, setPlaying] = useState(true)
  const [reduced, setReduced] = useState(false)
  const [microTick, setMicroTick] = useState(0)

  useEffect(() => {
    if (!playing || reduced) return
    const timer = window.setInterval(() => setMicroTick(tick => tick + 1), 4200)
    return () => window.clearInterval(timer)
  }, [playing, reduced])

  const selected = useMemo(() => STATES.find(item => item.id === state) ?? STATES[0], [state])
  const stageClass = reduced ? 'clavi-lab-stage--reduced' : `clavi-lab-stage--${state}`

  return (
    <main className="min-h-screen bg-[#f6f2ea] text-[#20204a]">
      <div className="mx-auto max-w-7xl px-5 py-8 lg:px-8">
        <header className="flex flex-col gap-4 border-b border-[#ded7c9] pb-7 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#e8e4ff] px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-[#5146d8]">
              <Sparkles size={13} /> Clavi motion lab
            </div>
            <h1 className="max-w-3xl text-4xl font-black tracking-[-0.04em] md:text-6xl">Presencia, no rebote.</h1>
            <p className="mt-3 max-w-2xl text-base leading-7 text-[#686354] md:text-lg">
              Laboratorio aislado para probar estados, moods y visemas antes de integrar el personaje final de VARA.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#686354]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 shadow-sm"><Check size={14} className="text-emerald-600" /> Rive CLI verificado</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 shadow-sm"><Gauge size={14} className="text-[#5146d8]" /> 60 FPS target</span>
          </div>
        </header>

        <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          <section className="overflow-hidden rounded-[2rem] border border-[#ded7c9] bg-[#fffdf9] shadow-[0_24px_80px_rgba(42,38,75,0.09)]">
            <div className={`clavi-lab-stage ${stageClass}`} data-tick={microTick}>
              <div className="clavi-lab-aura" aria-hidden="true" />
              <div className="clavi-lab-avatar">
                <ClaviAnimated className="h-72 w-52 md:h-[30rem] md:w-72" mood={mood} state={runtimeState(state)} />
              </div>
              <div className="clavi-lab-caption">
                <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#7b74b8]">Estado actual</span>
                <strong>{selected.label}</strong>
                <span>{selected.detail}</span>
              </div>
              <div className="clavi-lab-live"><Activity size={14} /> microanimaciones activas</div>
            </div>
            <div className="grid gap-3 border-t border-[#ece6db] bg-[#fbf8f2] p-5 sm:grid-cols-3">
              <Metric icon={<Eye size={16} />} label="Mirada" value={state === 'thinking' ? 'lateral suave' : 'atenta'} />
              <Metric icon={<Brain size={16} />} label="Blend" value="120 ms" />
              <Metric icon={<AudioLines size={16} />} label="Visema" value={viseme.toUpperCase()} />
            </div>
          </section>

          <aside className="space-y-5">
            <ControlCard title="Estados" icon={<WandSparkles size={17} />}>
              <div className="grid grid-cols-2 gap-2">
                {STATES.map(item => <button key={item.id} type="button" onClick={() => setState(item.id)} className={`rounded-xl border px-3 py-2.5 text-left text-sm font-bold transition ${state === item.id ? 'border-[#5146d8] bg-[#5146d8] text-white shadow-lg shadow-[#5146d8]/20' : 'border-[#e1dbd0] bg-white text-[#454157] hover:border-[#9a91ef]'}`}>{item.label}</button>)}
              </div>
            </ControlCard>

            <ControlCard title="Perfil de negociación" icon={<Brain size={17} />}>
              <div className="flex flex-wrap gap-2">
                {MOODS.map(item => <button key={item.id} type="button" onClick={() => setMood(item.id)} className={`rounded-full border px-3 py-2 text-xs font-bold transition ${mood === item.id ? 'border-[#25244d] bg-[#25244d] text-white' : 'border-[#e1dbd0] bg-white text-[#5d596b] hover:border-[#9a91ef]'}`}>{item.label}</button>)}
              </div>
            </ControlCard>

            <ControlCard title="Visemas de voz" icon={<Mic2 size={17} />}>
              <div className="grid grid-cols-5 gap-1.5">
                {VISEMES.map(item => <button key={item.id} type="button" onClick={() => setViseme(item.id)} className={`rounded-lg border px-1 py-2 text-[11px] font-black transition ${viseme === item.id ? 'border-[#5146d8] bg-[#eceaff] text-[#5146d8]' : 'border-[#e1dbd0] bg-white text-[#6c6875]'}`}>{item.label}</button>)}
              </div>
              <p className="mt-3 text-xs leading-5 text-[#777263]">Modo laboratorio: acá se valida la forma de la boca. La sincronización final recibe timestamps de audio y dispara estos visemas.</p>
            </ControlCard>

            <div className="flex items-center justify-between rounded-2xl border border-[#ded7c9] bg-white p-4">
              <div><p className="text-sm font-black">Reproducción</p><p className="text-xs text-[#777263]">Microgestos no perfectamente periódicos</p></div>
              <button type="button" onClick={() => setPlaying(value => !value)} aria-label={playing ? 'Pausar' : 'Reproducir'} className="grid h-10 w-10 place-items-center rounded-full bg-[#5146d8] text-white">{playing ? <Pause size={16} /> : <Play size={16} />}</button>
            </div>
            <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-[#ded7c9] bg-white p-4 text-sm font-bold"><span className="inline-flex items-center gap-2"><Activity size={16} /> Reducir movimiento</span><input type="checkbox" checked={reduced} onChange={event => setReduced(event.target.checked)} className="h-4 w-4 accent-[#5146d8]" /></label>
          </aside>
        </div>

        <section className="mt-8 grid gap-4 md:grid-cols-3">
          <Status title="Rigging" text="Pendiente del asset maestro por capas. El laboratorio ya reserva el contrato de huesos y estados." />
          <Status title="State machine" text="Estados y blends definidos. La escena Rive compiló sin errores ni warnings." />
          <Status title="Lip sync" text="Visemas definidos. Falta conectar timestamps reales del audio del asistente." />
        </section>
      </div>
    </main>
  )
}

function ControlCard({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return <section className="rounded-2xl border border-[#ded7c9] bg-[#fffdf9] p-4 shadow-sm"><h2 className="mb-3 flex items-center gap-2 text-sm font-black">{icon}{title}</h2>{children}</section>
}

function Metric({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return <div className="rounded-xl bg-white p-3"><span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#817b70]">{icon}{label}</span><p className="mt-1 text-sm font-black text-[#25244d]">{value}</p></div>
}

function Status({ title, text }: { title: string; text: string }) {
  return <div className="rounded-2xl border border-[#ded7c9] bg-[#fffdf9] p-5"><div className="mb-2 inline-flex items-center gap-2 text-sm font-black"><span className="h-2 w-2 rounded-full bg-amber-400" />{title}</div><p className="text-sm leading-6 text-[#777263]">{text}</p></div>
}
