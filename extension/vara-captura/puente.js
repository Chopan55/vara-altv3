/* global chrome */
// Corre solo en itsvara.com: entrega las capturas pendientes a la pantalla que las pide, una sola vez.
const VIGENCIA_MS = 5 * 60 * 1000

document.documentElement.dataset.varaCaptura = '1'

// Se lee del enlace con el que abrió la pestaña, antes de que la app pueda cambiarlo.
const id = new URL(location.href).searchParams.get('captura')
const clave = `captura:${id}`
let entregada = false

async function pendiente() {
  if (!id) return null
  const captura = (await chrome.storage.local.get(clave))[clave]
  if (!captura) return null
  if (Date.now() - captura.creada > VIGENCIA_MS) {
    await chrome.storage.local.remove(clave)
    return null
  }
  return captura
}

window.addEventListener('message', async event => {
  if (event.source !== window || event.origin !== location.origin) return
  if (event.data?.source !== 'vara-web' || event.data.type !== 'captura-lista') return
  const captura = await pendiente()
  // La marca se pone sin esperar nada en el medio: dos pedidos seguidos no la reciben dos veces.
  if (!captura || entregada || !location.pathname.startsWith(`/${captura.destino}`)) return
  entregada = true
  await chrome.storage.local.remove(clave)
  window.postMessage({ source: 'vara-extension', type: 'captura', imagenes: captura.imagenes, url: captura.url }, location.origin)
})

pendiente().then(captura => {
  if (captura) window.postMessage({ source: 'vara-extension', type: 'captura-disponible' }, location.origin)
})
