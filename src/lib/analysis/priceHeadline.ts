/**
 * Titular del precio con su número: «Publicado 16 % por debajo de la mediana de 6 avisos parecidos.»
 * Va arriba del veredicto para que el resultado empiece por la cifra, no por un adjetivo.
 * Sin rango comparable o sin diferencia calculada devuelve null y se muestra solo el veredicto.
 */
export function priceHeadline(input: {
  differencePct: number | null | undefined
  sampleSize: number | null | undefined
  mx?: boolean
}): string | null {
  const { differencePct: d, sampleSize: n, mx } = input
  if (d === null || d === undefined || !Number.isFinite(d) || !n || n < 1) return null
  const avisos = mx
    ? (n === 1 ? '1 anuncio parecido' : `${n} anuncios parecidos`)
    : (n === 1 ? '1 aviso parecido' : `${n} avisos parecidos`)
  const pct = Math.round(Math.abs(d))
  if (pct === 0) return `Publicado en línea con la mediana de ${avisos}.`
  return `Publicado ${pct} % ${d < 0 ? 'por debajo' : 'por encima'} de la mediana de ${avisos}.`
}
