import type { Metadata } from 'next'

/** El código de invitación va en el link: no se indexa ni se manda como referrer a otros sitios. */
export const metadata: Metadata = {
  title: 'Te invitaron a probar VARA',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
