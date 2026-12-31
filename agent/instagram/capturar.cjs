#!/usr/bin/env node
/**
 * Saca recortes del producto real para las placas de Instagram.
 * Uso: node agent/instagram/capturar.cjs <piezas.json>
 * Cada captura es { archivo, url, desde, hasta }: recorta el bloque más chico que contiene los dos textos.
 * Con `corte: true` recorta justo de `desde` a `hasta`.
 * Solo páginas públicas de itsvara.com, sin sesión: así nunca aparecen datos de una persona.
 */
const fs = require('fs')
const path = require('path')
const { chromium } = require('playwright')

const BASE = 'https://itsvara.com'

async function capturar(page, { url, desde, hasta, corte }, destino) {
  if (!url.startsWith('/')) throw new Error(`La captura tiene que ser una ruta de ${BASE}: ${url}`)
  if (page.url() !== BASE + url) {
    await page.goto(BASE + url, { waitUntil: 'load', timeout: 45000 })
    await page.waitForFunction(t => document.body.innerText.replace(/\s+/g, ' ').includes(t), hasta, { timeout: 30000 })
    await page.waitForTimeout(2500)
  }
  if (new URL(page.url()).pathname !== new URL(BASE + url).pathname) throw new Error(`${url} redirige a ${page.url()}: no es pública`)
  const bloque = await page.evaluateHandle(([a, b]) => {
    // Lo que flota (menú, Faro, avisos de cookies) no forma parte del bloque.
    for (const e of document.querySelectorAll('body *')) if (['fixed', 'sticky'].includes(getComputedStyle(e).position)) e.style.setProperty('visibility', 'hidden', 'important')
    const limpio = e => (e.innerText || '').replace(/\s+/g, ' ')
    const candidatos = [...document.querySelectorAll('main *, body *')].filter(e => { const t = limpio(e); return t.includes(a) && t.includes(b) && e.getBoundingClientRect().height > 0 })
    return candidatos.sort((x, y) => limpio(x).length - limpio(y).length || y.getBoundingClientRect().height - x.getBoundingClientRect().height)[0] || null
  }, [desde, hasta])
  const el = bloque.asElement()
  if (!el) throw new Error(`No encontré «${desde}» … «${hasta}» en ${url}`)
  if (!corte) return el.screenshot({ path: destino, animations: 'disabled' })
  // `corte: true` saca solo de `desde` a `hasta`, cuando el bloque trae más cosas que la idea de la placa.
  const clip = await el.evaluate((raiz, [a, b]) => {
    const limpio = e => (e.innerText || '').replace(/\s+/g, ' ')
    const chico = t => [...raiz.querySelectorAll('*')].filter(e => limpio(e).includes(t) && e.getBoundingClientRect().height > 0).sort((x, y) => limpio(x).length - limpio(y).length)[0]
    const A = chico(a).getBoundingClientRect(), B = chico(b).getBoundingClientRect(), R = raiz.getBoundingClientRect()
    return { x: R.left + scrollX, y: A.top + scrollY, width: R.width, height: B.bottom - A.top }
  }, [desde, hasta])
  await page.screenshot({ path: destino, clip, fullPage: true, animations: 'disabled' })
}

async function main(archivo) {
  const piezas = JSON.parse(fs.readFileSync(archivo, 'utf8'))
  const dir = path.join(path.dirname(path.resolve(archivo)), 'capturas')
  fs.mkdirSync(dir, { recursive: true })
  const b = await chromium.launch()
  const ctx = await b.newContext({ viewport: { width: 375, height: 900 }, deviceScaleFactor: 3, isMobile: true, locale: 'es-AR', timezoneId: 'America/Argentina/Buenos_Aires' })
  const page = await ctx.newPage()
  try {
    for (const p of piezas) for (const s of p.slides) if (s.captura) {
      await capturar(page, s.captura, path.join(dir, s.captura.archivo))
      console.log('captura', s.captura.archivo)
    }
  } finally { await b.close() }
}

if (!process.argv[2]) { console.error('Uso: node agent/instagram/capturar.cjs <piezas.json>'); process.exit(1) }
main(process.argv[2]).catch(e => { console.error(e.message); process.exit(1) })
