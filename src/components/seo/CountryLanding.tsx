import Link from 'next/link'
import { Check } from 'lucide-react'
import { VaraLogo } from '@/components/ui/VaraLogo'
import { ButtonLink } from '@/components/ui/Button'
import { Glyph } from '@/components/ui/Glyph'
import { JsonLd } from '@/components/seo/JsonLd'
import { countryCosts, countryGuides, type CountryLandingData } from '@/data/countries'
import { guidePath } from '@/data/guides'
import { caseById, casePath, caseSummary } from '@/lib/cases'
import { breadcrumbJsonLd, serviceJsonLd } from '@/lib/seo'

/**
 * Portada por país (/ar, /mx). Texto en el servidor, para buscadores e IA: respuesta directa,
 * costos con su guía y fuentes, casos reales del país, venta de dueño directo y guías.
 */
export function CountryLanding({ c }: { c: CountryLandingData }) {
  const { items: costs, guide: costsGuide } = countryCosts(c)
  const guides = countryGuides(c)
  const cases = c.cases.map(id => caseById(id)).filter(e => e !== null)
  const mx = c.code === 'MX'
  return (
    <main id="main-content" tabIndex={-1} lang={mx ? 'es-MX' : 'es-AR'} className="home-warm min-h-screen bg-surface text-ink">
      <JsonLd data={breadcrumbJsonLd([{ name: `VARA ${c.name}`, path: c.path }])} />
      <JsonLd data={serviceJsonLd({ name: `VARA ${c.name}`, description: c.answer, path: c.path, serviceType: 'Acompañamiento para comprar o vender una propiedad sin inmobiliaria', areaServed: c.name })} />
      <header className="sticky top-0 z-50 border-b border-line/70 bg-surface/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <VaraLogo size={26} />
          <ButtonLink href="/login" variant="secondary">Entrar</ButtonLink>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-5 py-12">
        <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">VARA {c.name}</p>
        <h1 className="font-display mt-2 text-3xl font-extrabold text-brand-900 text-balance md:text-4xl">{c.h1}</h1>
        <p className="mt-3 text-lg text-ink-soft">{c.lead}</p>
        <p className="mt-6 rounded-2xl border border-line bg-white p-5 text-ink">{c.answer}</p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <ButtonLink href="/analizar">{c.cta}</ButtonLink>
          <span className="text-sm text-ink-soft">{c.analyzeHint}</span>
        </div>

        <section className="mt-12">
          <h2 className="font-display text-2xl font-bold text-brand-900">{c.costsTitle}</h2>
          <ul className="mt-4 space-y-2">
            {costs.map(t => (
              <li key={t} className="flex items-start gap-2 text-ink-soft"><Glyph icon={Check} tone="brand" size={16} className="mt-1" /><span>{t}</span></li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-ink-soft">
            El detalle, con fuentes oficiales: <Link href={guidePath(costsGuide.slug)} className="font-semibold text-brand-700 hover:underline">{costsGuide.h1}</Link>.
          </p>
        </section>

        {cases.length > 0 && (
          <section className="mt-12">
            <h2 className="font-display text-2xl font-bold text-brand-900">{mx ? 'Un caso real en México' : 'Casos reales en Argentina'}</h2>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2">
              {cases.map(e => {
                const s = caseSummary(e)
                return (
                  <li key={e.id}>
                    <Link href={casePath(e.id)} className="block h-full rounded-2xl border border-line bg-white p-5 transition hover:border-brand-300">
                      <p className="font-display text-lg font-bold text-brand-900">{e.label}</p>
                      <p className="mt-1 text-sm text-ink-soft">
                        Aviso real de {e.portal}{s.price ? ` a ${s.price}` : ''}, comparado con {e.comparables.length} avisos parecidos. Copiado el {s.copied}.
                      </p>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        )}

        <section className="mt-12">
          <h2 className="font-display text-2xl font-bold text-brand-900">{c.sellTitle}</h2>
          <ul className="mt-4 space-y-2">
            {c.sell.map(t => (
              <li key={t} className="flex items-start gap-2 text-ink-soft"><Glyph icon={Check} tone="brand" size={16} className="mt-1" /><span>{t}</span></li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-ink-soft">{c.professional}</p>
        </section>

        <section className="mt-12">
          <h2 className="font-display text-2xl font-bold text-brand-900">Guías para {c.name}</h2>
          <ul className="mt-4 grid gap-3">
            {guides.map(g => (
              <li key={g.slug}>
                <Link href={guidePath(g.slug)} className="block rounded-xl border border-line bg-white p-4 transition hover:border-brand-300">
                  <p className="font-semibold text-brand-900">{g.h1}</p>
                  <p className="mt-1 text-sm text-ink-soft">{g.description}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <nav aria-label="Más" className="mt-12 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-6 text-sm">
          <Link href="/planes" className="font-semibold text-brand-700 hover:underline">Planes</Link>
          <Link href="/preguntas-frecuentes" className="font-semibold text-brand-700 hover:underline">Preguntas frecuentes</Link>
          <Link href="/vara-visit" className="font-semibold text-brand-700 hover:underline">VARA Visit</Link>
          <Link href={c.otherCountry.path} className="font-semibold text-brand-700 hover:underline">{c.otherCountry.label}</Link>
        </nav>
      </div>
    </main>
  )
}
