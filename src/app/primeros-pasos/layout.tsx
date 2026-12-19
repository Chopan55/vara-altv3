import type { Metadata } from 'next'

// Es tu recorrido personal: no se indexa.
export const metadata: Metadata = { title: 'Tus primeros pasos', robots: { index: false, follow: false } }

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
