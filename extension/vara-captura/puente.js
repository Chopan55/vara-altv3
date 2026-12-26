/* global chrome */
// Corre solo en itsvara.com: entrega las capturas pendientes a la pantalla que las pide, una sola vez.
const VIGENCIA_MS = 5 * 60 * 1000

document.documentElement.dataset.varaCaptura = '1'

async function pendiente() {
  const { captura } = await chrome.storage.local.get('captura')
  if (!captura) return null
  if (Date.now() - captura.creada > VIGENCIA_MS) {
    await chrome.storage.local.remove('captura')
    return null
  }
  return captura
}

window.addEventListener('message', async event => {
  if (event.source !== window || event.origin !== location.origin) return
  if (event.data?.source !== 'vara-web' || event.data.type !== 'captura-lista') return
  const captura = await pendiente()
  if (!captura || !location.pathname.startsWith(`/${captura.destino}`)) return
  await chrome.storage.local.remove('captura')
  window.postMessage({ source: 'vara-extension', type: 'captura', imagenes: captura.imagenes, url: captura.url }, location.origin)
})

pendiente().then(captura => {
  if (captura) window.postMessage({ source: 'vara-extension', type: 'captura-disponible' }, location.origin)
})
