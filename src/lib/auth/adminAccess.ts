/** Entrada propia del panel de administración: no comparte pantalla con el login de quien compra o vende. */
export const ADMIN_LOGIN_PATH = '/admin/entrar'
export const ADMIN_HOME = '/admin'

/**
 * Destino seguro después de entrar al panel: solo una ruta interna de /admin (nunca la propia pantalla de entrada,
 * un dominio ajeno ni una ruta con `//` o barra invertida). Cualquier otra cosa vuelve al resumen.
 */
export function adminNext(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\')) return ADMIN_HOME
  const path = raw.split(/[?#]/)[0].replace(/\/+$/, '')
  if (path === ADMIN_LOGIN_PATH) return ADMIN_HOME
  if (path !== ADMIN_HOME && !path.startsWith(`${ADMIN_HOME}/`)) return ADMIN_HOME
  return raw
}
