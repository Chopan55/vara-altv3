#!/usr/bin/env node
/**
 * Arma las placas de la semana (1080 × 1350) con el diseño Noche. No publica nada.
 * Uso: node agent/instagram/generar.cjs <piezas.json> [--borrador]
 * Antes: node agent/instagram/capturar.cjs <piezas.json>
 * --borrador deja generar muestras aunque falte leer el Documento Maestro; el resto de los controles no se saltea.
 */
const fs = require('fs')
const path = require('path')
const { chromium } = require('playwright')
const { revisar } = require('../control-instagram.cjs')
const { revisarSemana } = require('./calidad.cjs')

const esc = t => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
// Los importes no se parten en dos renglones.
const texto = t => esc(t).replace(/(USD|ARS|MXN) (?=\d)/g, '$1&nbsp;').replace(/ – (?=\d)/g, '&nbsp;–&nbsp;')
const titulo = t => texto(t).replace(/{(.+?)}/g, '<em>$1</em>')
const imagen = ruta => {
  if (!fs.existsSync(ruta)) throw new Error(`Falta la imagen ${ruta}. ¿Corriste capturar.cjs?`)
  return `data:image/${path.extname(ruta).slice(1)};base64,${fs.readFileSync(ruta).toString('base64')}`
}
const MARCA = `<svg viewBox="0 0 52 48" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><g stroke-width="5.5"><path d="M5 22 C3 14 7 7 13 5 C17 3 20 6 19 12 L25 40"/><path d="M25 40 L40 5"/></g><g stroke-width="4.5"><path d="M40 5 L47 17"/><path d="M40 5 L30 7"/></g></svg>`

// La tipografía viaja con el generador: si dependiera de la compu, saldría otra letra sin avisar.
const FUENTE = fs.readFileSync(path.join(__dirname, 'fuentes', 'inter.woff2')).toString('base64')
const CSS = `
@font-face{font-family:'Inter VARA';font-weight:100 900;src:url(data:font/woff2;base64,${FUENTE})}
*{box-sizing:border-box;margin:0}
body{width:1080px;height:1350px;overflow:hidden;font-family:'Inter VARA',serif;-webkit-font-smoothing:antialiased}
.p{position:relative;width:1080px;height:1350px;overflow:hidden;padding:72px;display:flex;flex-direction:column;isolation:isolate}
.logo{display:flex;align-items:center;gap:14px;font-weight:800;font-size:36px;letter-spacing:-.01em;flex:none}.logo svg{height:42px}
h1{font-weight:900;letter-spacing:-.045em;line-height:1.02;text-wrap:balance}
h1 em{font-style:normal;display:inline-block}
.noche{background:#070e33;color:#fff}
.noche::before,.noche::after{content:'';position:absolute;z-index:-2;border-radius:50%;filter:blur(110px)}
.noche::before{width:760px;height:760px;left:-300px;top:-260px;background:#2c4bff66}
.noche::after{width:640px;height:640px;right:-260px;bottom:-160px;background:#2dd4bf3d}
.noche em{background:linear-gradient(to right,#6ee7b7,#99f6e4,#fde68a);-webkit-background-clip:text;background-clip:text;color:transparent;padding-bottom:.08em}
.claro{background:#eaf0ff}.menta{background:#6ee7b7}.verde{background:#c9f7e2}.ambar{background:#fdeab0}.rosa{background:#ffdbe1}
.claro,.menta,.verde,.ambar,.rosa{color:#070e33}
.portada h1{font-size:128px;margin-top:56px}
.portada.corta h1{font-size:144px}
.arte{position:absolute;z-index:-1;left:0;bottom:0;width:100%;-webkit-mask:linear-gradient(transparent 0,#000 22%);mask:linear-gradient(transparent 0,#000 22%)}
.portada .cifra{font-weight:900;font-size:820px;line-height:.74;letter-spacing:-.06em;margin:70px 0 0 -24px}
.portada.num h1{font-size:112px;margin-top:auto}
.bajada{font-size:42px;font-weight:600;margin-top:28px}
.producto h1{font-size:96px;margin-top:56px}
.marco{flex:none;margin:auto 0;border-radius:44px;overflow:hidden;box-shadow:0 40px 90px -30px #070e3366,0 0 0 1px #070e3312;background:#fff}
.marco img{display:block;width:100%}.marco.aire{padding:48px 44px}
.marco.sigue{flex:0 1 auto;min-height:0;margin:44px 0 36px;box-shadow:none;background:none;-webkit-mask:linear-gradient(#000 72%,transparent);mask:linear-gradient(#000 72%,transparent)}
.leyenda{font-size:30px;line-height:1.35;font-weight:500;opacity:.78;flex:none;text-wrap:pretty}
.lista h1{font-size:112px;margin-top:56px}
dl{margin:auto 0}dl div{display:flex;justify-content:space-between;align-items:baseline;padding:38px 0;border-top:2px solid #ffffff2e}
dt{font-size:50px;font-weight:600}dd{font-size:54px;font-weight:800;letter-spacing:-.03em;color:#6ee7b7}
.rango h1{font-size:96px;margin-top:56px}
.barra{position:relative;height:56px;border-radius:99px;background:#2c4bff;margin:380px 0 0}
.barra i{position:absolute;top:-34px;width:16px;height:124px;margin-left:-8px;border-radius:9px;background:#070e33;box-shadow:0 0 0 8px #eaf0ff}
.barra b{position:absolute;bottom:120px;transform:translateX(-50%);background:#070e33;color:#fff;font-size:64px;font-weight:900;letter-spacing:-.04em;padding:26px 38px;border-radius:32px;white-space:nowrap}
.puntas{display:flex;justify-content:space-between;margin:64px 0 auto;font-size:56px;font-weight:800;letter-spacing:-.03em}.puntas small{display:block;font-size:34px;font-weight:600;letter-spacing:0;opacity:.75}.puntas span:last-child{text-align:right}
.pregunta .n{font-weight:900;font-size:300px;line-height:.8;letter-spacing:-.05em;margin-top:88px}
.pregunta h1{font-size:104px;margin-top:auto}
.pregunta p{font-size:46px;line-height:1.3;font-weight:600;margin-top:36px;text-wrap:balance}
.faro{position:absolute;z-index:-1;filter:drop-shadow(0 40px 40px #070e3355)}
.portada .faro{right:84px;top:300px;height:480px}.cierre .faro{right:84px;top:120px;height:500px}
.cierre h1{font-size:128px;margin:auto 0 0}
.cierre .pie{display:flex;align-items:center;justify-content:space-between;margin-top:72px;flex:none}
.boton{background:#fcd34d;color:#070e33;font-weight:800;font-size:42px;letter-spacing:-.02em;padding:34px 48px;border-radius:99px}
.url{font-size:42px;font-weight:700}
.cierre.con{padding-top:0}.cierre.con .logo{display:none}.cierre.con h1{font-size:104px}
.cierre.con .marco{margin:0;border-radius:0 0 44px 44px;height:720px;position:relative}.cierre.con .marco img{position:absolute;bottom:0}
`

function placa(s, dir) {
  const cap = s.captura && imagen(path.join(dir, 'capturas', s.captura.archivo))
  const h = `<h1>${titulo(s.titulo)}</h1>`
  const logo = `<div class="logo">${MARCA}VARA</div>`
  const faro = `<img class="faro" src="${imagen(path.join(__dirname, 'arte', 'faro-solo.webp'))}">`
  const leyenda = s.leyenda ? `<p class="leyenda">${texto(s.leyenda)}</p>` : ''
  const clases = [s.tipo, s.fondo]
  let cuerpo
  if (s.tipo === 'portada') {
    if (s.numero) clases.push('num')
    else if (s.titulo.length < 32) clases.push('corta')
    cuerpo = logo + (s.numero ? `<div class="cifra">${esc(s.numero)}</div>` + faro : '') + h + (s.bajada ? `<p class="bajada">${texto(s.bajada)}</p>` : '') +
      (s.arte ? `<img class="arte" src="${imagen(path.join(__dirname, 'arte', s.arte))}">` : '')
  } else if (s.tipo === 'producto') cuerpo = logo + h + `<div class="marco ${s.captura.corte ? 'aire' : s.captura.sigue ? 'sigue' : ''}"><img src="${cap}"></div>` + leyenda
  else if (s.tipo === 'lista') cuerpo = logo + h + `<dl>${s.filas.map(([a, b]) => `<div><dt>${texto(a)}</dt><dd>${texto(b)}</dd></div>`).join('')}</dl>` + leyenda
  else if (s.tipo === 'rango') {
    const [min, max, precio] = [s.desde, s.hasta, s.precio]
    if (![min, max, precio].every(Number.isFinite) || max <= min || precio < min || precio > max) throw new Error('El rango necesita desde, hasta y precio en números, con el precio adentro')
    const usd = n => texto(`${s.moneda || 'USD'} ${String(n).replace(/\B(?=(\d{3})+$)/g, '.')}`)
    const x = (precio - min) / (max - min) * 100
    cuerpo = logo + h + `<div class="barra"><i style="left:${x}%"></i><b style="left:${Math.min(76, Math.max(24, x))}%">${usd(precio)}</b></div><div class="puntas"><span><small>desde</small>${usd(min)}</span><span><small>hasta</small>${usd(max)}</span></div>` + leyenda
  } else if (s.tipo === 'pregunta') cuerpo = logo + `<div class="n">${esc(s.numero)}</div>` + h + `<p>${texto(s.texto)}</p>`
  else if (s.tipo === 'cierre') {
    if (cap) clases.push('con')
    cuerpo = logo + (cap ? `<div class="marco"><img src="${cap}"></div>` : faro) + h + `<div class="pie"><span class="boton">${texto(s.boton)}</span><span class="url">itsvara.com</span></div>`
  } else throw new Error(`Tipo de placa desconocido: ${s.tipo}`)
  return `<!doctype html><meta charset="utf-8"><style>${CSS}</style><main class="p ${clases.join(' ')}">${cuerpo}</main>`
}

/** Texto cortado, encimado o fuera del margen: se frena en vez de salir mal. */
const medir = () => {
  const cajas = [...document.querySelectorAll('.logo,.cifra,.n,h1,.bajada,.marco,.leyenda,dl,.barra,.puntas,.pregunta p,.pie')].map(e => [e.className || e.tagName, e.getBoundingClientRect()]).filter(([, r]) => r.height)
  const malas = cajas.filter(([, r]) => r.bottom > 1352 - 64 || r.right > 1080 - 60 && r.width > 0 && r.left < 60).map(([n]) => `${n} se sale del margen`)
  cajas.sort((a, b) => a[1].top - b[1].top).forEach(([n, r], i, t) => { if (i && r.top < t[i - 1][1].bottom - 12) malas.push(`${n} pisa a ${t[i - 1][0]}`) })
  if (![...document.fonts].some(f => f.family.includes('Inter VARA') && f.status === 'loaded')) malas.push('no cargó la tipografía Inter')
  return malas
}

async function main(archivo, borrador) {
  const piezas = JSON.parse(fs.readFileSync(archivo, 'utf8'))
  let errores = revisar(piezas).flatMap(r => r.errores.map(e => `Pieza ${r.id}: ${e}`))
  if (borrador) errores = errores.filter(e => !e.endsWith('falta control.documento_maestro'))
  errores.push(...revisarSemana(piezas))
  if (errores.length) throw new Error('NO PUBLICAR\n' + errores.map(e => `  - ${e}`).join('\n'))
  const dir = path.dirname(path.resolve(archivo))
  const b = await chromium.launch()
  try {
    const page = await b.newPage({ viewport: { width: 1080, height: 1350 } })
    for (const p of piezas) {
      const salida = path.join(dir, String(p.id))
      fs.mkdirSync(salida, { recursive: true })
      for (const [i, s] of p.slides.entries()) {
        await page.setContent(placa(s, dir))
        await page.evaluate(() => document.fonts.ready)
        const malas = await page.evaluate(medir)
        if (malas.length) throw new Error(`Pieza ${p.id}, placa ${i + 1}: ${malas.join('; ')}`)
        await page.screenshot({ path: path.join(salida, `${String(i + 1).padStart(2, '0')}.jpg`), type: 'jpeg', quality: 93 })
      }
      fs.writeFileSync(path.join(salida, 'caption.txt'), p.caption + '\n')
      fs.writeFileSync(path.join(salida, 'alt.txt'), p.alt + '\n')
      console.log(`Pieza ${p.id}: ${p.slides.length} placas`)
    }
  } finally { await b.close() }
  console.log(borrador ? 'BORRADOR: falta leer el Documento Maestro y el OK de Pancho.' : 'Falta mirar cada placa y el OK de Pancho.')
}

module.exports = { placa }

if (require.main === module) {
  const [archivo, op] = process.argv.slice(2)
  if (!archivo) { console.error('Uso: node agent/instagram/generar.cjs <piezas.json> [--borrador]'); process.exit(1) }
  main(archivo, op === '--borrador').catch(e => { console.error(e.message); process.exit(1) })
}
