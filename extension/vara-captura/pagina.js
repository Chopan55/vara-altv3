// Funciones que se ejecutan DENTRO de la página del aviso. Cada una debe ser autocontenida:
// chrome.scripting copia solo el cuerpo de la función, sin nada de afuera.

/** Mira la página, expande la descripción si hay un único control claro y devuelve dónde sacar cada captura. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function prepararAviso() {
  const texto = el => (el.innerText || el.textContent || '').trim().replace(/\s+/g, ' ')
  const cuerpo = texto(document.body)
  if (cuerpo.length < 1500 && /captcha|no soy un robot|no sos un robot|verify you are human|verifica que eres/i.test(cuerpo)) {
    return { bloqueado: true }
  }
  const alto = window.innerHeight
  const arriba = el => el.getBoundingClientRect().top + window.scrollY
  const titulos = Array.from(document.querySelectorAll('h1,h2,h3,h4'))
  const descripcion = titulos.find(h => /^descripci[oó]n/i.test(texto(h)))

  // Solo un control inequívoco, pegado a la descripción y que no lleve a otra página.
  if (descripcion) {
    const candidatos = Array.from(document.querySelectorAll('button,[role="button"],a')).filter(el => {
      if (!/^(ver (descripci[oó]n completa|m[aá]s)|leer (descripci[oó]n completa|m[aá]s)|mostrar m[aá]s)$/i.test(texto(el))) return false
      const href = el.getAttribute('href')
      if (href && !href.startsWith('#')) return false
      if (el.closest('form')) return false
      const distancia = arriba(el) - arriba(descripcion)
      return distancia >= 0 && distancia < alto * 2
    })
    if (candidatos.length === 1) candidatos[0].click()
  }

  // Nunca bajar hasta los avisos parecidos: mezclarían precios y superficies de otras propiedades.
  const otros = titulos.find(h => /similares|recomendad|tambi[eé]n te puede|otras propiedades|publicaciones del vendedor/i.test(texto(h)))
  const fin = otros ? arriba(otros) : document.documentElement.scrollHeight
  const tope = Math.max(0, Math.min(fin, document.documentElement.scrollHeight) - alto)
  const paso = Math.round(alto * 0.85)
  const segunda = descripcion ? arriba(descripcion) - 80 : paso
  const posiciones = [0, segunda, segunda + paso]
    .map(y => Math.round(Math.max(0, Math.min(y, tope))))
    .filter((y, i, todas) => todas.findIndex(otra => Math.abs(otra - y) < 100) === i)
  return { bloqueado: false, inicial: window.scrollY, posiciones }
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function moverA(y) {
  window.scrollTo({ top: y, behavior: 'instant' })
}
