/**
 * Preferencias de cookies y almacenamiento del navegador.
 *
 * VARA no usa publicidad ni mide con herramientas de terceros. Lo único opcional es la
 * medición propia de uso (una visita por día y los pasos del embudo, con un identificador al azar).
 * Lo necesario (sesión, operación activa, preferencias de pantalla) no se puede apagar.
 */

export const COOKIE_PREFS_KEY = 'vara_cookie_prefs'
export const COOKIE_PREFS_EVENT = 'vara-cookie-prefs-changed'
/** Lo que guarda la medición propia: se borra al apagarla. */
const MEASURE_KEYS = ['vara_anon_id', 'vara_last_visit_day']

export interface CookiePrefs {
  /** Medición propia de uso, sin datos personales. */
  measure: boolean
  /** Si la persona ya eligió (aunque sea dejar lo que había). */
  decided: boolean
}

export const DEFAULT_COOKIE_PREFS: CookiePrefs = { measure: true, decided: false }

export function parseCookiePrefs(raw: string | null): CookiePrefs {
  if (!raw) return { ...DEFAULT_COOKIE_PREFS }
  try {
    const v = JSON.parse(raw) as { measure?: unknown }
    return { measure: v.measure !== false, decided: true }
  } catch {
    return { ...DEFAULT_COOKIE_PREFS }
  }
}

export function readCookiePrefs(): CookiePrefs {
  try {
    return parseCookiePrefs(localStorage.getItem(COOKIE_PREFS_KEY))
  } catch {
    return { ...DEFAULT_COOKIE_PREFS }
  }
}

/** Guarda la elección. Si apaga la medición, borra el identificador y la marca de visita. */
/** Devuelve false si el navegador no dejó guardar (así el panel no avisa «listo» de más). */
export function saveCookiePrefs(measure: boolean): boolean {
  try {
    localStorage.setItem(COOKIE_PREFS_KEY, JSON.stringify({ measure, v: 1 }))
    if (!measure) for (const k of MEASURE_KEYS) localStorage.removeItem(k)
    window.dispatchEvent(new Event(COOKIE_PREFS_EVENT))
    return true
  } catch {
    return false
  }
}

/** La medición propia solo corre si la persona no la apagó. */
export function measurementAllowed(): boolean {
  return readCookiePrefs().measure
}
