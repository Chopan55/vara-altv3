/** Preguntas: <details>, sin JS. Cada respuesta está contrastada con lo que hace hoy el producto. */
const FAQ: [string, string][] = [
  ['¿Es gratis?', 'Medir un aviso es gratis y no pide cuenta.'],
  ['¿Cobran comisión?', 'No. Vara no cobra comisión por la operación.'],
  ['¿Reemplaza una tasación o al escribano?', 'No. Vara te da una referencia para negociar. La última palabra es tuya y de tu escribano.'],
  ['¿Qué pasa si no hay con qué medir?', 'Te lo decimos: «Todavía no hay comparables reales». No inventamos un veredicto. Podés sumar 2 o 3 avisos parecidos y lo medimos.'],
  ['¿Qué portales lee?', 'Los portales grandes de Argentina y México. Si un link no se puede leer, pegás el texto del aviso y la medición es la misma.'],
]

export function Preguntas() {
  return (
    <section className="band" id="preguntas" aria-labelledby="preguntas-t">
      <div className="wrap">
        <h2 className="disp" id="preguntas-t">Lo que nos preguntan.</h2>
        <div className="faq">
          {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
        </div>
      </div>
    </section>
  )
}
