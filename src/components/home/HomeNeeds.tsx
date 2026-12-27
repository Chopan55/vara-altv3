import { ClipboardCheck, FileText, Milestone, Wallet } from 'lucide-react'
import { NightGlow } from '@/components/ui/NightGlow'

/**
 * Lo que la persona necesita y qué aporta VARA en cada caso.
 * Regla editorial (Pancho, 26/12/2026): se habla de quien compra o vende, sin comparar ni desacreditar a terceros.
 */
const NEEDS = [
  { icon: Wallet, title: 'Tener los costos claros', body: 'Estimas el costo total antes de avanzar. VARA no cobra comisión inmobiliaria; si contratas un intermediario, sus honorarios pueden corresponder.' },
  { icon: FileText, title: 'Entender los documentos', body: 'Cada documento explicado con claridad, con preguntas para tu escribano o notario.' },
  { icon: ClipboardCheck, title: 'Saber qué mirar en la visita', body: 'Llevas una lista de lo que conviene revisar. Si lo deseas, VARA Visit te acompaña (servicio pago, según la zona).' },
  { icon: Milestone, title: 'Avanzar a tu ritmo', body: 'Ves qué falta y qué sigue. Tú decides cuándo dar el próximo paso.' },
]

/** Una sola pieza: titular sobre noche y, al lado (o debajo en celular), las cuatro necesidades. */
export function HomeNeeds() {
  return (
    <section aria-labelledby="necesidades" className="mx-auto grid max-w-6xl overflow-hidden rounded-[2rem] bg-white shadow-[var(--shadow-elevated)] lg:grid-cols-[0.8fr_1.2fr]">
      <div className="on-night relative isolate flex flex-col justify-between gap-6 overflow-hidden bg-brand-950 p-7 text-white sm:p-10 lg:gap-16">
        <NightGlow soft />
        <h2 id="necesidades" className="font-display text-3xl font-black leading-[1.08] tracking-tight text-balance sm:text-4xl">
          Lo que necesitas para comprar o vender <span className="text-highlight">con tranquilidad</span>.
        </h2>
        <p className="max-w-sm text-sm leading-relaxed text-slate-300">
          VARA te da información y te acompaña. La revisión legal corresponde a tu escribano o notario.
        </p>
      </div>
      <ul className="divide-y divide-line px-7 py-2 sm:px-10 sm:py-4">
        {NEEDS.map(({ icon: Icon, title, body }) => (
          <li key={title} className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 py-6 md:grid-cols-[auto_11rem_1fr] md:gap-x-5 lg:py-7">
            <Icon size={22} className="mt-0.5 text-teal-700" aria-hidden="true" />
            <h3 className="text-lg font-bold leading-snug text-brand-900 text-balance">{title}</h3>
            <p className="col-start-2 leading-relaxed text-ink-soft md:col-start-3">{body}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
