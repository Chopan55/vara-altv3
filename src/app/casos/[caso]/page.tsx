import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { JsonLd } from '@/components/seo/JsonLd'
import { AnalizarScreen } from '@/components/buy-v3/AnalizarScreen'
import { CASE_IDS, caseById, casePath, caseSummary } from '@/lib/cases'
import { breadcrumbJsonLd, pageMetadata } from '@/lib/seo'

/**
 * Caso real fijo: el análisis de VARA sobre un aviso real y público, con su fuente y la fecha
 * en que se copió. Reemplaza a /analizar?ejemplo=… (el proxy redirige con 301 a esta dirección).
 * Arriba va el resumen en texto (lo que leen buscadores e IA); abajo, el análisis completo.
 */
export const dynamicParams = false

export function generateStaticParams() {
  return CASE_IDS.map(caso => ({ caso }))
}

type Props = { params: Promise<{ caso: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { caso } = await params
  const e = caseById(caso)
  if (!e) return {}
  const s = caseSummary(e)
  return pageMetadata({
    path: casePath(e.id),
    title: `Análisis real: ${e.label}`,
    description: `Análisis de VARA de un aviso real de ${e.portal}${s.price ? ` publicado a ${s.price}` : ''}, copiado el ${s.copied}: costo total, precio frente a ${e.comparables.length} avisos parecidos y qué preguntar.`,
  })
}

export default async function CasoPage({ params }: Props) {
  const { caso } = await params
  const e = caseById(caso)
  if (!e) notFound()
  const s = caseSummary(e)
  const mx = s.country === 'México'
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: `Caso real: ${e.label}`, path: casePath(e.id) }])} />
      <section className="mx-auto w-full max-w-2xl px-4 pt-6 sm:px-6 sm:pt-10">
        <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">Caso real · {s.country}</p>
        <h1 className="font-display mt-2 text-2xl font-extrabold text-brand-900 text-balance sm:text-3xl">Análisis real: {e.label}</h1>
        <p className="mt-3 text-ink-soft">
          Aviso real publicado en {e.portal}{s.price ? ` a ${s.price}` : ''}, comparado con {e.comparables.length} avisos parecidos de la zona.
          Datos copiados el {s.copied}: puede que ya no esté publicado. No es una opinión: es el análisis de VARA tal cual.
        </p>
        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl border border-line bg-white p-4 text-sm sm:grid-cols-3">
          {s.address && <div className="col-span-2 sm:col-span-3"><dt className="text-ink-soft">Ubicación</dt><dd className="font-semibold text-ink">{s.address}</dd></div>}
          {s.price && <div><dt className="text-ink-soft">Precio publicado</dt><dd className="font-semibold text-ink">{s.price}</dd></div>}
          {s.size && <div><dt className="text-ink-soft">Superficie</dt><dd className="font-semibold text-ink">{s.size}</dd></div>}
          {s.rooms && <div><dt className="text-ink-soft">{mx ? 'Recámaras' : 'Ambientes'}</dt><dd className="font-semibold text-ink">{s.rooms}</dd></div>}
          {s.fee && <div><dt className="text-ink-soft">{mx ? 'Mantenimiento' : 'Expensas'}</dt><dd className="font-semibold text-ink">{s.fee.replace(/^(Expensas|Mantenimiento) /, '')}</dd></div>}
          <div><dt className="text-ink-soft">Fuente</dt><dd><a href={e.url} target="_blank" rel="nofollow noopener noreferrer" className="font-semibold text-brand-700 hover:underline">Aviso en {e.portal}</a></dd></div>
          <div><dt className="text-ink-soft">Copiado el</dt><dd className="font-semibold text-ink"><time dateTime={e.copiedAt}>{s.copied}</time></dd></div>
        </dl>
        <details className="mt-3 rounded-xl border border-line bg-white px-4 py-3 text-sm">
          <summary className="cursor-pointer font-semibold text-ink">Los {e.comparables.length} avisos parecidos con los que se compara</summary>
          <ul className="mt-2 divide-y divide-line">
            {s.comparables.map(c => (
              <li key={c.url} className="py-2">
                <a href={c.url} target="_blank" rel="nofollow noopener noreferrer" className="text-brand-700 hover:underline">{c.address || `Aviso en ${e.portal}`}</a>
                <span className="text-ink-soft"> · {[c.price, c.size, c.rooms].filter(Boolean).join(' · ')}</span>
              </li>
            ))}
          </ul>
        </details>
      </section>
      <AnalizarScreen exampleId={e.id} />
    </>
  )
}
