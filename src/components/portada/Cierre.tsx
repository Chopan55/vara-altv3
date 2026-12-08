import Link from 'next/link'

/** Cierre carbón con un solo botón y el aviso legal corto. */
export function Cierre({ links }: { links: [text: string, href: string][] }) {
  return (
    <>
      <section className="end" aria-labelledby="cierre-t">
        <div className="wrap">
          <h2 className="disp" id="cierre-t">Medí tu próxima casa.</h2>
          <p className="sub">Sin comisión. Sin vueltas. Con números.</p>
          <Link className="btn" href="/analizar" style={{ display: 'inline-flex', borderRadius: 4 }}>Medir un aviso</Link>
        </div>
      </section>
      <footer className="foot" id="contacto">
        <div className="wrap">
          <p>Vara da una referencia para negociar. No reemplaza una tasación ni a tu escribano.</p>
          <p style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: '4px 20px' }}>
            {links.map(([text, href]) => <Link key={href} href={href} style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>{text}</Link>)}
          </p>
        </div>
      </footer>
    </>
  )
}
