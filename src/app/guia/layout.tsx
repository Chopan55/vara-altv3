import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Guía paso a paso', alternates: { canonical: '/guia' } }

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
