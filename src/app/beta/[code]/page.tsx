'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ArrowRight, CalendarClock, Check, Database, Loader2, ShieldCheck, Sparkles, UserRound } from 'lucide-react'
import { VaraLogo } from '@/components/ui/VaraLogo'
import { previewInvite, type InvitePreview } from '@/lib/supabase/beta'
import { hasSession } from '@/lib/supabase/visits'
import { accountUrl } from '@/lib/auth/entryJourney'
import { BETA_CODE_KEY, INVITE_CODE_RE, PREVIEW_MESSAGES, betaEndText } from '@/lib/beta/rules'
import { AlertTriangle } from 'lucide-react'

/**
 * Pantalla de quien recibe una invitación. Pública: el código del link es el secreto.
 * No se pide nada acá: primero se explica qué es VARA, qué incluye la beta y qué se hace con los datos.
 */

const INCLUDES = [
  'Pegás el link de un aviso y ves cuánto sale de verdad, cómo está el precio y qué preguntar.',
  'Tu operación paso a paso hasta la escritura, con los documentos ordenados.',
  'Un asistente que te acompaña, y preguntas listas para tu escribano.',
  'Comprar o vender sin comisión inmobiliaria: pagás un plan, no un porcentaje.',
]

export default function BetaInvitePage() {
  const { code } = useParams<{ code: string }>()
  const [state, setState] = useState<{ kind: 'loading' } | { kind: 'ok'; data: InvitePreview; signedIn: boolean } | { kind: 'problem'; reason: string }>({ kind: 'loading' })

  useEffect(() => {
    let alive = true
    ;(async () => {
      const c = (code ?? '').toLowerCase()
      if (!INVITE_CODE_RE.test(c)) { if (alive) setState({ kind: 'problem', reason: 'INVALID' }); return }
      const r = await previewInvite(c)
      if (!alive) return
      if (r.error || !r.data) { setState({ kind: 'problem', reason: r.error === 'NOT_READY' ? 'DISABLED' : 'INVALID' }); return }
      if (!r.data.valid) { setState({ kind: 'problem', reason: r.data.reason ?? 'INVALID' }); return }
      try { localStorage.setItem(BETA_CODE_KEY, c) } catch { /* sin almacenamiento: el código se puede pegar a mano al entrar */ }
      setState({ kind: 'ok', data: r.data, signedIn: await hasSession() })
    })()
    return () => { alive = false }
  }, [code])

  return (
    <main className="min-h-screen bg-gradient-to-b from-brand-50 via-white to-white">
      <header className="mx-auto flex h-16 max-w-3xl items-center px-5"><VaraLogo size={26} /></header>
      <div className="mx-auto max-w-3xl px-5 pb-16 pt-4">
        {state.kind === 'loading' && (
          <p role="status" className="flex items-center justify-center gap-2 py-24 text-sm text-slate-500">
            <Loader2 size={16} className="animate-spin" aria-hidden="true" /> Abriendo tu invitación…
          </p>
        )}

        {state.kind === 'problem' && (
          <div className="mx-auto mt-10 max-w-md rounded-3xl border border-slate-200/70 bg-white p-7 text-center shadow-card">
            <AlertTriangle size={28} className="mx-auto text-amber-500" aria-hidden="true" />
            <h1 className="mt-3 text-xl font-extrabold text-slate-900">{(PREVIEW_MESSAGES[state.reason] ?? PREVIEW_MESSAGES.INVALID).title}</h1>
            <p className="mt-2 text-sm text-slate-600">{(PREVIEW_MESSAGES[state.reason] ?? PREVIEW_MESSAGES.INVALID).body}</p>
            <Link href="/analizar" className="mt-5 inline-block text-sm font-semibold text-brand-700 hover:underline">
              Mientras tanto, analizá un aviso gratis
            </Link>
          </div>
        )}

        {state.kind === 'ok' && (
          <>
            <section className="rounded-3xl bg-brand-900 px-6 py-9 text-white shadow-elevated sm:px-10 sm:py-12">
              <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-100">
                <Sparkles size={13} aria-hidden="true" /> VARA Beta Fundadores · por invitación
              </p>
              <h1 className="mt-4 text-3xl font-black leading-tight text-balance sm:text-4xl">Te invitaron a probar VARA</h1>
              <p className="mt-3 max-w-xl text-base text-brand-100">
                Una forma más clara y acompañada de comprar o vender una propiedad.
              </p>
              {state.data.inviterName && (
                <p className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-white/10 px-4 py-2 text-sm">
                  <UserRound size={16} aria-hidden="true" /> Te invita <strong className="font-bold">{state.data.inviterName}</strong>
                </p>
              )}
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href={state.signedIn ? '/beta/canjear' : accountUrl('/beta/canjear', 'signup')}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-base font-bold text-brand-900 shadow-sm hover:bg-brand-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                  Empezar con VARA <ArrowRight size={17} aria-hidden="true" />
                </Link>
                <span className="text-sm text-brand-100">Gratis durante la beta · sin tarjeta</span>
              </div>
            </section>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <Card icon={<Sparkles size={18} aria-hidden="true" />} title="Qué es VARA">
                <p>Una plataforma que te acompaña en una compra o venta de propiedad: lee el aviso, te muestra el costo total, ordena los documentos y te prepara las preguntas para el escribano. Sin comisión inmobiliaria.</p>
              </Card>
              <Card icon={<Check size={18} aria-hidden="true" />} title="Qué incluye la beta">
                <ul className="space-y-1.5">
                  {INCLUDES.map(i => <li key={i} className="flex gap-2"><Check size={14} className="mt-1 flex-shrink-0 text-brand-600" aria-hidden="true" />{i}</li>)}
                </ul>
              </Card>
              <Card icon={<Database size={18} aria-hidden="true" />} title="Qué datos te pedimos">
                <p>Para crear tu cuenta: tu email y una contraseña. Después, solo lo que vos quieras cargar: tu nombre, provincia, avisos, operaciones y documentos. Nada es obligatorio más allá de la cuenta.</p>
              </Card>
              <Card icon={<ShieldCheck size={18} aria-hidden="true" />} title="Vos controlás tus datos">
                <p><strong>Vos decidís qué compartís.</strong> Podés revocar el acceso y pedir que eliminemos tus datos cuando quieras: <Link href="/?tema=datos#contacto" className="font-semibold text-brand-700 underline">escribinos desde acá</Link>.</p>
              </Card>
            </div>

            <Card icon={<CalendarClock size={18} aria-hidden="true" />} title="Qué pasa cuando termine la beta" className="mt-4">
              <p>{betaEndText(state.data.betaEndsAt)} La beta es una etapa de prueba: puede haber cambios mientras mejoramos VARA con lo que nos cuenten.</p>
              <p className="mt-2 text-xs text-slate-500">Esta invitación sirve para una sola persona y vence a los pocos días.</p>
            </Card>
          </>
        )}
      </div>
    </main>
  )
}

function Card({ icon, title, children, className = '' }: { icon: React.ReactNode; title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-slate-200/70 bg-white p-5 text-sm text-slate-600 shadow-card ${className}`}>
      <h2 className="mb-2 flex items-center gap-2 text-sm font-extrabold text-slate-900"><span className="text-brand-600">{icon}</span>{title}</h2>
      {children}
    </section>
  )
}
