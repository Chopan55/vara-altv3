import Link from 'next/link'
import { PortadaLogo } from './PortadaLogo'
import { PausarMovimiento } from './motion'
import { HeroForm } from './HeroForm'
import { MedicionEnVivo } from './MedicionEnVivo'

/** Hero carbón: titular, selector + campo de link, y la medición en vivo (2 columnas desde 900 px). */
export function PortadaHero() {
  return (
    <header className="hero">
      <div className="wrap">
        <div className="top">
          <PortadaLogo />
          <nav className="nav" aria-label="Principal">
            <a href="#comprar">Comprar</a><a href="#vender">Vender</a><a href="#como">Cómo mide</a><a href="#preguntas">Preguntas</a>
          </nav>
          <Link className="in" href="/login">Entrar</Link>
          <PausarMovimiento />
        </div>
        <div className="hgrid">
          <div id="medir">
            <span id="comprar" /><span id="vender" />
            <h1 className="disp">Cada precio tiene su <span>medida.</span></h1>
            <HeroForm />
          </div>
          <MedicionEnVivo />
        </div>
      </div>
    </header>
  )
}
