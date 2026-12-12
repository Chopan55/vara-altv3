'use client'

import { useRef } from 'react'
import { usePortadaLoop, type Step } from './motion'

const URL_TXT = 'zonaprop.com.ar/propiedades/depto-2-amb-palermo'
const ALL = ['s1', 's2', 's3', 's4', 's5', 's6', 's7'] as const
const LISTO = '<b>Listo.</b> 6 comparables en la zona'
/** Puntos de la escala: posición (%) y retardo de caída (ms). Valores de ejemplo. */
const DOTS: [number, number][] = [[8.57, 0], [34.29, 80], [41.43, 160], [60, 240], [68.57, 320], [90, 400]]

/**
 * Protagonista del hero: una medición de ejemplo que se dibuja sola.
 * Imagen del producto (no es un botón real): por eso su «Medir aviso» no es naranja.
 * Solo transform y opacity; corre únicamente en pantalla y queda quieta al final.
 */
export function MedicionEnVivo() {
  const ref = useRef<HTMLElement>(null)

  usePortadaLoop(ref, () => {
    const live = ref.current!
    const url = live.querySelector<HTMLElement>('[data-url]')!
    const st = live.querySelector<HTMLElement>('[data-st]')!
    const gotxt = live.querySelector<HTMLElement>('[data-gotxt]')!
    const caret = () => { const c = document.createElement('i'); c.className = 'caret'; return c }
    const add = (cls: string, html?: string, go?: string) => () => {
      live.classList.add(cls)
      if (html != null) st.innerHTML = html
      if (go) gotxt.textContent = go
    }
    const seq = (): Step[] => {
      const a: Step[] = [
        [0, () => { live.classList.remove(...ALL); url.replaceChildren(caret()); st.textContent = ''; gotxt.textContent = 'Medir aviso' }],
        [300, () => live.classList.remove('out')],
      ]
      for (let i = 1; i <= URL_TXT.length; i++) a.push([400 + i * 35, () => url.replaceChildren(URL_TXT.slice(0, i), caret())])
      a.push(
        [2300, add('s1', '<b>Midiendo 1 de 4:</b> leyendo el aviso', 'Midiendo')],
        [3000, add('s2', '<b>Midiendo 2 de 4:</b> armando la escala')],
        [3400, add('s3')],
        [4100, add('s4', '<b>Midiendo 3 de 4:</b> buscando parecidos en Palermo')],
        [4900, add('s5', '<b>Midiendo 4 de 4:</b> calculando la mediana')],
        [5400, add('s6', LISTO)],
        [5800, add('s7', undefined, 'Medir aviso')],
        [10600, () => live.classList.add('out')],
      )
      return a
    }
    const final = () => {
      live.classList.remove('out'); live.classList.add(...ALL)
      url.textContent = URL_TXT; st.innerHTML = LISTO; gotxt.textContent = 'Medir aviso'
    }
    return { seq, len: 11100, final }
  })

  return (
    <section ref={ref} className={`live anim ${ALL.join(' ')}`} id="live" aria-label="Ejemplo de una medición">
      <div className="lhead"><span className="lt">Así mide Vara</span><span className="tag">Ejemplo</span></div>
      <div className="mini" aria-hidden="true">
        <span className="url" data-url>{URL_TXT}</span>
        <span className="go"><i className="tick" /><span data-gotxt>Medir aviso</span></span>
      </div>
      <div className="status" data-st aria-live="off" dangerouslySetInnerHTML={{ __html: LISTO }} />
      <div className="body">
        <div className="ad"><span>2 amb · 45 m² · Palermo</span><span>USD 128.500</span></div>
        <div className="ruler" aria-hidden="true">
          <span className="lab min">2.300</span><span className="lab max">3.000</span>
          <div className="ticks" />
          {DOTS.map(([left, delay]) => <i key={left} className="dot" style={{ left: `${left}%`, transitionDelay: `${delay}ms` }} />)}
          <i className="med" style={{ left: '50.71%' }} /><span className="lab lmed" style={{ left: '50.71%' }}>2.655</span>
          <i className="me" style={{ left: '79.43%' }} /><span className="lab lme" style={{ left: '79.43%' }}>2.856 · +8 %</span>
        </div>
        <p className="vhead disp"><span>8 % arriba</span> de la zona</p>
        <dl className="figs">
          <dt>Publicado</dt><dd>USD 128.500</dd>
          <dt>Valor de la zona (45 m² × 2.655)</dt><dd>USD 119.500</dd>
          <dt>Diferencia</dt><dd className="k">+USD 9.000</dd>
        </dl>
      </div>
      <p className="lnote">Números inventados para mostrar cómo se ve. Cada punto es un aviso parecido; la línea blanca es la mediana, en USD/m².</p>
    </section>
  )
}
