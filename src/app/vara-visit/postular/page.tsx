'use client'
import { useCallback, useState } from 'react'
import Link from 'next/link'
import { CheckCircle2, Loader2 } from 'lucide-react'
import { useLoad } from '@/hooks/useLoad'
import { applyAsPartner, myPartnerApplication, type MyApplication } from '@/lib/supabase/beta'
import { hasSession } from '@/lib/supabase/visits'
import { accountUrl } from '@/lib/auth/entryJourney'

/**
 * Postulación a VARA Visit. No es una invitación en cadena: una recomendación solo queda registrada y
 * VARA revisa cada postulación a mano (identidad, zona, experiencia y capacitación). Nadie queda aprobado por postularse.
 */

const STATUS_TEXT: Record<string, { title: string; body: string }> = {
  APPLICANT: { title: 'Recibimos tu postulación', body: 'Nuestro equipo la va a revisar. Te escribimos al email de tu cuenta.' },
  IN_REVIEW: { title: 'Tu postulación está en revisión', body: 'Estamos validando tu zona y tu experiencia. Puede pedirte más datos.' },
  APPROVED: { title: 'Aceptamos tu postulación para seguir', body: 'Falta el proceso completo: verificación de identidad, capacitación obligatoria y visitas supervisadas. Todavía no sos partner activo.' },
  REJECTED: { title: 'Por ahora no podemos avanzar', body: 'Gracias por tu interés en VARA Visit. Más adelante podés volver a postularte.' },
  SUSPENDED: { title: 'Tu postulación está suspendida', body: 'Escribinos si querés revisar el motivo.' },
}
const ERRORS: Record<string, string> = {
  NO_CONSENT: 'Para postularte tenés que aceptar que revisemos tus datos.',
  INVALID_FORM: 'Completá la zona y contanos tu experiencia (al menos unas líneas).',
  EMAIL_NOT_VERIFIED: 'Primero confirmá tu email.',
  ALREADY_PARTNER: 'Ya sos parte de VARA Visit.',
  ALREADY_APPLIED: 'Ya enviaste tu postulación.',
  INVALID_NOMINATION: 'El código de recomendación no es válido o ya fue usado. Podés postularte sin código.',
  NOT_SIGNED_IN: 'Entrá a tu cuenta para postularte.',
}

export default function PartnerApplyPage() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null)
  const [app, setApp] = useState<MyApplication>(null)
  const [zone, setZone] = useState('')
  const [experience, setExperience] = useState('')
  const [nomination, setNomination] = useState('')
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    const s = await hasSession()
    setSignedIn(s)
    if (s) setApp((await myPartnerApplication()).data ?? null)
  }, [])
  useLoad(load)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setError(null)
    const r = await applyAsPartner({ zone, experience, consent, nomination })
    setBusy(false)
    if (r.error || !r.data?.ok) { setError(ERRORS[r.data?.reason ?? ''] ?? 'No pudimos enviar tu postulación. Probá de nuevo.'); return }
    await load()
  }

  if (signedIn === null) return <div role="status" className="flex min-h-[60vh] items-center justify-center"><Loader2 size={22} className="animate-spin text-slate-300" aria-label="Cargando" /></div>

  const input = 'mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-200'

  return (
    <main className="mx-auto max-w-xl px-4 py-8 pb-16">
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Postulate a VARA Visit</h1>
      <p className="mt-2 text-sm text-slate-600">
        Los Visit Partners muestran propiedades y acompañan visitas. Cada postulación la revisa una persona de VARA: no alcanza con una invitación.
      </p>

      {!signedIn && (
        <div className="mt-6 rounded-2xl border border-slate-200/70 bg-white p-5 text-center shadow-card">
          <p className="text-sm text-slate-600">Para postularte necesitás una cuenta con el email confirmado.</p>
          <Link href={accountUrl('/vara-visit/postular', 'signup')} className="mt-4 inline-block rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800">Entrar o crear cuenta</Link>
        </div>
      )}

      {signedIn && app && app.status !== 'APPLICANT' ? <Status status={app.status} /> : null}
      {signedIn && app && app.status === 'APPLICANT' && <Status status="APPLICANT" />}

      {signedIn && !app && (
        <form onSubmit={submit} className="mt-6 space-y-4 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card">
          <label className="block text-sm font-semibold text-slate-800">Zona donde podrías trabajar
            <input value={zone} onChange={e => setZone(e.target.value)} maxLength={120} className={input} placeholder="Ej.: Pilar y Escobar" />
          </label>
          <label className="block text-sm font-semibold text-slate-800">Tu experiencia
            <textarea value={experience} onChange={e => setExperience(e.target.value)} maxLength={1000} rows={5} className={input} placeholder="Contanos a qué te dedicás y qué experiencia tenés con propiedades o atención al público." />
          </label>
          <label className="block text-sm font-semibold text-slate-800">Código de recomendación <span className="font-normal text-slate-500">(opcional)</span>
            <input value={nomination} onChange={e => setNomination(e.target.value)} autoComplete="off" spellCheck={false} className={input} />
          </label>
          <label className="flex items-start gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} className="mt-1" />
            <span>Acepto que VARA revise estos datos y me pida verificar mi identidad, mi zona y mi experiencia. Puedo retirar mi postulación y pedir que borren mis datos cuando quiera.</span>
          </label>
          {error && <p role="alert" className="text-sm text-amber-700">{error}</p>}
          <button type="submit" disabled={busy} className="w-full rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-50">{busy ? 'Enviando…' : 'Enviar postulación'}</button>
        </form>
      )}
    </main>
  )
}

function Status({ status }: { status: string }) {
  const t = STATUS_TEXT[status] ?? STATUS_TEXT.APPLICANT
  return (
    <div role="status" className="mt-6 rounded-2xl border border-slate-200/70 bg-white p-6 text-center shadow-card">
      <CheckCircle2 size={28} className="mx-auto text-brand-600" aria-hidden="true" />
      <h2 className="mt-3 text-lg font-extrabold text-slate-900">{t.title}</h2>
      <p className="mt-2 text-sm text-slate-600">{t.body}</p>
    </div>
  )
}
