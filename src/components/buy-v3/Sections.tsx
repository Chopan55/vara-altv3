'use client'

import { useState } from 'react'
import { AlertTriangle, Check, Copy, ExternalLink, MessageCircle, Minus, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { UserOverrides } from '@/lib/analysis/normalize'
import type { PropertyAnalysis, PriorityRisk } from '@/lib/analysis/types'
import { describeCostSource, formatAsOf } from '@/lib/analysis/costSource'
import { localRequirements } from '@/lib/analysis/localRequirements'
import { buildProfessionalQuery } from '@/lib/analysis/professionalQuery'
import { buildEvidenceSummary } from '@/lib/analysis/evidenceSummary'
import { buildNextSteps } from '@/lib/analysis/nextSteps'
import { parseCommissionPct, withCommission } from '@/lib/analysis/commission'
import { closingCash, parseRate } from '@/lib/analysis/closingCash'
import { CONDITION_TEXT, copyText, money } from './format'
import { SHARE_NOTE, shareText } from '@/lib/shareText'

export function Section({
  id, title, children, hint,
}: { id?: string; title: string; children: React.ReactNode; hint?: string }) {
  return (
    <section id={id} className="mt-10 scroll-mt-6">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      {hint && <p className="mt-0.5 text-sm text-slate-500">{hint}</p>}
      <div className="mt-3">{children}</div>
    </section>
  )
}

// ───────────────────────── Encaje y lo que se ve bien ─────────────────────────

export function FitSection({ analysis }: { analysis: PropertyAnalysis }) {
  const fit = analysis.userFit
  if (fit.state !== 'EVALUATED') return null
  const icon = {
    MATCH: <Check size={15} className="mt-0.5 shrink-0 text-emerald-600" />,
    MISMATCH: <X size={15} className="mt-0.5 shrink-0 text-rose-600" />,
    UNKNOWN: <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber-600" />,
  }
  return (
    <Section title="Qué tan bien encaja" hint={fit.scoreExplanation}>
      <ul className="space-y-2">
        {fit.items.map(i => (
          <li key={i.key} className="flex gap-2 text-sm text-slate-700">
            {icon[i.status]}
            <span><span className="font-medium">{i.label}.</span> {i.detail}</span>
          </li>
        ))}
      </ul>
    </Section>
  )
}

export function GoodSection({ analysis }: { analysis: PropertyAnalysis }) {
  const items: string[] = []
  const p = analysis.pricePositioning
  if (p.position === 'WITHIN' && p.confidence !== 'INSUFFICIENT') items.push('El precio publicado está dentro del rango de los avisos más comparables.')
  if (p.position === 'BELOW' && p.confidence !== 'INSUFFICIENT') items.push('El precio publicado está por debajo de los avisos más comparables.')
  analysis.userFit.items
    .filter(i => i.status === 'MATCH' && i.importance !== 'NICE_TO_HAVE')
    .slice(0, 4)
    .forEach(i => items.push(i.detail))
  if (analysis.extractionQuality.completeness >= 0.75) items.push('El aviso trae casi todos los datos clave.')
  if (items.length === 0) return null

  return (
    <Section title="Lo que se ve bien">
      <ul className="space-y-2">
        {items.slice(0, 5).map(t => (
          <li key={t} className="flex gap-2 text-sm text-slate-700">
            <Check size={15} className="mt-0.5 shrink-0 text-emerald-600" />{t}
          </li>
        ))}
      </ul>
    </Section>
  )
}

// ───────────────────────── Qué miraría ─────────────────────────

function RiskItem({ r }: { r: PriorityRisk }) {
  return (
    <li className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="font-medium text-slate-900">{r.title}</p>
      <p className="mt-1 text-sm text-slate-600">{r.reason}</p>
      {r.nextAction && <p className="mt-2 text-sm text-brand-700">→ {r.nextAction}</p>}
    </li>
  )
}

export function RisksSection({ risks }: { risks: PriorityRisk[] }) {
  const [all, setAll] = useState(false)
  if (risks.length === 0) return null
  const visible = all ? risks : risks.slice(0, 3)
  return (
    <Section id="riesgos" title="Qué miraría antes de avanzar">
      <ul className="space-y-2">{visible.map(r => <RiskItem key={r.id} r={r} />)}</ul>
      {risks.length > 3 && (
        <button type="button" onClick={() => setAll(a => !a)}
          className="mt-3 text-sm font-medium text-brand-700 hover:underline">
          {all ? 'Ver menos' : `Ver todos (${risks.length})`}
        </button>
      )}
    </Section>
  )
}

// ───────────────────────── Lo que falta → acción ─────────────────────────

type FieldInput = { kind: 'number' | 'condition'; unit?: string; build: (v: string) => UserOverrides | null }

const FIELD_INPUT: Record<string, FieldInput> = {
  coveredArea: { kind: 'number', unit: 'm²', build: v => num(v, n => ({ coveredArea: n })) },
  landArea: { kind: 'number', unit: 'm²', build: v => num(v, n => ({ landArea: n })) },
  ageYears: { kind: 'number', unit: 'años', build: v => num(v, n => ({ ageYears: n }), true) },
  bathrooms: { kind: 'number', build: v => num(v, n => ({ bathrooms: n })) },
  bedrooms: { kind: 'number', build: v => num(v, n => ({ bedrooms: n })) },
  expenses: { kind: 'number', unit: 'ARS / mes', build: v => num(v, n => ({ expenses: n })) },
  price: { kind: 'number', unit: 'USD', build: v => num(v, n => ({ price: n, currency: 'USD' })) },
  condition: {
    kind: 'condition',
    build: v => (v in CONDITION_TEXT ? { condition: v as keyof typeof CONDITION_TEXT } : null),
  },
}

function num(v: string, make: (n: number) => UserOverrides, allowZero = false): UserOverrides | null {
  const n = Number(v.replace(',', '.'))
  if (!isFinite(n) || n < 0 || (n === 0 && !allowZero)) return null
  return make(n)
}

/** En México el precio y la cuota de mantenimiento se confirman en pesos mexicanos. */
function fieldInput(field: string, country: string): FieldInput | undefined {
  if (country === 'MX') {
    if (field === 'expenses') return { kind: 'number', unit: 'MXN / mes', build: v => num(v, n => ({ expenses: n })) }
    if (field === 'price') return { kind: 'number', unit: 'MXN', build: v => num(v, n => ({ price: n, currency: 'MXN' })) }
  }
  return FIELD_INPUT[field]
}

function ConfirmField({ field, label, country, onConfirm }: {
  field: string; label: string; country: string; onConfirm: (p: UserOverrides) => void
}) {
  const spec = fieldInput(field, country)
  const [value, setValue] = useState('')
  if (!spec) return null
  const submit = () => {
    const patch = spec.build(value)
    if (patch) onConfirm(patch)
  }
  return (
    <div className="mt-2 flex items-center gap-2">
      {spec.kind === 'condition' ? (
        <select value={value} onChange={e => setValue(e.target.value)}
          className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm" aria-label="Estado de conservación">
          <option value="">Elegí…</option>
          {Object.entries(CONDITION_TEXT).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
        </select>
      ) : (
        <input value={value} onChange={e => setValue(e.target.value)} inputMode="decimal"
          className="w-28 rounded-lg border border-slate-300 px-2 py-1.5 text-sm" aria-label={label} />
      )}
      {spec.unit && <span className="text-xs text-slate-500">{spec.unit}</span>}
      <button type="button" onClick={submit} disabled={!value}
        className="rounded-lg bg-brand-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-800 disabled:opacity-40">
        Confirmar
      </button>
    </div>
  )
}

export function MissingSection({
  analysis, onConfirm, onAction,
}: {
  analysis: PropertyAnalysis
  onConfirm: (p: UserOverrides) => void
  onAction: (kind: 'copy' | 'whatsapp') => void
}) {
  const { items, draftMessage } = analysis.missingInformation
  const country = analysis.subjectProperty.country
  const [open, setOpen] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [shareNote, setShareNote] = useState('')
  if (items.length === 0) return null

  const count = items.length
  const title = count === 1 ? 'Me falta un dato' : `Necesito ${count === 2 ? 'dos' : count === 3 ? 'tres' : count} datos`

  return (
    <Section id="faltantes" title={title} hint={country === 'MX' ? 'Con esto mejoro la evaluación. Si ya lo sabes, confírmalo; si no, pregúntalo.' : 'Con esto mejoro la evaluación. Si ya lo sabés, confirmalo; si no, preguntalo.'}>
      <ul className="space-y-2">
        {items.map(i => (
          <li key={i.field} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-medium text-slate-900">{i.label}</p>
                <p className="text-sm text-slate-500">{i.why}</p>
              </div>
              {fieldInput(i.field, country) && (
                <button type="button" onClick={() => setOpen(open === i.field ? null : i.field)}
                  className="min-h-11 shrink-0 rounded-full border border-slate-300 px-4 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
                  Lo sé
                </button>
              )}
            </div>
            {open === i.field && <ConfirmField field={i.field} label={i.label} country={country} onConfirm={p => { setOpen(null); onConfirm(p) }} />}
          </li>
        ))}
      </ul>

      {draftMessage && (
        <div className="mt-4 rounded-xl bg-slate-50 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Preguntar</p>
          <p className="mt-1 text-sm text-slate-800">{draftMessage}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button"
              onClick={async () => { if (await copyText(draftMessage)) { setCopied(true); onAction('copy'); setTimeout(() => setCopied(false), 2000) } }}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-700 px-3 py-2 text-sm font-medium text-white hover:bg-brand-800 min-h-11">
              <Copy size={14} /> {copied ? 'Copiado' : 'Copiar mensaje'}
            </button>
            <button type="button" onClick={async () => { const r = await shareText(draftMessage); setShareNote(SHARE_NOTE[r]); onAction('whatsapp') }}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-white min-h-11">
              <MessageCircle size={14} /> Compartir (WhatsApp u otra app)
            </button>
          </div>
          {shareNote && <p role="status" className="mt-2 text-xs text-slate-700">{shareNote}</p>}
          <p className="mt-2 text-xs text-slate-500">{country === 'MX' ? 'VARA no envía nada: tú eliges a quién y cuándo.' : 'VARA no envía nada: vos elegís a quién y cuándo.'}</p>
        </div>
      )}
    </Section>
  )
}

// ───────────────────────── Costo total ─────────────────────────

const KIND_BADGE = {
  KNOWN: 'bg-emerald-50 text-emerald-700',
  ESTIMATED: 'bg-amber-50 text-amber-700',
  NOT_INCLUDED: 'bg-slate-100 text-slate-600',
} as const
const KIND_TEXT = { KNOWN: 'Dato del aviso', ESTIMATED: 'Estimado', NOT_INCLUDED: 'No incluido' } as const

function CostSourceNote({ basis }: { basis: string }) {
  const src = describeCostSource(basis)
  if (src.kind === 'AVISO') return null
  return (
    <p className="mt-1 text-[11px] text-slate-500">
      Fuente:{' '}
      {src.url ? (
        <a href={src.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 underline decoration-slate-300 underline-offset-2 hover:text-slate-700">
          {src.label} <ExternalLink size={10} aria-hidden />
        </a>
      ) : src.label}
    </p>
  )
}

export type CostRoute = '' | 'direct' | 'agency'

export function CostSection({ analysis, route, setRoute, pctRaw, setPctRaw }: {
  analysis: PropertyAnalysis
  route: CostRoute
  setRoute: (r: CostRoute) => void
  pctRaw: string
  setPctRaw: (v: string) => void
}) {
  const c = analysis.estimatedTransactionCost
  const [rateRaw, setRateRaw] = useState('')
  if (c.lines.length === 0 && c.notIncluded.length === 0) return null
  const isMX = c.jurisdiction === 'MX'
  const pct = route === 'agency' ? parseCommissionPct(pctRaw) : null
  const withCom = withCommission(c, pct)
  const lines = withCom.line ? [...c.lines, withCom.line] : c.lines
  const total = withCom.totalRange

  return (
    <Section id="costos" title="¿Cuánta plata podrías necesitar?" hint="Precio más costos de la operación. Los costos son un rango estimado.">
      {total ? (
        <p className="text-2xl font-semibold text-slate-900">
          {money(total.min, total.currency)} – {money(total.max, total.currency).replace(`${total.currency} `, '')}
        </p>
      ) : (
        <p className="text-sm text-slate-600">No puedo estimar el total con los datos disponibles.</p>
      )}
      <ul className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
        {lines.map(l => (
          <li key={l.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
            <div>
              <p className="text-slate-800">{l.label}</p>
              <span className={cn('mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium', KIND_BADGE[l.kind])}>
                {l.id === 'commission' ? (isMX ? 'Lo cargaste tú' : 'Lo cargaste vos') : KIND_TEXT[l.kind]}
              </span>
              {l.id !== 'commission' && <CostSourceNote basis={l.basis} />}
            </div>
            <p className="text-right font-medium text-slate-900">
              {l.min !== null && l.max !== null
                ? l.min === l.max ? money(l.min, l.currency) : `${money(l.min, l.currency)} – ${money(l.max, l.currency).replace(`${l.currency} `, '')}`
                : '—'}
            </p>
          </li>
        ))}
      </ul>
      {(() => {
        const cc = closingCash(c, parseRate(rateRaw))
        if (!cc) return null
        const usd = (n: number) => money(n, 'USD')
        return (
          <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4 text-sm">
            <p className="font-medium text-slate-900">Plata para el cierre</p>
            <ul className="mt-2 space-y-1 text-slate-700">
              <li>En dólares, para el precio: <strong>{usd(cc.priceUSD)}</strong>{withCom.line ? ` (más la comisión que cargaste)` : ''}.</li>
              <li>
                Gastos de escritura: {usd(cc.feesUSD.min)}{cc.feesUSD.max !== cc.feesUSD.min ? ` – ${usd(cc.feesUSD.max).replace('USD ', '')}` : ''}. El escribano los liquida en pesos
                {cc.feesARS
                  ? <>: unos <strong>{money(cc.feesARS.min, 'ARS')}{cc.feesARS.max !== cc.feesARS.min ? ` – ${money(cc.feesARS.max, 'ARS').replace('ARS ', '')}` : ''}</strong> a {money(parseRate(rateRaw) ?? 0, 'ARS')} por dólar (la cotización que cargaste).</>
                  : '.'}
              </li>
            </ul>
            <label className="mt-3 block print:hidden">
              <span className="text-slate-600">Cotización del dólar que vas a usar (pesos por dólar):</span>
              <input inputMode="decimal" value={rateRaw} onChange={e => setRateRaw(e.target.value)} placeholder="Ej.: 1.200"
                className="mt-1.5 block w-36 rounded-lg border border-slate-300 px-3 py-2" aria-label="Cotización del dólar en pesos" />
            </label>
            <p className="mt-2 text-xs text-slate-500">Es una cuenta para planificar con la cotización que elegís vos; el monto final lo liquida el escribano el día de la firma.</p>
          </div>
        )
      })()}
      <fieldset className="mt-4 rounded-xl border border-slate-200 bg-white p-4 text-sm print:hidden">
        <legend className="px-1 text-slate-700">¿Cómo vas a seguir con esta propiedad?</legend>
        <div className="mt-1 flex flex-wrap gap-2">
          <button type="button" aria-pressed={route === 'direct'} onClick={() => setRoute('direct')}
            className={cn('min-h-11 rounded-lg border px-3 py-2', route === 'direct' ? 'border-brand-700 bg-brand-50 text-brand-800' : 'border-slate-300 text-slate-700')}>
            Directo con el dueño
          </button>
          <button type="button" aria-pressed={route === 'agency'} onClick={() => setRoute('agency')}
            className={cn('min-h-11 rounded-lg border px-3 py-2', route === 'agency' ? 'border-brand-700 bg-brand-50 text-brand-800' : 'border-slate-300 text-slate-700')}>
            {isMX ? 'Con un asesor inmobiliario' : 'Con una inmobiliaria'}
          </button>
        </div>
        {route === 'agency' && (
          <label className="mt-3 block">
            <span className="text-slate-600">{isMX ? '¿Qué comisión te cobra a ti, en %? (pregúntale a quién representa)' : '¿Qué comisión te cobra a vos, en %? (si no la sabés, preguntala antes de avanzar)'}</span>
            <input inputMode="decimal" value={pctRaw} onChange={e => setPctRaw(e.target.value)} placeholder="Ej.: 3"
              className="mt-1.5 block w-32 rounded-lg border border-slate-300 px-3 py-2" aria-label="Comisión en porcentaje"
              aria-invalid={pctRaw.trim() !== '' && pct === null} aria-describedby={pctRaw.trim() !== '' && pct === null ? 'pct-error' : undefined} />
            {pctRaw.trim() !== '' && pct === null && <span id="pct-error" className="mt-1 block text-xs text-rose-700">{isMX ? 'Escribe un número mayor que 0 y hasta 10.' : 'Poné un número mayor que 0 y hasta 10.'}</span>}
            {!c.lines.some(l => l.id === 'price' && l.min !== null) && <span className="mt-1 block text-xs text-slate-500">Sin el precio del aviso no puedo calcular la comisión.</span>}
          </label>
        )}
        {route === 'direct' && (
          <p className="mt-3 text-slate-600">
            {isMX
              ? 'Sin comisión. Igual vas a necesitar notario, avalúo y certificados: VARA te guía en cada paso y en la negociación.'
              : 'Sin comisión. Igual vas a necesitar escribano y los mismos papeles: VARA te guía en cada paso y en la negociación.'}
          </p>
        )}
      </fieldset>
      {formatAsOf(c.dataAsOf) && (
        <p className="mt-2 text-xs text-slate-500">
          Datos regulatorios revisados por VARA al {formatAsOf(c.dataAsOf)}. {c.jurisdiction === 'MX' ? 'Confirma los importes con tu notario antes de firmar.' : 'Confirmá los importes con tu escribano antes de firmar.'}
        </p>
      )}
      {c.notIncluded.length > 0 && (
        <div className="mt-3">
          <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500"><Minus size={12} /> No incluido en el total</p>
          <ul className="mt-1 list-disc pl-5 text-xs text-slate-500">
            {c.notIncluded.filter(n => !(withCom.line && /^Comisión de la inmobiliaria|^Comisión del asesor inmobiliario/.test(n))).map(n => <li key={n}>{n}</li>)}
          </ul>
        </div>
      )}
      {c.assumptions.length > 0 && (
        <ul className="mt-3 list-disc pl-5 text-xs text-slate-500">
          {c.assumptions.map(a => <li key={a}>{a}</li>)}
        </ul>
      )}
    </Section>
  )
}

// ───────────────────────── Requisitos del municipio ─────────────────────────

export function LocalRequirementsSection({ analysis }: { analysis: PropertyAnalysis }) {
  const sp = analysis.subjectProperty
  const lr = localRequirements(
    analysis.estimatedTransactionCost.region,
    sp.country,
    [sp.fields.city?.value as string | null | undefined, sp.fields.neighborhood?.value as string | null | undefined],
  )
  const [chosen, setChosen] = useState<string>('')
  if (!lr) return null
  const muni = lr.detected ?? lr.municipalities.find(m => m.name === chosen) ?? null
  const isMX = (sp.country ?? '').toUpperCase() === 'MX'

  return (
    <Section id="municipio" title={isMX ? 'Lo que pide el municipio' : 'Lo que pide el partido'} hint="Además de los papeles generales, cada municipio tiene los suyos.">
      <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
        {lr.detected ? (
          <p className="text-slate-600">Según el aviso, la propiedad está en <strong>{lr.detected.name}</strong>. {isMX ? 'Si no es así, avísale a tu notario.' : 'Si no es así, avisale a tu escribano.'}</p>
        ) : (
          <label className="block">
            <span className="text-slate-600">{isMX ? 'Confirma el municipio o alcaldía' : 'Confirmá el partido'} donde está la propiedad:</span>
            <select
              value={chosen}
              onChange={e => setChosen(e.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">{isMX ? 'Elige…' : 'Elegí…'}</option>
              {lr.municipalities.map(m => <option key={m.name} value={m.name}>{m.name}</option>)}
              <option value="__otro">Otro</option>
            </select>
          </label>
        )}
        <ul className="mt-3 list-disc space-y-1 pl-5">
          <li>{lr.general}.</li>
          {muni?.extraRequirements.map(r => <li key={r}>{r}.</li>)}
        </ul>
        <p className="mt-3 text-xs text-slate-500">
          {isMX
            ? 'Pídele al vendedor la última boleta del predial y del agua para conocer el importe; la constancia de no adeudo vigente es la que confirma que no hay deuda.'
            : 'Pedile al vendedor la última boleta de tasas municipales para conocer el importe; el libre deuda vigente es el que confirma que no hay deuda.'}
          {!muni && chosen === '__otro' && (isMX ? ' Para este municipio todavía no tengo requisitos propios cargados: consúltalos con tu notario.' : ' Para este partido todavía no tengo requisitos propios cargados: consultalos con tu escribano.')}
        </p>
      </div>
    </Section>
  )
}

// ───────────────────────── Consulta para el escribano ─────────────────────────

export function ProfessionalQuerySection({ analysis }: { analysis: PropertyAnalysis }) {
  const [copied, setCopied] = useState(false)
  const sp = analysis.subjectProperty
  const isMX = (sp.country ?? '').toUpperCase() === 'MX'
  const lr = localRequirements(analysis.estimatedTransactionCost.region, sp.country,
    [sp.fields.city?.value as string | null | undefined, sp.fields.neighborhood?.value as string | null | undefined])
  const msg = buildProfessionalQuery(analysis, lr?.detected?.name ?? null)
  const pro = isMX ? 'notario' : 'escribano'

  return (
    <Section id="consulta" title={`${isMX ? 'Llega' : 'Llegá'} a tu ${pro} con las preguntas claras`} hint={`El ${pro} es quien revisa los papeles y busca salidas a los problemas. Esta consulta junta lo que VARA ya detectó.`}>
      <div className="rounded-xl bg-slate-50 p-4">
        <pre className="whitespace-pre-wrap break-words font-sans text-sm text-slate-800">{msg}</pre>
        <div className="mt-3 flex flex-wrap gap-2 print:hidden">
          <button type="button"
            onClick={async () => { if (await copyText(msg)) { setCopied(true); setTimeout(() => setCopied(false), 2000) } }}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-700 px-3 py-2 text-sm font-medium text-white hover:bg-brand-800 min-h-11">
            <Copy size={14} /> {copied ? 'Copiado' : 'Copiar consulta'}
          </button>
          <a href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-white min-h-11">
            <MessageCircle size={14} /> Compartir (WhatsApp u otra app)
          </a>
        </div>
        <p className="mt-2 text-xs text-slate-500">{isMX ? 'Si abres WhatsApp, el texto pasa a WhatsApp y tú eliges si se lo mandas a alguien.' : 'Si abrís WhatsApp, el texto pasa a WhatsApp y vos elegís si se lo mandás a alguien.'}</p>
      </div>
      <div className="mt-3 rounded-xl border border-slate-200 bg-white p-4 text-sm print:hidden">
        <p className="font-medium text-slate-900">{isMX ? '¿No tienes notario?' : '¿No tenés escribano?'}</p>
        <p className="mt-0.5 text-slate-600">
          {isMX
            ? 'Puedes ir con el que tú elijas o pedirle a VARA que te recomiende uno. Te respondemos por mail.'
            : 'Podés ir con el que elijas vos o pedirle a VARA que te recomiende uno. Te respondemos por mail.'}
        </p>
        <a href={`/?tema=${isMX ? 'notario' : 'escribano'}#contacto`}
          className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-full border border-slate-300 px-3 py-2 font-medium text-slate-700 hover:bg-slate-50">
          {isMX ? 'Pedirle un notario a VARA' : 'Pedirle un escribano a VARA'}
        </a>
      </div>
    </Section>
  )
}

// ───────────────────────── Semáforo de evidencia ─────────────────────────

export function EvidenceLightsSection({ analysis }: { analysis: PropertyAnalysis }) {
  const e = buildEvidenceSummary(analysis)
  const isMX = (analysis.subjectProperty.country ?? '').toUpperCase() === 'MX'
  const cols = [
    { t: 'Lo que sabemos', d: isMX ? 'Del anuncio o de lo que confirmaste tú.' : 'Del aviso o de lo que confirmaste vos.', items: e.known, dot: 'bg-emerald-500' },
    { t: 'Lo que estimamos', d: 'Cálculo de VARA: no es un dato confirmado.', items: e.estimated, dot: 'bg-amber-500' },
    { t: 'Lo que falta confirmar', d: isMX ? 'Pregúntalo antes de dar dinero; lo cierra tu notario.' : 'Preguntalo antes de dar plata; lo cierra tu escribano.', items: e.toConfirm, dot: 'bg-rose-500' },
  ]
  return (
    <Section id="semaforo-evidencia" title="De dónde sale cada cosa" hint="Para que sepas qué es dato, qué es estimado y qué falta confirmar.">
      <div className="grid gap-3 sm:grid-cols-3">
        {cols.map(c => (
          <div key={c.t} className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
            <p className="flex items-center gap-2 font-semibold text-slate-900"><span aria-hidden="true" className={cn('h-2.5 w-2.5 rounded-full', c.dot)} />{c.t}</p>
            <p className="mt-0.5 text-xs text-slate-500">{c.d}</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-700">
              {c.items.map(i => <li key={i}>{i}</li>)}
            </ul>
          </div>
        ))}
      </div>
    </Section>
  )
}

// ───────────────────────── Detalle ─────────────────────────

export function DetailSection({ analysis }: { analysis: PropertyAnalysis }) {
  const t = analysis.timings
  const sec = (ms: number | null) => (ms === null ? '—' : `${(ms / 1000).toFixed(1)} s`)
  return (
    <Section title="Detalle">
      <details className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
        <summary className="cursor-pointer font-medium">Cómo llegué a esto</summary>
        <div className="mt-3 space-y-3">
          <p>{analysis.comparableEvidence.methodology}</p>
          {analysis.pricePositioning.comparableListingRange && (
            <p className="text-slate-500">{analysis.pricePositioning.comparableListingRange.method}</p>
          )}
          <div>
            <p className="font-medium">Confianza: {analysis.pricePositioning.confidence === 'HIGH' ? 'alta' : analysis.pricePositioning.confidence === 'MEDIUM' ? 'media' : analysis.pricePositioning.confidence === 'LOW' ? 'baja' : 'insuficiente'}</p>
            <ul className="mt-1 list-disc pl-5 text-slate-600">
              {analysis.pricePositioning.confidenceReasons.map(r => <li key={r}>{r}</li>)}
            </ul>
          </div>
          <div>
            <p className="font-medium">Datos del aviso</p>
            <p className="text-slate-600">
              Leídos: {analysis.extractionQuality.present.join(', ') || 'ninguno'}.{' '}
              Sin confirmar: {analysis.extractionQuality.missing.join(', ') || 'ninguno'}.
            </p>
            {analysis.extractionQuality.warnings.map(w => <p key={w} className="text-amber-700">{w}</p>)}
          </div>
          <p className="text-xs text-slate-500">
            Reconocí la propiedad en {sec(t.timeToPropertyMs)}, encontré comparables en {sec(t.timeToComparablesMs)} y
            armé la conclusión en {sec(t.timeToConclusionMs)}.
          </p>
        </div>
      </details>
    </Section>
  )
}

// ───────────────────────── Tu plan para esta propiedad ─────────────────────────

export function NextStepsSection({ analysis, onJump }: { analysis: PropertyAnalysis; onJump: (id: string) => void }) {
  const steps = buildNextSteps(analysis)
  const isMX = (analysis.subjectProperty.country ?? '').toUpperCase() === 'MX'
  return (
    <Section id="plan" title="Tu plan para esta propiedad" hint={isMX ? 'En este orden. Cada paso te lleva a lo que necesitas.' : 'En este orden. Cada paso te lleva a lo que necesitás.'}>
      <ol className="space-y-2">
        {steps.map((s, i) => (
          <li key={s.id} className="flex gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-700 text-sm font-semibold text-white">{i + 1}</span>
            <div className="min-w-0">
              <p className="font-medium text-slate-900">{s.title}</p>
              <p className="mt-0.5 text-sm text-slate-600">{s.detail}</p>
              <a href={s.href}
                onClick={s.href.startsWith('#') ? e => { e.preventDefault(); onJump(s.href.slice(1)) } : undefined}
                className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 print:hidden">
                {s.cta}
              </a>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  )
}
