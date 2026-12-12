'use client'
import { useCallback, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { useLoad } from '@/hooks/useLoad'
import type { PartnerPublicProfile } from '@/types/varaVisit'
import { adminListVerificationsLite, adminListTrainingsLite } from '@/lib/supabase/visitsAdmin'
import { partnerFunnel, type PartnerFunnel } from '@/lib/varaVisit/partnerFunnel'

const pct = (x: number | null) => (x === null ? 's/d' : `${Math.round(x * 100)}%`)

/**
 * Embudo del alta de Visit Partners, con datos reales de la base (vista solo para ADMIN; RLS protege).
 * Sin partners no inventa nada: lo dice.
 */
export function PartnerFunnelTab({ partners }: { partners: PartnerPublicProfile[] }) {
  const [funnel, setFunnel] = useState<PartnerFunnel | null>(null)
  const [failed, setFailed] = useState(false)
  const load = useCallback(async () => {
    const [v, t] = await Promise.all([adminListVerificationsLite(), adminListTrainingsLite()])
    if (!v || !t) { setFailed(true); return }
    setFunnel(partnerFunnel(partners, v, t))
  }, [partners])
  useLoad(load)

  if (failed) return <p className="text-sm text-red-700">No se pudieron leer las verificaciones o la capacitación.</p>
  if (!funnel) return <Loader2 size={20} className="animate-spin text-slate-400" aria-hidden="true" />
  if (funnel.total === 0) {
    return <p className="rounded-2xl border border-slate-200/70 bg-white p-8 text-center text-sm text-slate-500">Todavía no hay postulaciones de Visit Partners.</p>
  }

  const max = funnel.stages[0].count || 1
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200/70 bg-white p-5">
        <h2 className="text-sm font-bold text-slate-900">Embudo del alta</h2>
        <p className="mt-1 text-xs text-slate-500">Estricto: para llegar a una etapa hay que haber pasado las anteriores.</p>
        <ol className="mt-4 space-y-2.5">
          {funnel.stages.map((s, i) => (
            <li key={s.id}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-semibold text-slate-800">{s.label}</span>
                <span className="tabular-nums text-slate-600">
                  <strong className="text-slate-900">{s.count}</strong> · {pct(s.ofTotal)}
                  {i > 0 && s.dropFromPrevious > 0 && <span className="ml-2 text-red-600">−{s.dropFromPrevious}</span>}
                </span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-brand-500" style={{ width: `${(s.count / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/70 bg-white p-4">
          <p className="text-xs font-semibold text-slate-500">Aprobación del examen</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">{pct(funnel.quiz.passRate)}</p>
          <p className="text-xs text-slate-500">{funnel.quiz.passed} de {funnel.quiz.took} que rindieron</p>
        </div>
        <div className="rounded-2xl border border-slate-200/70 bg-white p-4">
          <p className="text-xs font-semibold text-slate-500">Días hasta la aprobación (mediana)</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">{funnel.medianDaysToApproval ?? 's/d'}</p>
          <p className="text-xs text-slate-500">Aproximado: del alta del perfil a la última revisión. {funnel.approvedWithDates} aprobados con fecha.</p>
        </div>
        <div className="rounded-2xl border border-slate-200/70 bg-white p-4">
          <p className="text-xs font-semibold text-slate-500">Visitas completadas (activos)</p>
          <p className="mt-1 text-sm text-slate-800 tabular-nums">
            1ª: <strong>{funnel.visits.first}</strong> · 3ª: <strong>{funnel.visits.third}</strong> · 10ª: <strong>{funnel.visits.tenth}</strong>
          </p>
          <p className="text-xs text-slate-500">De {funnel.visits.active} partners activos.</p>
        </div>
      </div>
      <p className="text-xs text-slate-500">
        Satisfacción del partner en los primeros 30 días: no se mide todavía (no hay encuesta al partner).
      </p>
    </div>
  )
}
