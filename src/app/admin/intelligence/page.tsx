import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'

export const metadata = { robots: { index: false, follow: false } }

export const dynamic = 'force-dynamic'

async function isAdmin(): Promise<boolean> {
  try {
    const db = await createClient()
    const { data: { user }, error } = await db.auth.getUser()
    if (error || !user) return false
    const rpc = db as unknown as { rpc: (name: string) => Promise<{ data: unknown; error: unknown }> }
    const result = await rpc.rpc('admin_is_active')
    return !result.error && result.data === true
  } catch {
    return false
  }
}

const sections = [
  { title: 'Dirección general', description: 'Informes ejecutivos, prioridades y decisiones.' },
  { title: 'Visit Partners', description: 'Indicadores operativos, oportunidades y rentabilidad.' },
  { title: 'Seguridad y riesgos', description: 'Seguimiento de hallazgos y evidencias.' },
  { title: 'Marketing y Growth', description: 'Visibilidad orgánica, adquisición y conversiones.' },
  { title: 'Costos de IA', description: 'Consumo y costos por agente.' },
]

export default async function AdminIntelligencePage() {
  if (!(await isAdmin())) return <main className="p-8"><h1>Área interna</h1><Link href="/dashboard">Volver al inicio</Link></main>

  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-8 text-slate-900">
      <div className="mx-auto max-w-5xl space-y-6">
        <header>
          <Link href="/admin/visitas" className="text-sm underline">Administración de visitas</Link>
          <h1 className="mt-4 text-3xl font-bold">VARA Intelligence</h1>
          <p className="mt-2 text-slate-600">Centro de gestión ejecutiva</p>
        </header>
        <p role="status" className="rounded-xl border border-slate-200 bg-white p-4 text-sm">Fuente de informes todavía no conectada. No hay indicadores verificados disponibles.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {sections.map(section => (
            <section key={section.title} className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="font-semibold text-lg">{section.title}</h2>
              <p className="mt-2 text-sm text-slate-600">{section.description}</p>
              <p className="mt-4 text-sm text-slate-500">Sin datos disponibles</p>
            </section>
          ))}
        </div>
      </div>
    </main>
  )
}
