import type { Metadata } from 'next'
import { AdminLogin } from '@/components/admin/AdminLogin'

/** Ingreso propio del panel de administración (separado del login de clientes y del de partners). */
export const metadata: Metadata = { title: 'Entrar · VARA Admin' }

export default function AdminEntryPage() {
  return <AdminLogin />
}
