import Link from 'next/link'
import { Search, LayoutDashboard, CalendarCheck } from 'lucide-react'
import { EmptyState } from '@/components/ui/EmptyState'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-cream flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <EmptyState
          as="h1"
          icon={Search}
          title="Esta página no está disponible"
          description="Puede que la dirección esté mal escrita o que la página se haya movido. Mientras tanto, podés seguir por acá."
          primary={{ label: 'Analizar un aviso', href: '/' }}
        />
        <ul className="mt-4 grid gap-2 text-sm">
          <li>
            <Link href="/dashboard" className="flex min-h-11 items-center gap-3 rounded-2xl border border-cream-line bg-white px-4 text-slate-700 hover:border-brand-300 hover:bg-brand-50">
              <LayoutDashboard size={18} strokeWidth={1.75} className="text-brand-600" aria-hidden="true" /> Mi compra o venta
            </Link>
          </li>
          <li>
            <Link href="/vara-visit" className="flex min-h-11 items-center gap-3 rounded-2xl border border-cream-line bg-white px-4 text-slate-700 hover:border-brand-300 hover:bg-brand-50">
              <CalendarCheck size={18} strokeWidth={1.75} className="text-brand-600" aria-hidden="true" /> VARA Visit
            </Link>
          </li>
        </ul>
      </div>
    </div>
  )
}
