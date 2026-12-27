#!/usr/bin/env node
/**
 * Control editorial previo a publicar en redes.
 * Reglas: docs/VARA_INSTAGRAM_LINEAMIENTOS.md. No publica nada ni usa la red.
 * Uso: node agent/control-instagram.cjs <piezas.json>   (sale con 1 si algo no cumple)
 */
const fs = require('fs')

const PROHIBIDO = [
  // El adjetivo («operación inmobiliaria», «compra y venta inmobiliaria») está permitido; el sustantivo no.
  [/(?<!\b(?:operaci[oó]n|operaciones|compra|venta|compraventa|decisi[oó]n|decisiones|b[uú]squeda|informaci[oó]n|orientaci[oó]n)\s)\binmobiliarias?\b/iu, 'nombra a las inmobiliarias'],
  [/\b(?:corredor(?:es|a|as)?|martiller[oa]s?|brokers?|intermediari[oa]s?|intermediaci[oó]n|intermediar)\b/iu, 'nombra a intermediarios'],
  [/\bcomisi[oó]n(?:es)?\b/iu, 'habla de comisiones'],
  [/\ba diferencia de\b|\ben (?:vez|lugar) de (?:un|una|los|las|pagar)\b|\bmejor(?:es)? que (?:un|una|los|las|otr[oa]s?)\b|\bversus\b|\bvs\b/iu, 'compara con terceros'],
  [/\b(?:no te (?:cuentan|dicen|explican)|te (?:enga[nñ]an|mienten|ocultan|cobran de m[aá]s)|estaf\w*|chant\w*)/iu, 'desacredita a terceros'],
  [/\bsin (?:terceros|vueltas de otros)\b|\bno necesit[aá]s? (?:a |de )?(?:nadie|un |una |ning[uú]n )?\s*(?:profesional|escribano|notario|asesor)/iu, 'reemplaza a terceros o profesionales'],
  [/garantiz\w*|sin riesgos?\b|precio real|valor justo|inversi[oó]n perfecta|ganale al mercado|compr[aá] ya|[uú]ltima oportunidad/iu, 'promesa no permitida'],
]
const CIFRA = /\d+(?:[.,]\d+)?\s*%|(?:USD|U\$S|US\$|\$)\s*\d|\+\s*\d{2,}|\b\d[\d.]*\s*(?:mil|millones|usuarios|clientes|personas|familias|operaciones)\b/iu
const CAMPOS = ['necesidad', 'valor_vara', 'evidencia', 'documento_maestro', 'manual_de_marca']
const VISIBLES = ['titulo', 'title', 'tema', 'tag', 'slides', 'focus', 'question', 'detail', 'next', 'caption', 'cta', 'hashtags', 'alt']

const textos = v => typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(textos) : v && typeof v === 'object' ? Object.values(v).flatMap(textos) : []

function revisarPieza(p) {
  const errores = []
  if (!p || typeof p !== 'object') return ['la pieza no es un objeto']
  const control = p.control && typeof p.control === 'object' ? p.control : {}
  for (const campo of VISIBLES) for (const t of textos(p[campo])) {
    for (const [re, motivo] of PROHIBIDO) if (re.test(t)) errores.push(`${campo}: ${motivo} → «${t}»`)
    if (CIFRA.test(t) && !String(control.fuente_cifras || '').trim()) errores.push(`${campo}: cifra sin control.fuente_cifras → «${t}»`)
  }
  if (!String(p.caption || '').trim()) errores.push('falta caption')
  if (!textos(p.slides || p.title || p.titulo).length) errores.push('faltan los textos de las placas')
  for (const c of CAMPOS) if (!String(control[c] || '').trim()) errores.push(`falta control.${c}`)
  for (const c of ['documento_maestro', 'manual_de_marca']) if (control[c] && !/^\d{4}-\d{2}-\d{2}$/.test(control[c])) errores.push(`control.${c} debe ser la fecha de lectura (AAAA-MM-DD)`)
  return errores
}

function revisar(piezas) {
  if (!Array.isArray(piezas) || !piezas.length) return [{ id: '-', errores: ['no hay piezas para revisar'] }]
  return piezas.map((p, i) => ({ id: (p && (p.id || p.numero)) || i + 1, errores: revisarPieza(p) }))
}

/** Para usar al principio de cada generar.cjs: corta antes de crear imágenes. */
function exigir(piezas) {
  const malas = revisar(piezas).filter(r => r.errores.length)
  if (malas.length) throw new Error('Control editorial: NO PUBLICAR\n' + malas.map(r => `  Pieza ${r.id}\n` + r.errores.map(e => `    - ${e}`).join('\n')).join('\n'))
}

module.exports = { revisar, revisarPieza, exigir }

if (require.main === module) {
  try {
    if (!process.argv[2]) throw new Error('Uso: node agent/control-instagram.cjs <piezas.json>')
    exigir(JSON.parse(fs.readFileSync(process.argv[2], 'utf8')))
    console.log('Control editorial OK. Falta mirar cada placa y el OK de Pancho.')
  } catch (e) { console.error(e.message); process.exit(1) }
}
