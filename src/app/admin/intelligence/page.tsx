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

type Report = { id: string; agent: 'chief_of_staff' | 'visit_partners'; report_date: string; title: string; body: string; created_at: string }

async function readReports(): Promise<{ rows: Report[]; unavailable: boolean }> {
  try {
    const db = await createClient()
    const query = db as unknown as { from: (table: string) => { select: (columns: string) => { order: (column: string, options: { ascending: boolean }) => { order: (column: string, options: { ascending: boolean }) => { limit: (n: number) => Promise<{ data: Report[] | null; error: unknown }> } } } } }
    const { data, error } = await query.from('executive_reports').select('id,agent,report_date,title,body,created_at').order('report_date', { ascending: false }).order('created_at', { ascending: false }).limit(50)
    return error ? { rows: [], unavailable: true } : { rows: data ?? [], unavailable: false }
  } catch {
    return { rows: [], unavailable: true }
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

  const { rows, unavailable } = await readReports()

  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-8 text-slate-900">
      <div className="mx-auto max-w-5xl space-y-6">
        <header>
          <Link href="/admin/visitas" className="text-sm underline">Administración de visitas</Link>
          <h1 className="mt-4 text-3xl font-bold">VARA Intelligence</h1>
          <p className="mt-2 text-slate-600">Centro de gestión ejecutiva</p>
        </header>
        <section aria-labelledby="reports-heading" className="space-y-3">
          <h2 id="reports-heading" className="text-xl font-bold">Informes ejecutivos recientes</h2>
          {unavailable ? <p role="status">No se pudo consultar el histórico. Revisar la conexión y permisos.</p> : rows.length === 0 ? <p role="status">Todavía no hay informes registrados.</p> : rows.map(report => (
            <details key={report.id} className="rounded-xl border border-slate-200 bg-white p-4">
              <summary className="cursor-pointer font-semibold break-words">{report.title} <span className="block text-xs font-normal text-slate-500">{report.report_date} · {report.agent === 'chief_of_staff' ? 'Dirección general' : 'Visit Partners'}</span></summary>
              <div className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed">{report.body}</div>
            </details>
          ))}
          <p className="text-xs text-slate-500">Hasta 50 informes recientes. Contenido presentado como texto, sin ejecutar HTML.</p>
        </section>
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
