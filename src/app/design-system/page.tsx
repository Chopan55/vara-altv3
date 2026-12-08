import { notFound } from 'next/navigation'
import { DesignSystemDemo } from './Demo'

export const metadata = { title: 'Sistema de diseño · VARA (interno)', robots: { index: false, follow: false } }

/** Página interna del rediseño: solo existe fuera de producción. */
export default function DesignSystemPage() {
  if (process.env.NODE_ENV === 'production' && process.env.VARA_DESIGN_SYSTEM !== '1') notFound()
  return <DesignSystemDemo />
}
