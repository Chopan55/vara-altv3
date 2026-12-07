/**
 * Una sola consulta de usuario por pantalla (NAVEGADOR).
 *
 * Antes cada helper de `lib/supabase/*` y cada componente llamaba a `supabase.auth.getUser()` por su
 * cuenta: cada llamada es un pedido de red a `/auth/v1/user`, y abrir el Inicio encadenaba ~16 de ellos.
 * Ahora comparten una sola promesa por cliente:
 *  - los pedidos que llegan mientras uno está en vuelo reutilizan esa misma promesa;
 *  - un resultado bueno se reutiliza `SESSION_USER_TTL_MS` (es un tope: nunca queda guardado «para siempre»);
 *  - cualquier cambio de sesión (entrar, salir, cambiar de cuenta, actualizar el usuario) lo borra al instante
 *    por `onAuthStateChange`, así que cerrar sesión o cambiar de cuenta nunca devuelve al usuario anterior;
 *  - al volver a la pestaña (visibilitychange) se renueva: cubre cambios hechos en otra pestaña o sesiones revocadas;
 *  - un error no se guarda: el próximo pedido reintenta.
 *
 * Solo guarda en el navegador: en el servidor cada llamada va directo a `getUser()`.
 *
 * Esto NO es un control de permisos. Los permisos los deciden RLS en la base y `requireAuth`/`proxy.ts` en el
 * servidor, que siguen llamando a `getUser()` en cada pedido. Nunca mandar este id al servidor como si fuera
 * una prueba de quién es la persona.
 */

/** Cliente mínimo que hace falta: acepta el de Supabase y los dobles de prueba. */
export interface SessionClient<R extends object = object> {
  auth: {
    getUser: () => Promise<R>
    onAuthStateChange?: (cb: (event: string) => void) => unknown
  }
}

export const SESSION_USER_TTL_MS = 30_000

interface Entry { promise: Promise<unknown>; at: number; epoch: number }

/** Por cliente: una copia por clave (`user`, `profile-name`…). Todas se borran juntas al cambiar la sesión. */
/**
 * Sube cada vez que la pestaña vuelve a estar visible: lo guardado antes ya no sirve. Cubre un cambio de sesión hecho en otra
 * pestaña o una sesión revocada mientras la pestaña estaba en segundo plano.
 */
let epoch = 0
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (!document.hidden) epoch++ })
}
/** Solo para pruebas. */
export function bumpSessionEpoch(): void { epoch++ }

const entries = new WeakMap<object, Map<string, Entry>>()
const subscribed = new WeakSet<object>()

function slot(client: object): Map<string, Entry> {
  let m = entries.get(client)
  if (!m) { m = new Map(); entries.set(client, m) }
  return m
}

function watch(client: SessionClient<object>): void {
  if (subscribed.has(client) || typeof client.auth.onAuthStateChange !== 'function') return
  subscribed.add(client)
  // INITIAL_SESSION se dispara al suscribirse y no cambia nada. Acá solo se borra la copia: no se llama a Supabase.
  client.auth.onAuthStateChange(event => { if (event !== 'INITIAL_SESSION') slot(client).clear() })
}

/**
 * Comparte UNA promesa por (cliente, clave) mientras la sesión no cambie. Sirve para cualquier dato que depende de
 * quién es la persona y que muchos componentes piden a la vez. En el servidor no guarda nada.
 */
export function sharedForSession<R>(
  client: SessionClient<object>, key: string, load: () => Promise<R>, now: number = Date.now(),
): Promise<R> {
  // En el servidor no se guarda nada: un cliente de servidor puede atender a varias personas y nunca debe repetir una respuesta.
  if (typeof window === 'undefined') return load()
  watch(client)
  const mine = slot(client)
  const hit = mine.get(key)
  if (hit && hit.epoch === epoch && now - hit.at < SESSION_USER_TTL_MS) return hit.promise as Promise<R>

  const promise = load()
  const entry: Entry = { promise, at: now, epoch }
  mine.set(key, entry)
  const forget = () => { if (mine.get(key) === entry) mine.delete(key) }
  promise.then(r => { if (r && typeof r === 'object' && 'error' in r && (r as { error?: unknown }).error) forget() }, forget)
  return promise
}

export function getSessionUser<R extends object>(client: SessionClient<R>, now: number = Date.now()): Promise<R> {
  return sharedForSession(client, 'user', () => client.auth.getUser(), now)
}

/** Olvida todo lo guardado (p. ej. al cerrar sesión o al guardar el perfil, sin esperar el evento). */
export function forgetSessionUser(client: SessionClient<object>): void {
  slot(client).clear()
}
