/**
 * Video con fachada: imagen carbón + play. Todavía no hay video grabado, así que el play no hace nada.
 * Cuando exista, se carga recién al tocar play (la portada no baja video de entrada).
 */
export function VideoFachada() {
  return (
    <section className="band" aria-labelledby="video-t">
      <div className="wrap video">
        <button className="facade" type="button" aria-disabled="true" aria-label="Video de Vara en 45 segundos (todavía no está grabado)">
          <span className="ft disp">Vara<br />en 45 s</span><span className="pl" /><span className="fr" />
        </button>
        <div>
          <span className="soon">Se graba cuando un aviso real tenga veredicto</span>
          <h2 className="disp" id="video-t">Una persona. Una pantalla.</h2>
          <p className="lead">Alguien real a cámara, con Vara midiendo un aviso de verdad. Carga recién cuando tocás play, así la portada sigue rápida.</p>
        </div>
      </div>
    </section>
  )
}
