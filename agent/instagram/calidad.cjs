/**
 * Control de calidad de las placas. Reglas: docs/VARA_INSTAGRAM_LINEAMIENTOS.md, sección 6.
 * Se suma al control editorial (agent/control-instagram.cjs); no lo reemplaza.
 */
const palabras = t => String(t || '').replace(/[{}]/g, '').split(/\s+/).filter(Boolean).length

function revisarCalidad(p) {
  const e = []
  const s = Array.isArray(p.slides) ? p.slides : []
  if (s.length < 4 || s.length > 5) e.push(`tiene ${s.length} placas: van 4 o 5`)
  if (s[0]?.tipo !== 'portada') e.push('la primera placa tiene que ser la portada')
  if (s.at(-1)?.tipo !== 'cierre') e.push('la última placa tiene que ser el cierre')
  if (!s.some(x => x.captura)) e.push('ninguna placa muestra el producto real')
  s.forEach((x, i) => {
    const n = `placa ${i + 1}`
    if (!palabras(x.titulo)) e.push(`${n}: falta titulo`)
    if (palabras(x.titulo) > 9) e.push(`${n}: título de ${palabras(x.titulo)} palabras, máximo 9`)
    if (palabras(x.texto) > 14) e.push(`${n}: texto de ${palabras(x.texto)} palabras, máximo 14`)
    if ((String(x.titulo).match(/{/g) || []).length > 1) e.push(`${n}: un solo destacado por placa`)
    if (x.tipo === 'producto' && !x.captura) e.push(`${n}: falta la captura`)
    if (['producto', 'rango', 'lista'].includes(x.tipo) && !x.leyenda) e.push(`${n}: falta la leyenda que dice de qué caso es`)
    if (x.tipo === 'lista' && !(x.filas?.length >= 2 && x.filas.length <= 4)) e.push(`${n}: la lista lleva de 2 a 4 filas`)
  })
  if (!s.at(-1)?.boton) e.push('el cierre necesita un botón con verbo y objeto')
  const c = String(p.caption || '')
  if (c.split('\n')[0].length > 90) e.push('la primera línea de la descripción pasa los 90 caracteres')
  if (c.split(/\n\s*\n/).length < 3) e.push('la descripción va en párrafos cortos, no en un bloque')
  if (c.length > 900) e.push('la descripción pasa los 900 caracteres')
  if (!c.includes('?')) e.push('la descripción no hace ninguna pregunta')
  if (!c.includes('itsvara.com')) e.push('la descripción no dice adónde ir')
  if ((c.match(/#/g) || []).length > 5) e.push('más de 5 etiquetas')
  if (!String(p.alt || '').trim()) e.push('falta el texto alternativo')
  return e
}

/** Mira la semana completa: que las portadas no se repitan entre sí. */
function revisarSemana(piezas) {
  const e = piezas.flatMap(p => revisarCalidad(p).map(m => `Pieza ${p.id}: ${m}`))
  const artes = piezas.map(p => p.slides?.[0]?.arte).filter(Boolean)
  if (new Set(artes).size < artes.length) e.push('Semana: dos portadas usan la misma ilustración')
  if (piezas.length > 2 && new Set(piezas.map(p => p.slides?.[0]?.fondo)).size < 2) e.push('Semana: todas las portadas tienen el mismo fondo')
  return e
}

module.exports = { revisarCalidad, revisarSemana }
