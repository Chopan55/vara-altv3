'use client'

import { useRef, type ReactNode } from 'react'
import { usePortadaLoop, type Step } from './motion'

const OPS: [string, string][] = [
  ['Medir', 'Ya sabés si el precio está bien.'],
  ['Ofertar', 'Cuánto ofrecer, con los comparables.'],
  ['Reserva', 'Qué firmás y qué no.'],
  ['Boleto', 'Los papeles que pide el escribano.'],
  ['Escritura', 'Llegás con todo listo.'],
]

type Seq = [ms: number, cls: string][]

/** Un cuadro con loop: suma clases en el tiempo (CSS hace el resto con opacity). Quieto, muestra el estado final. */
function Stage({ id, seq, len, final, children }: { id: string; seq: Seq; len: number; final: string[]; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  usePortadaLoop(ref, () => {
    const el = ref.current!
    const all = seq.map(s => s[1])
    const op = el.querySelector<HTMLElement>('[data-op]')
    const now = el.querySelector<HTMLElement>('[data-now]')
    const setOp = (i: number) => {
      if (!op || !now) return
      op.style.setProperty('--p', `${i * 25}%`)
      const sp = document.createElement('span'); sp.textContent = OPS[i][1]
      now.replaceChildren(OPS[i][0], sp)
    }
    const steps = (): Step[] => [
      [0, () => { el.classList.remove('out', ...all.filter(c => c[0] === 's')); if (op) setOp(0) }],
      ...seq.map(([ms, c]): Step => [ms, () => {
        if (c === 'out') el.classList.add('out')
        else if (c[0] === 'p') setOp(+c.slice(1))
        else el.classList.add(c)
      }]),
      [len - 200, () => el.classList.remove('out')],
    ]
    const fin = () => { el.classList.remove('out'); final.forEach(c => el.classList.add(c)); if (op) setOp(4) }
    return { seq: steps, len, final: fin }
  })
  return <div ref={ref} id={id} className={`stage L ${final.join(' ')}`}>{children}</div>
}

export function LoQueVesAdentro() {
  return (
    <section className="band" id="adentro" aria-labelledby="adentro-t">
      <div className="wrap">
        <h2 className="disp" id="adentro-t">Lo que ves adentro.</h2>
        <p className="lead">Pantallas de Vara en movimiento, con datos de ejemplo.</p>
        <div className="cards">
          <article className="card">
            <h3>Lo que sale de verdad</h3>
            <p>El precio publicado no es lo que pagás. Vara suma los gastos.</p>
            <Stage id="c1" len={7500} final={['s1', 's2', 's3', 's4', 's5']}
              seq={[[400, 's1'], [900, 's2'], [1400, 's3'], [1900, 's4'], [2600, 's5'], [7000, 'out']]}>
              <dl className="rows">
                <dt className="r1">Precio publicado</dt><dd className="r1">USD 120.000</dd>
                <dt className="r2">Escribano</dt><dd className="r2">USD 2.400</dd>
                <dt className="r3">Impuestos de la escritura</dt><dd className="r3">USD 2.700</dd>
                <dt className="r4">Otros gastos</dt><dd className="r4">USD 900</dd>
                <dt className="r5 tot">Para escriturar</dt><dd className="r5 tot">USD 126.000</dd>
              </dl>
              <p className="small">Ejemplo con valores estimados. El cálculo real usa sellos, honorarios y registro según la provincia.</p>
            </Stage>
          </article>
          <article className="card">
            <h3>Qué preguntar antes de ir</h3>
            <p>Las preguntas que te ahorran una visita o un mal boleto.</p>
            <Stage id="c2" len={7500} final={['s1', 's2', 's3', 's4']}
              seq={[[500, 's1'], [1200, 's2'], [1900, 's3'], [2600, 's4'], [7000, 'out']]}>
              <ul className="qs">
                <li className="q1">¿Tiene deudas de expensas o ABL?</li>
                <li className="q2">¿Está a nombre de quien vende, o en sucesión?</li>
                <li className="q3">¿Acepta crédito hipotecario?</li>
                <li className="q4">¿Qué incluyen las expensas?</li>
              </ul>
              <p className="small">Ejemplo de preguntas.</p>
            </Stage>
          </article>
          <article className="card">
            <h3>Tu operación, paso a paso</h3>
            <p>Cada etapa con lo que tenés que tener listo.</p>
            <Stage id="c3" len={8700} final={[]}
              seq={[[0, 'p0'], [1400, 'p1'], [2800, 'p2'], [4200, 'p3'], [5600, 'p4'], [8200, 'out']]}>
              <div className="op" data-op style={{ ['--p' as string]: '100%' }}>
                <div className="line" /><div className="fill" />
                <i className="st" style={{ left: '0%' }} /><span className="sl first" style={{ left: '0%' }}>Medir</span>
                <i className="st" style={{ left: '25%' }} /><span className="sl alt" style={{ left: '25%' }}>Ofertar</span>
                <i className="st" style={{ left: '50%' }} /><span className="sl" style={{ left: '50%' }}>Reserva</span>
                <i className="st" style={{ left: '75%' }} /><span className="sl alt" style={{ left: '75%' }}>Boleto</span>
                <i className="st" style={{ left: '100%' }} /><span className="sl last" style={{ left: '100%' }}>Escritura</span>
                <i className="mk" />
                <p className="now" data-now>Escritura<span>Llegás con todo listo.</span></p>
              </div>
              <p className="small">Ejemplo para Argentina. Las etapas cambian según el país y la provincia.</p>
            </Stage>
          </article>
        </div>
      </div>
    </section>
  )
}
