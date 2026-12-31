/**
 * En una captura de la pantalla entera, arriba del aviso están la barra de menú, las pestañas, la dirección y los favoritos
 * del navegador. El lector los toma por texto del aviso: «Chrome Archivo Edición…» terminaba como nombre de la propiedad.
 */
const MENU = /\b(?:chrome|safari|firefox|edge|archivo|edici[oó]n|visualizaci[oó]n|visualizaci|ver|historial|favoritos|marcadores|perfiles|pesta[nñ]a|ventana|ayuda|file|edit|view|history|bookmarks|profiles|tab|window|help)\b/gi
const FRAME = [
  /https?:\/\/|\bwww\./i,
  /\b[a-z0-9-]+\.(?:com|net|org|app)(?:\.[a-z]{2})?(?:\/|\s*$)/i,
  /todos los (?:favoritos|marcadores)|otros (?:favoritos|marcadores)|all bookmarks|other bookmarks/i,
  /preg[uú]nt(?:ale|a) a gemini|ask gemini/i,
  /\b(?:lun|mar|mi[eé]|jue|vie|s[aá]b|dom)\b.{0,6}\d{0,2}\s*(?:de\s+)?(?:ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)\w*.{0,4}\d{1,2}:\d{2}/i,
]
const MONEY = /(?:USD|U\$S|US\$|MXN|ARS|\$)\s*\d/i
/** El marco ocupa las primeras líneas: más abajo, un enlace es parte del aviso. */
const TOP_LINES = 9

export function withoutBrowserFrame(page: string): string {
  const lines = page.split('\n')
  let end = -1
  let seen = 0
  for (let i = 0; i < lines.length && seen < TOP_LINES; i++) {
    if (!lines[i].trim()) continue
    seen++
    if (MONEY.test(lines[i])) break
    if ((lines[i].match(MENU)?.length ?? 0) >= 4 || FRAME.some(pattern => pattern.test(lines[i]))) end = i
  }
  return lines.slice(end + 1).join('\n')
}
