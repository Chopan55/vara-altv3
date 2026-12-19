import Link from 'next/link'
import { ArrowRight, Check, Clock, Loader, X, Circle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { PARTNER_STEP_GUIDE, PARTNER_GLOSSARY } from '@/lib/onboarding/stepGuide'
import { StepGuideBlock, Glossary } from '@/components/onboarding/StepGuideBlock'
import {
  STEP_STATE_LABELS, type OnboardingProgress, type StepState,
} from '@/lib/varaVisit/onboardingProgress'

const STATE_STYLE: Record<StepState, { icon: React.ElementType; chip: string; dot: string }> = {
  DONE: { icon: Check, chip: 'bg-emerald-50 text-emerald-800', dot: 'bg-emerald-600 text-white' },
  IN_REVIEW: { icon: Clock, chip: 'bg-amber-50 text-amber-900', dot: 'bg-amber-500 text-white' },
  IN_PROGRESS: { icon: Loader, chip: 'bg-sky-50 text-sky-900', dot: 'bg-sky-600 text-white' },
  TODO: { icon: Circle, chip: 'bg-slate-100 text-slate-600', dot: 'bg-white text-slate-400 ring-1 ring-slate-300' },
  REJECTED: { icon: X, chip: 'bg-red-50 text-red-800', dot: 'bg-red-600 text-white' },
}

/** Estado de un paso, como chip chico. Se usa también en la barra de pasos del alta. */
export function StepStateChip({ state }: { state: StepState }) {
  return (
    <span className={cn('inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold', STATE_STYLE[state].chip)}>
      {STEP_STATE_LABELS[state]}
    </span>
  )
}

/**
 * Tarjeta de progreso del alta: barra, los 7 pasos con su estado y quién tiene que moverlo,
 * y un botón al primer paso que te toca a vos.
 */
export function OnboardingProgressCard({ progress }: { progress: OnboardingProgress }) {
  const pct = Math.round((progress.doneCount / progress.total) * 100)
  const next = progress.nextForYou
  return (
    <div className="mt-4 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-card">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-bold text-ink">
          {progress.ready ? 'Alta completa' : 'Tu alta de Visit Partner'}
        </p>
        <p className="text-xs font-semibold text-ink-soft tabular-nums">{progress.doneCount} de {progress.total} aprobados</p>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--color-cream-deep)]" role="progressbar"
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Avance del alta">
        <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${pct}%` }} />
      </div>

      <ol className="mt-4 space-y-2.5">
        {progress.steps.map((s, i) => {
          const Icon = STATE_STYLE[s.state].icon
          return (
            <li key={s.step} className="flex gap-3">
              <span className={cn('mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-[11px] font-bold', STATE_STYLE[s.state].dot)}>
                {s.state === 'TODO' ? i + 1 : <Icon size={13} aria-hidden="true" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
                  {s.label} <StepStateChip state={s.state} />
                </p>
                <p className="text-xs leading-relaxed text-ink-soft">
                  {s.detail}
                  {s.owner === 'VARA' && s.state !== 'DONE' && <span className="font-semibold"> Lo mueve VARA.</span>}
                </p>
                <details className="group mt-1.5">
                  <summary className="cursor-pointer text-xs font-semibold text-brand-700 hover:underline">Cómo se hace este paso</summary>
                  <StepGuideBlock guide={PARTNER_STEP_GUIDE[s.step]} what={PARTNER_STEP_GUIDE[s.step].what} />
                </details>
              </div>
            </li>
          )
        })}
      </ol>

      {next && (
        <Link href={`/partner/onboarding?paso=${next.step}`}
          className="mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-brand-700 px-4 text-sm font-bold text-white transition-colors hover:bg-brand-800">
          Seguir: {next.label} <ArrowRight size={14} aria-hidden="true" />
        </Link>
      )}
      {!next && !progress.ready && (
        <p className="mt-4 text-xs text-ink-soft">Por ahora no te toca nada: lo que falta lo mueve VARA y te avisamos por acá.</p>
      )}
      <div className="mt-5"><Glossary items={PARTNER_GLOSSARY} title="Palabras que vas a ver" /></div>
    </div>
  )
}
