import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Analizar un aviso', alternates: { canonical: '/analizar' } }

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
