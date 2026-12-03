import Link from 'next/link'
import { Eye, MessageCircleQuestion, Handshake, KeyRound, ArrowRight, Camera, Users, Scale, type LucideIcon } from 'lucide-react'

/**
 * «Del primer vistazo a las llaves»: los 4 pasos que siguen a esta propiedad, cada uno con la herramienta de VARA
 * que ayuda en ese momento. Es una guía fija: no inventa progreso ni estados (eso vive en «Mi operación»).
 */
type Step = { n: number; title: string; text: string; Icon: LucideIcon; links: { label: string; href: string }[] }

const BUY_STEPS: Step[] = [
  {
    n: 1, title: 'Verla', Icon: Eye,
    text: 'Antes de ir, armá tu lista de qué mirar. Si querés, alguien con experiencia te acompaña (VARA Visit es un servicio pago).',
    links: [{ label: 'Checklist de visita', href: '/visitas' }, { label: 'VARA Visit', href: '/vara-visit' }],
  },
  {
    n: 2, title: 'Preguntar', Icon: MessageCircleQuestion,
    text: 'Consultá tus dudas con VARA AI y llevá preguntas claras al escribano o a quien publica el aviso.',
    links: [{ label: 'Preguntarle a VARA AI', href: '/asistente' }],
  },
  {
    n: 3, title: 'Ofertar', Icon: Handshake,
    text: 'Preparate para negociar: qué ofrecer, hasta dónde llegar y cómo cuidar tu posición.',
    links: [{ label: 'Preparar la negociación', href: '/negociacion' }],
  },
  {
    n: 4, title: 'Llegar a la escritura', Icon: KeyRound,
    text: 'Seguí cada paso hasta la escritura. Tu escribano revisa los papeles y tiene la última palabra.',
    links: [{ label: 'Ver la escritura', href: '/escritura' }],
  },
]

/** Versión para quien vende: mostrarla, atender interesados, comparar ofertas y cerrar con el escribano. */
const SELL_STEPS: Step[] = [
  {
    n: 1, title: 'Mostrarla', Icon: Camera,
    text: 'Preparala para que se vea bien: fotos, precio de salida y papeles al día.',
    links: [{ label: 'Preparar la venta', href: '/preparar-venta' }, { label: 'Mejorar las fotos', href: '/fotos-venta' }, { label: 'Definir el precio', href: '/precio-venta' }],
  },
  {
    n: 2, title: 'Atender interesados', Icon: Users,
    text: 'Seguí quién consultó y quién visitó. Si querés, alguien con experiencia atiende la visita (VARA Visit es un servicio pago).',
    links: [{ label: 'Ver interesados', href: '/interesados' }, { label: 'VARA Visit', href: '/vara-visit' }],
  },
  {
    n: 3, title: 'Comparar ofertas', Icon: Scale,
    text: 'Mirá todas las ofertas lado a lado, con lo que realmente te queda, sin conflicto de interés.',
    links: [{ label: 'Comparar ofertas', href: '/ofertas' }, { label: 'Preparar la negociación', href: '/negociacion' }],
  },
  {
    n: 4, title: 'Cerrar con confianza', Icon: KeyRound,
    text: 'Seguí cada paso hasta la escritura. Tu escribano revisa los papeles y tiene la última palabra.',
    links: [{ label: 'Ver la escritura', href: '/escritura' }],
  },
]

export function PropertyJourney({ mode = 'buy' }: { mode?: 'buy' | 'sell' }) {
  const STEPS = mode === 'sell' ? SELL_STEPS : BUY_STEPS
  return (
    <section aria-labelledby="camino-llaves" className="rounded-2xl border border-[#eadfc8] bg-white p-4">
      <h2 id="camino-llaves" className="text-xl font-bold text-slate-900 [font-family:var(--font-family-serif)]">{mode === 'sell' ? 'De publicar a entregar las llaves' : 'Del primer vistazo a las llaves'}</h2>
      <p className="mt-1 text-xs text-slate-600">{mode === 'sell' ? 'Los 4 pasos para vender, y qué te ofrece VARA en cada uno.' : 'Los 4 pasos que siguen, y qué te ofrece VARA en cada uno.'}</p>
      <ol className="mt-4 space-y-4">
        {STEPS.map(({ n, title, text, Icon, links }) => (
          <li key={n} className="flex gap-3">
            <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-brand-50" aria-hidden="true">
              <Icon size={18} strokeWidth={1.75} className="text-brand-600" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900"><span className="text-slate-500">{n}.</span> {title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{text}</p>
              <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
                {links.map(l => (
                  <Link key={l.href} href={l.href} className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
                    {l.label} <ArrowRight size={12} aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
