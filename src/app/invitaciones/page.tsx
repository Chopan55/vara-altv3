'use client'
import { useCallback, useState } from 'react'
import Link from 'next/link'
import { Check, Copy, Loader2, Lock, MessageCircle, Plus, Sparkles, X } from 'lucide-react'
import { useLoad } from '@/hooks/useLoad'
import { cancelInvite, createMyInvite, getMyStatus, listMyInvites, markInviteShared, type BetaError } from '@/lib/supabase/beta'
import {
  CREATE_MESSAGES, STATUS_LABEL, betaEndText, daysLeft, formatDate, inviteLink, lockedInvites, remainingInvites,
  summarizeInvites, whatsappUrl, type BetaStatus, type InviteStatus, type MyInvite,
} from '@/lib/beta/rules'
import { cn } from '@/lib/utils'

/** «Mis invitaciones»: cupos, estado de cada una, compartir por WhatsApp o copiar. Nada se manda solo. */

const BADGE: Record<InviteStatus, string> = {
  available: 'bg-brand-50 text-brand-800',
  sent: 'bg-sky-50 text-sky-800',
  accepted: 'bg-emerald-50 text-emerald-800',
  expired: 'bg-slate-100 text-slate-600',
  cancelled: 'bg-slate-100 text-slate-500',
  suspended: 'bg-red-50 text-red-700',
}

export default function InvitationsPage() {
  const [status, setStatus] = useState<BetaStatus | null>(null)
  const [invites, setInvites] = useState<MyInvite[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<BetaError | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)

  const load = useCallback(async () => {
    const [s, l] = await Promise.all([getMyStatus(), listMyInvites()])
    setStatus(s.data ?? null)
    setInvites(l.data ?? [])
    setLoadError(s.error ?? l.error ?? null)
    setLoading(false)
  }, [])
  useLoad(load)

  async function generate() {
    setBusy(true); setNotice(null)
    const r = await createMyInvite()
    setBusy(false)
    if (r.error || !r.data?.ok) { setNotice(CREATE_MESSAGES[r.error === 'NOT_READY' ? 'NOT_READY' : (r.data?.reason ?? 'FAILED')] ?? CREATE_MESSAGES.FAILED); return }
    await load()
  }

  async function copy(i: MyInvite) {
    try {
      await navigator.clipboard.writeText(inviteLink(i.code, window.location.origin))
      setCopied(i.id); setTimeout(() => setCopied(null), 2500)
      if (i.status === 'available') { await markInviteShared(i.id); await load() }
    } catch { setNotice('No pudimos copiar. Probá compartir por WhatsApp o seleccioná el enlace.') }
  }

  async function shareWhatsApp(i: MyInvite) {
    window.open(whatsappUrl(inviteLink(i.code, window.location.origin)), '_blank', 'noopener,noreferrer')
    if (i.status === 'available') { await markInviteShared(i.id); await load() }
  }

  async function cancel(i: MyInvite) {
    await cancelInvite(i.id)
    await load()
  }

  if (loading) {
    return <div role="status" className="flex min-h-[60vh] items-center justify-center"><Loader2 size={22} className="animate-spin text-slate-300" aria-label="Cargando" /></div>
  }

  const blocked = loadError === 'NOT_READY' || loadError === 'NO_SESSION' || !status?.enabled || !status.member
  if (blocked) {
    const text = loadError === 'NO_SESSION' ? 'Entrá a tu cuenta para ver tus invitaciones.'
      : loadError === 'NOT_READY' || !status?.enabled ? 'La beta privada todavía no está abierta. Cuando se abra, acá vas a ver tus invitaciones.'
      : 'Todavía no sos parte de la beta privada. Si alguien te invita, vas a ver acá tus propias invitaciones.'
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-center">
        <Lock size={26} className="mx-auto text-slate-300" aria-hidden="true" />
        <p className="mt-3 text-sm text-slate-600">{text}</p>
        <Link href="/dashboard" className="mt-4 inline-block text-sm font-semibold text-brand-700 hover:underline">Volver al inicio</Link>
      </main>
    )
  }

  const counts = summarizeInvites(invites)
  const remaining = remainingInvites(status)
  const locked = lockedInvites(status)
  const paused = status.status === 'SUSPENDED'

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 pb-14">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-800">
        <Sparkles size={13} aria-hidden="true" /> VARA Beta Fundadores
      </p>
      <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900">Mis invitaciones</h1>
      <p className="mt-1 text-sm text-slate-600">Tenés {status.maxQuota ?? 10} invitaciones para compartir VARA con personas de confianza.</p>

      <section aria-label="Resumen" className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Disponibles" value={remaining + counts.available} tone="brand" />
        <Stat label="Enviadas" value={counts.sent} />
        <Stat label="Aceptadas" value={counts.accepted} tone="ok" />
        <Stat label="Vencidas" value={counts.expired} />
      </section>

      {locked > 0 && (
        <p className="mt-4 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
          Podés compartir {status.quota} ahora. Las otras {locked} se habilitan cuando uses VARA: analizá una propiedad, creá tu operación o completá tu perfil.
        </p>
      )}
      {status.inReview && (
        <p role="status" className="mt-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Estamos revisando tu cuenta antes de habilitar más invitaciones. No tenés que hacer nada.
        </p>
      )}
      {paused && <p role="alert" className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{CREATE_MESSAGES.SUSPENDED}</p>}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button onClick={generate} disabled={busy || paused || remaining === 0}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-50">
          {busy ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <Plus size={15} aria-hidden="true" />} Generar nueva invitación
        </button>
        {remaining === 0 && !paused && <span className="text-sm text-slate-500">{CREATE_MESSAGES.NO_QUOTA}</span>}
      </div>
      {notice && <p role="alert" className="mt-3 text-sm text-amber-700">{notice}</p>}

      {invites.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm font-semibold text-slate-800">Todavía no generaste ninguna invitación</p>
          <p className="mt-1 text-sm text-slate-500">Tocá «Generar nueva invitación», elegí a quién mandársela y compartila por WhatsApp.</p>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {invites.map(i => {
            const live = i.status === 'available' || i.status === 'sent'
            return (
              <li key={i.id} className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-card">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-bold', BADGE[i.status])}>{STATUS_LABEL[i.status]}</span>
                  <span className="text-xs text-slate-500">Creada el {formatDate(i.createdAt)}</span>
                  {live && <span className="text-xs text-slate-500">· vence el {formatDate(i.expiresAt)} ({daysLeft(i.expiresAt)} días)</span>}
                  {i.status === 'accepted' && i.acceptedAt && <span className="text-xs text-slate-500">· aceptada el {formatDate(i.acceptedAt)}</span>}
                  {i.status === 'expired' && <span className="text-xs text-slate-500">· venció el {formatDate(i.expiresAt)}</span>}
                </div>
                {live && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button onClick={() => shareWhatsApp(i)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
                      <MessageCircle size={15} aria-hidden="true" /> Compartir por WhatsApp
                    </button>
                    <button onClick={() => copy(i)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                      {copied === i.id ? <Check size={15} className="text-emerald-600" aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                      {copied === i.id ? 'Copiada' : 'Copiar invitación'}
                    </button>
                    <button onClick={() => cancel(i)} aria-label="Cancelar esta invitación"
                      className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-sm font-semibold text-slate-500 hover:bg-slate-50 hover:text-red-600">
                      <X size={14} aria-hidden="true" /> Cancelar
                    </button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <p className="mt-8 text-xs leading-relaxed text-slate-500">
        Cada invitación sirve para una sola persona. VARA no manda mensajes por vos: vos elegís a quién compartirla.
        {' '}{betaEndText(status.betaEndsAt)}
      </p>
    </main>
  )
}

function Stat({ label, value, tone }: { label: string; value: number; tone?: 'brand' | 'ok' }) {
  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white p-3.5 shadow-card">
      <p className={cn('text-2xl font-black', tone === 'brand' ? 'text-brand-700' : tone === 'ok' ? 'text-emerald-600' : 'text-slate-900')}>{value}</p>
      <p className="text-xs text-slate-500">{label}</p>
    </div>
  )
}
