'use client'

import { useMemo } from 'react'
import { AlertTriangle, CircleHelp, ClipboardList, Eye, MessagesSquare, Ruler } from 'lucide-react'
import {
  buildVisitInsights, groupBuyerQuestions, FINDING_SEVERITY_LABELS,
  type FindingSeverity, type VisitFinding,
} from '@/lib/varaVisit/reportInsights'
import type { VisitReport, VisitServiceType } from '@/types/varaVisit'
import { cn } from '@/lib/utils'

/**
 * «Qué significa para tu decisión»: el reporte del partner, leído por VARA.
 *
 * Va debajo del reporte (los hechos) y nunca lo reemplaza. Cada hallazgo muestra primero
 * el hecho tal cual se observó, después qué significa y qué hacer, y con quién confirmarlo.
 */

const SEVERITY_STYLE: Record<FindingSeverity, string> = {
  HIGH: 'bg-[var(--color-danger-soft)] text-[var(--color-danger)]',
  MEDIUM: 'bg-[var(--color-warn-soft)] text-[var(--color-warn)]',
  LOW: 'bg-[var(--color-cream-deep)] text-ink-soft',
}

function SeverityTag({ severity }: { severity: FindingSeverity }) {
  return (
    <span className={cn('inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide', SEVERITY_STYLE[severity])}>
      {FINDING_SEVERITY_LABELS[severity]}
    </span>
  )
}

function Finding({ f }: { f: VisitFinding }) {
  return (
    <li className="rounded-[var(--radius-panel)] border border-cream-line bg-[var(--color-cream-card)] p-3.5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-bold text-ink leading-snug">{f.title}</p>
        <SeverityTag severity={f.severity} />
      </div>
      <div className="mt-2 space-y-1">
        {f.evidence.map(e => (
          <p key={e} className="flex items-start gap-1.5 text-xs text-ink">
            <Eye size={12} className="mt-0.5 flex-shrink-0 text-ink-soft" aria-hidden="true" />
            <span><span className="text-ink-soft">Se observó:</span> {e}</span>
          </p>
        ))}
      </div>
      <p className="mt-2 text-xs leading-relaxed text-ink-soft">{f.meaning}</p>
      {f.nextStep && (
        <p className="mt-2 text-xs leading-relaxed text-ink">
          <span className="font-semibold">Qué hacer: </span>{f.nextStep}
        </p>
      )}
      {f.confirmWith.length > 0 && (
        <p className="mt-1.5 text-[11px] text-ink-soft">Lo confirma: {f.confirmWith.join(', ')}.</p>
      )}
    </li>
  )
}

export function VisitInsightsPanel({
  report, serviceType, className,
}: {
  report: VisitReport
  serviceType: VisitServiceType
  className?: string
}) {
  const ins = useMemo(() => buildVisitInsights(report, { serviceType }), [report, serviceType])
  const isSeller = serviceType === 'SHOW_PROPERTY'

  return (
    <section className={cn('rounded-[var(--radius-panel)] border border-cream-line bg-cream p-4', className)} aria-labelledby={`ins-${report.id}`}>
      <h3 id={`ins-${report.id}`} className="flex items-center gap-2 text-sm font-bold text-ink">
        <Ruler size={14} aria-hidden="true" />
        {isSeller ? 'Qué significa para tu venta' : 'Qué significa para tu decisión'}
      </h3>
      <p className="mt-1 text-xs text-ink-soft">{ins.headline}</p>

      {ins.findings.length > 0 && (
        <ul className="mt-3 space-y-2.5">
          {ins.findings.map(f => <Finding key={f.id} f={f} />)}
        </ul>
      )}

      {ins.askSeller.length > 0 && (
        <div className="mt-4">
          <p className="flex items-center gap-1.5 text-xs font-bold text-ink">
            <CircleHelp size={13} aria-hidden="true" /> Qué preguntarle al vendedor
          </p>
          <ul className="mt-1.5 space-y-1">
            {ins.askSeller.map(q => <li key={q} className="text-xs leading-relaxed text-ink">• {q}</li>)}
          </ul>
        </div>
      )}

      {isSeller && <BuyerQuestions reports={[report]} />}

      {ins.otherFacts.length > 0 && (
        <div className="mt-4">
          <p className="flex items-center gap-1.5 text-xs font-bold text-ink">
            <ClipboardList size={13} aria-hidden="true" /> Otros hechos de la visita
          </p>
          <ul className="mt-1.5 space-y-1">
            {ins.otherFacts.map(o => <li key={o} className="text-xs text-ink-soft">• {o}</li>)}
          </ul>
        </div>
      )}

      <p className="mt-4 flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-soft">
        <AlertTriangle size={12} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
        Son observaciones visibles de una visita, no un peritaje. Lo estructural, el gas, la electricidad y los papeles
        los confirma un profesional matriculado o tu escribano.
      </p>
    </section>
  )
}

/** Para quien vende: qué preguntan los interesados, agrupado por tema, con qué hacer. */
export function BuyerQuestions({ reports, className }: { reports: VisitReport[]; className?: string }) {
  const { topics, other } = useMemo(() => groupBuyerQuestions(reports), [reports])
  if (topics.length === 0 && other.length === 0) return null
  const multi = reports.length > 1
  return (
    <div className={cn('mt-4', className)}>
      <p className="flex items-center gap-1.5 text-xs font-bold text-ink">
        <MessagesSquare size={13} aria-hidden="true" /> Lo que preguntan los interesados
      </p>
      <ul className="mt-2 space-y-2">
        {topics.map(t => (
          <li key={t.id} className="rounded-xl border border-cream-line bg-[var(--color-cream-card)] p-3">
            <p className="text-xs font-bold text-ink">
              {t.label}
              {multi && <span className="font-normal text-ink-soft"> · en {t.visits} de {reports.length} visitas</span>}
            </p>
            <ul className="mt-1 space-y-0.5">
              {t.questions.slice(0, 4).map((q, i) => <li key={`${q}-${i}`} className="text-xs text-ink-soft">«{q}»</li>)}
            </ul>
            <p className="mt-1.5 text-xs text-ink"><span className="font-semibold">Sugerencia: </span>{t.tip}</p>
          </li>
        ))}
      </ul>
      {other.length > 0 && (
        <ul className="mt-2 space-y-0.5">
          {other.map((q, i) => <li key={`${q}-${i}`} className="text-xs text-ink-soft">«{q}»</li>)}
        </ul>
      )}
    </div>
  )
}
