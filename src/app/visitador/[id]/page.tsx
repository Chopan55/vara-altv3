'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ArrowRight, Clock, Link2, MapPin, ShieldCheck, Star, Check } from 'lucide-react'
import { getPartnerById } from '@/lib/supabase/visits'
import { PartnerAvatar, TierBadge, VerificationList } from '@/components/visit/PartnerCard'
import { SERVICE_LABELS, type PartnerPublicProfile } from '@/types/varaVisit'
import { formatVisitPrice } from '@/lib/varaVisit/pricing'

/**
 * Perfil público de un Visit Partner: su marca personal, compartible por enlace.
 * Solo muestra el plano público (sin teléfono, mail ni domicilio). El contacto se coordina dentro de VARA.
 * Un partner sin habilitar solo se ve a sí mismo (lo decide la base), con un aviso.
 */
export default function VisitadorPage() {
  const { id } = useParams<{ id: string }>()
  const [partner, setPartner] = useState<PartnerPublicProfile | null | undefined>(undefined)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let alive = true
    void getPartnerById(id).then(p => { if (alive) setPartner(p) })
    return () => { alive = false }
  }, [id])

  async function share() {
    const url = typeof window !== 'undefined' ? window.location.href : ''
    try {
      if (navigator.share) { await navigator.share({ title: partner?.displayName ?? 'Visit Partner VARA', url }); return }
      await navigator.clipboard.writeText(url)
      setCopied(true); setTimeout(() => setCopied(false), 2500)
    } catch { /* el enlace igual se puede copiar a mano */ }
  }

  if (partner === undefined) {
    return <main className="min-h-screen bg-[#fbf7ee] px-4 py-16 text-center text-sm text-slate-500">Cargando perfil…</main>
  }
  if (!partner) {
    return (
      <main className="min-h-screen bg-[#fbf7ee] px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-black text-slate-900">Este perfil no está disponible</h1>
        <p className="mt-2 text-sm text-slate-600">Puede que todavía no esté publicado o que el enlace sea incorrecto.</p>
        <Link href="/vara-visit" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-brand-600 px-5 text-sm font-bold text-white">Conocer VARA Visit</Link>
      </main>
    )
  }

  const about: [string, string | null][] = [
    ['Por qué hago esto', partner.aboutWhy],
    ['Qué miro primero', partner.aboutFirst],
    ['Qué te digo si me contratás', partner.aboutPromise],
  ]
  const hasAbout = about.some(([, v]) => v?.trim())
  const m = partner.metrics

  return (
    <main className="min-h-screen bg-[#fbf7ee] pb-16">
      {partner.status !== 'ACTIVE' && (
        <p role="status" className="bg-amber-100 px-4 py-2 text-center text-xs font-semibold text-amber-900">
          Así te ven los clientes. Tu perfil se publica cuando VARA te habilite.
        </p>
      )}
      <div className="mx-auto max-w-2xl px-4 pt-8">
        <div className="flex items-start gap-4">
          <PartnerAvatar partner={partner} size={88} />
          <div className="min-w-0">
            <h1 className="font-display text-3xl font-black leading-tight text-slate-900">{partner.displayName}</h1>
            {partner.headline && <p className="mt-1 text-base leading-snug text-slate-700">{partner.headline}</p>}
            <div className="mt-2 flex flex-wrap items-center gap-2"><TierBadge tier={partner.tier} /></div>
          </div>
        </div>

        <p className="mt-4 text-sm text-slate-600">
          {[partner.profession, partner.experienceYears != null ? `${partner.experienceYears} años de experiencia` : null, partner.languages.join(' · ') || null].filter(Boolean).join('  ·  ')}
        </p>
        {partner.bio && <p className="mt-3 text-sm leading-relaxed text-slate-700">{partner.bio}</p>}

        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/vara-visit/solicitar?servicio=SHOW_PROPERTY" className="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-brand-600 px-5 text-sm font-bold text-white shadow-sm hover:bg-brand-700">
            Pedir una visita <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <button type="button" onClick={share} className="inline-flex min-h-12 items-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            {copied ? <><Check size={15} aria-hidden="true" /> Enlace copiado</> : <><Link2 size={15} aria-hidden="true" /> Compartir mi perfil</>}
          </button>
        </div>

        {hasAbout && (
          <section aria-labelledby="sobre" className="mt-8 space-y-3">
            <h2 id="sobre" className="font-display text-xl font-black text-slate-900">Sobre mí</h2>
            {about.filter(([, v]) => v?.trim()).map(([t, v]) => (
              <div key={t} className="rounded-2xl border border-[#eadfc8] bg-white p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{t}</p>
                <p className="mt-1 text-sm leading-relaxed text-slate-800">{v}</p>
              </div>
            ))}
          </section>
        )}

        {partner.specialties.length > 0 && (
          <section aria-labelledby="esp" className="mt-8">
            <h2 id="esp" className="font-display text-xl font-black text-slate-900">Especialidades</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {partner.specialties.map(s => <li key={s} className="rounded-full bg-white px-3 py-1.5 text-sm font-medium text-slate-800 ring-1 ring-[#eadfc8]">{s}</li>)}
            </ul>
          </section>
        )}

        <section aria-labelledby="como" className="mt-8">
          <h2 id="como" className="font-display text-xl font-black text-slate-900">Cómo trabajo</h2>
          <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-2xl border border-[#eadfc8] bg-white p-4"><dt className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500"><MapPin size={12} aria-hidden="true" />Zonas</dt><dd className="mt-1 text-slate-800">{[partner.homeZoneLabel, ...partner.coverageZones].filter(Boolean).join(', ') || 'A confirmar'}</dd></div>
            <div className="rounded-2xl border border-[#eadfc8] bg-white p-4"><dt className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500"><Clock size={12} aria-hidden="true" />Servicios</dt><dd className="mt-1 text-slate-800">{partner.serviceTypes.map(s => SERVICE_LABELS[s]).join(' · ') || 'A confirmar'}</dd></div>
            <div className="rounded-2xl border border-[#eadfc8] bg-white p-4"><dt className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500"><Star size={12} aria-hidden="true" />Trayectoria</dt><dd className="mt-1 text-slate-800">{m.completedVisits > 0 ? `${m.completedVisits} visitas${m.averageRating != null ? ` · ${m.averageRating.toFixed(1)} de promedio (${m.reviewCount} ${m.reviewCount === 1 ? 'reseña' : 'reseñas'})` : ''}` : 'Recién empieza en VARA'}</dd></div>
            <div className="rounded-2xl border border-[#eadfc8] bg-white p-4"><dt className="text-xs font-bold uppercase tracking-wide text-slate-500">Tarifa de la visita</dt><dd className="mt-1 text-slate-800">{partner.ratePerVisit > 0 ? `Desde ${formatVisitPrice(partner.ratePerVisit, partner.currency)}` : 'La ves antes de confirmar'}<span className="block text-[11px] text-slate-500">El precio final lo ves completo antes de confirmar.</span></dd></div>
          </dl>
        </section>

        <section aria-labelledby="conf" className="mt-8 rounded-2xl border border-[#eadfc8] bg-white p-4">
          <h2 id="conf" className="flex items-center gap-2 font-display text-lg font-black text-slate-900"><ShieldCheck size={18} className="text-emerald-600" aria-hidden="true" />Por qué podés confiar</h2>
          <div className="mt-2"><VerificationList partner={partner} /></div>
          <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
            El contacto se coordina siempre dentro de VARA. No le entregues llaves, señas ni dinero. Un Visit Partner muestra y acompaña: no es corredor, no negocia ni representa a ninguna de las partes, y su reporte describe lo que observó (no garantiza el estado, el valor ni la documentación). VARA Visit es un servicio pago e independiente.
          </p>
        </section>
      </div>
    </main>
  )
}
