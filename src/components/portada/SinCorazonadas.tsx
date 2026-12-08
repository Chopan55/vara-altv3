const CHIPS: [string, string, string][] = [
  ['¿Está bien el precio?', '0', '2%'],
  ['Vi uno igual más barato', '38%', '18%'],
  ['Preguntale a tu primo', '2%', '36%'],
  ['¿Y la comisión?', '50%', '47%'],
  ['¿Cuánto sale escriturar?', '6%', '64%'],
  ['Te paso por privado', '40%', '82%'],
]

/** Antes y después: preguntas sueltas unidas por líneas punteadas vs. tres pasos. Estático. */
export function SinCorazonadas() {
  return (
    <section className="band" id="como" aria-labelledby="corazonadas-t">
      <div className="wrap">
        <h2 className="disp" id="corazonadas-t">Sin corazonadas.</h2>
        <p className="lead">Hoy saber si un precio está bien es preguntar a medio mundo. Con Vara es pegar un link.</p>
        <div className="vs">
          <div className="pan">
            <h3>Sin Vara</h3><p className="ps">Pestañas, grupos y opiniones.</p>
            <div className="mess" aria-hidden="true">
              <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                <g fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="3 4">
                  <path d="M22 10 L58 26 L18 44 L66 54 L26 72 L60 86" vectorEffect="non-scaling-stroke" />
                  <path d="M22 10 L66 54" vectorEffect="non-scaling-stroke" />
                  <path d="M58 26 L26 72" vectorEffect="non-scaling-stroke" />
                </g>
              </svg>
              {CHIPS.map(([t, left, top]) => <span key={t} className="chipq" style={{ left, top }}>{t}</span>)}
            </div>
          </div>
          <div className="pan new">
            <h3>Con Vara</h3><p className="ps">Un link, una medida, qué hacer.</p>
            <div className="flow">
              <div className="fstep"><i>1</i><div><b>Pegás el link</b><span>Del portal donde lo viste, o el texto del aviso.</span></div></div>
              <div className="fstep"><i>2</i><div><b>Vara lo mide contra la zona</b><span>Avisos parecidos cerca, comparados por metro.</span></div></div>
              <div className="fstep"><i>3</i><div><b className="k">Sabés cuánto vale y cuánto ofrecer</b><span>Con los comparables a la vista. Si no hay base, te lo dice.</span></div></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
