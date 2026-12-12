import type { Metadata } from 'next'
import { CountryLanding } from '@/components/seo/CountryLanding'
import { COUNTRY_LANDINGS } from '@/data/countries'
import { COUNTRY_ALTERNATES, pageMetadata } from '@/lib/seo'

const c = COUNTRY_LANDINGS.MX

export const metadata: Metadata = pageMetadata({
  path: c.path,
  title: c.title,
  absoluteTitle: true,
  description: c.description,
  locale: c.locale,
  languages: { ...COUNTRY_ALTERNATES },
})

export default function Page() {
  return <CountryLanding c={c} />
}
