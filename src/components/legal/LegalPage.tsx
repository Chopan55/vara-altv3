import Link from 'next/link'
import { VaraLogo } from '@/components/ui/VaraLogo'
import { JsonLd } from '@/components/seo/JsonLd'
import { breadcrumbJsonLd } from '@/lib/seo'

export interface LegalSection { title: string; body: string[]; list?: string[] }

/** Versión del texto: se cambia a mano cada vez que se edita una política. */
export const LEGAL_UPDATED = '6 de diciembre de 2026'

/** Página de política: mismo formato en las cinco, texto corrido y fácil de leer. */
export function LegalPage({ title, intro, sections, path }: { title: string; intro: string; sections: LegalSection[]; /** Ruta de la página, para las migas de pan de buscadores. */ path?: string }) {
  return (
    <main className="min-h-screen bg-white text-slate-900">
      {path && <JsonLd data={breadcrumbJsonLd([{ name: title, path }])} />}
      <header className="border-b border-slate-200/80">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-5">
          <VaraLogo size={26} />
          <Link href="/" className="text-sm font-bold text-brand-600 hover:underline">Volver al inicio</Link>
        </div>
      </header>
      <article className="mx-auto max-w-3xl px-5 py-12">
        <h1 className="text-3xl font-black text-balance md:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-slate-500">Última actualización: {LEGAL_UPDATED}</p>
        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
          Versión preliminar: VARA está en beta privada y este texto todavía no pasó por una revisión legal final.
        </div>
        <p className="mt-6 text-base leading-relaxed text-slate-700">{intro}</p>
        {sections.map(s => (
          <section key={s.title} className="mt-8">
            <h2 className="text-xl font-extrabold text-slate-900">{s.title}</h2>
            {s.body.map(p => <p key={p} className="mt-2 leading-relaxed text-slate-700">{p}</p>)}
            {s.list && (
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-slate-700">
                {s.list.map(i => <li key={i} className="leading-relaxed">{i}</li>)}
              </ul>
            )}
          </section>
        ))}
        <nav aria-label="Otras políticas" className="mt-12 border-t border-slate-200 pt-6 text-sm text-slate-500">
          Ver también:{' '}
          {[['/calidad', 'Calidad'], ['/terminos', 'Términos y Condiciones'], ['/privacidad', 'Privacidad'], ['/seguridad', 'Seguridad'], ['/cookies', 'Cookies']].map(([href, label], i) => (
            <span key={href}>{i > 0 && ' · '}<Link href={href} className="font-semibold text-brand-600 hover:underline">{label}</Link></span>
          ))}
        </nav>
      </article>
    </main>
  )
}
