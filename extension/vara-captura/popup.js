/* global chrome, prepararAviso, moverA */
const VARA = 'https://itsvara.com'
const estado = document.getElementById('estado')
const botones = Array.from(document.querySelectorAll('button[data-destino]'))
const esperar = ms => new Promise(listo => setTimeout(listo, ms))

async function enPagina(tabId, func, args = []) {
  const [respuesta] = await chrome.scripting.executeScript({ target: { tabId }, func, args })
  return respuesta?.result
}

async function mismaPestana(tab) {
  const [actual] = await chrome.tabs.query({ active: true, currentWindow: true })
  if (!actual || actual.id !== tab.id || actual.url !== tab.url) {
    throw new Error('Cambiaste de pestaña o de aviso: cancelé la captura.')
  }
}

async function capturar(destino) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  if (!tab?.url || !/^https?:/.test(tab.url)) throw new Error('Abrí primero la página del aviso.')
  await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['pagina.js'] })
  const plan = await enPagina(tab.id, () => prepararAviso())
  if (!plan || plan.bloqueado) throw new Error('El portal pide una verificación. Resolvela vos y volvé a intentar.')
  const imagenes = []
  try {
    for (const y of plan.posiciones) {
      estado.textContent = `Capturando ${imagenes.length + 1} de ${plan.posiciones.length}…`
      await enPagina(tab.id, posicion => moverA(posicion), [y])
      await esperar(700) // Chrome permite como máximo 2 capturas por segundo.
      await mismaPestana(tab)
      imagenes.push(await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'jpeg', quality: 80 }))
      await mismaPestana(tab)
    }
  } finally {
    await enPagina(tab.id, posicion => moverA(posicion), [plan.inicial]).catch(() => {})
  }
  // Cada captura queda atada a la pestaña que se abre: otra pestaña de VARA no puede llevársela.
  const id = crypto.randomUUID()
  await chrome.storage.local.clear()
  await chrome.storage.local.set({ [`captura:${id}`]: { imagenes, url: tab.url, destino, creada: Date.now() } })
  const ruta = destino === 'propiedades' ? `/propiedades?captura=${id}` : `/analizar?captura=${id}`
  await chrome.tabs.create({ url: VARA + ruta })
}

for (const boton of botones) {
  boton.addEventListener('click', async () => {
    for (const b of botones) b.disabled = true
    try {
      await capturar(boton.dataset.destino)
      window.close()
    } catch (error) {
      estado.textContent = error instanceof Error ? error.message : 'No pude capturar esta página.'
      for (const b of botones) b.disabled = false
    }
  })
}
