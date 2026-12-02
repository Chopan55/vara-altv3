'use client'
import { useCallback, useEffect, useRef } from 'react'
import { useBrowserState } from '@/hooks/useHydrated'
import { tryCreateClient } from '@/lib/supabase/client'
import { currentUserId } from '@/lib/supabase/comparables'
import { fetchRemoteJourney, saveRemoteJourney, deleteRemoteJourney } from '@/lib/supabase/guidedJourney'
import {
  markDone, mergeJourneys, parseGuidedState, startJourney, nextStep, prevStep, goToStep, dismiss, reopen, changeChoice,
  type GuidedState, type GuidedGoal, type VisitChoice,
} from '@/lib/onboarding/guidedJourney'

export const GUIDED_STORAGE_KEY = 'vara_guided_journey'
/** Aviso interno: el estado cambió (lo escuchan todas las copias del hook en la página). */
const CHANGE_EVENT = 'vara-guided-change'
/** Pedido de abrir el recorrido completo (lo manda el menú Guíame, lo atiende GuidedJourneyDock). */
export const OPEN_GUIDED_EVENT = 'vara-guided-open'
export const openGuidedJourney = () => { try { window.dispatchEvent(new Event(OPEN_GUIDED_EVENT)) } catch {} }

/** Copia en memoria: si el navegador bloquea localStorage, las partes de la pantalla igual se sincronizan. */
let memory: GuidedState | null | undefined

function load(): GuidedState | null {
  try { return parseGuidedState(localStorage.getItem(GUIDED_STORAGE_KEY)) } catch { return memory ?? null }
}

/** Cuenta con sesión cuyo avance está en este navegador (null = sin sesión o todavía no se sabe). */
let owner: string | null = null
/** Cuenta en uso: cada sincronización lleva su número y si cambió (salida, otro ingreso) se descarta lo que traiga. */
let runId = 0
let pushTimer: ReturnType<typeof setTimeout> | null = null
/** Lo que está esperando para subirse, y a qué cuenta pertenece: nunca se sube con la sesión de otra persona. */
let pending: { state: GuidedState | null; uid: string } | null = null

function pushNow() {
  if (pushTimer) { clearTimeout(pushTimer); pushTimer = null }
  const job = pending
  pending = null
  // Si la cuenta cambió mientras esperaba, se descarta: no se escribe con la sesión de otra persona.
  if (!job || owner !== job.uid) return
  void (job.state ? saveRemoteJourney(job.state) : deleteRemoteJourney(job.uid))
}

/** Guarda en la cuenta con una pequeña demora, para no escribir en cada clic. Falla en silencio: el navegador sigue siendo la copia de trabajo. */
function scheduleRemote(state: GuidedState | null, uid: string) {
  if (pushTimer) clearTimeout(pushTimer)
  pending = { state, uid }
  pushTimer = setTimeout(pushNow, 800)
}

/** Descarta cualquier guardado pendiente (cierre de sesión o cambio de cuenta). */
function cancelPending() {
  if (pushTimer) { clearTimeout(pushTimer); pushTimer = null }
  pending = null
}

function save(state: GuidedState | null, opts: { skipRemote?: boolean; keepStamp?: boolean } = {}) {
  const stamped: GuidedState | null = state
    ? { ...state, updatedAt: opts.keepStamp && state.updatedAt ? state.updatedAt : Date.now(), ...(owner ? { owner } : {}) }
    : null
  memory = stamped
  try {
    if (stamped) localStorage.setItem(GUIDED_STORAGE_KEY, JSON.stringify(stamped))
    else localStorage.removeItem(GUIDED_STORAGE_KEY)
  } catch { /* sin storage: el recorrido sigue funcionando en esta pestaña */ }
  try { window.dispatchEvent(new Event(CHANGE_EVENT)) } catch {}
  if (owner && !opts.skipRemote) scheduleRemote(stamped, owner)
}

/**
 * Avisa que la persona HIZO algo real (guardó su búsqueda, comparó, cargó un interesado…).
 * Lo llama la pantalla donde ocurre la acción; no hace falta que haya un recorrido en marcha:
 * sin recorrido, o si ese paso no es de su camino, no hace nada. Pasar varios ids es para pantallas
 * compartidas (por ejemplo, VARA Visit sirve a comprar y a vender).
 */
export function markJourneyStepDone(...stepIds: string[]) {
  try {
    const current = load()
    if (!current) return
    let next = current
    for (const id of stepIds) next = markDone(next, id)
    if (next !== current) save(next)
  } catch { /* un aviso del recorrido nunca debe romper la pantalla donde se hizo la acción */ }
}

const OFFER_PENDING_KEY = 'vara_guided_offer_pending'
const OFFER_DONE_KEY = 'vara_guided_offered'

/** ¿Hay un recorrido guardado en este navegador? (lectura directa: sirve antes de que la pantalla hidrate). */
export function hasGuidedJourney(): boolean { return load() !== null }

/** Anota que, al llegar a la plataforma, hay que ofrecer el recorrido. Lo llama el final del alta. No hace nada si ya lo tiene o ya se ofreció. */
export function queueGuidedOffer() {
  try {
    if (localStorage.getItem(OFFER_DONE_KEY) || load() !== null) return
    localStorage.setItem(OFFER_PENDING_KEY, '1')
  } catch { /* sin storage: no se ofrece, y no pasa nada */ }
}

/** Lee las marcas de la oferta. */
export function readGuidedOffer(): { pending: boolean; alreadyOffered: boolean } {
  try {
    return { pending: localStorage.getItem(OFFER_PENDING_KEY) === '1', alreadyOffered: !!localStorage.getItem(OFFER_DONE_KEY) }
  } catch { return { pending: false, alreadyOffered: true } }
}

/**
 * Reclama la oferta. Devuelve true para UNA sola pestaña y solo si ni este navegador ni la cuenta tienen ya
 * un recorrido (la cuenta se consulta antes: sin esto, quien ya empezó en otro dispositivo la vería igual).
 * Siempre consume la marca, así no se vuelve a intentar.
 */
export async function claimGuidedOffer(): Promise<boolean> {
  let hasRemote = false
  try {
    if (await currentUserId()) {
      const r = await fetchRemoteJourney()
      hasRemote = r.ok && r.state !== null
    }
  } catch { /* sin red: se decide con lo que hay en este navegador */ }
  const claim = () => {
    const o = readGuidedOffer()
    if (!o.pending || o.alreadyOffered) return false
    consumeGuidedOffer()
    return !hasRemote && !hasGuidedJourney()
  }
  try {
    // El cerrojo entre pestañas evita que dos la lean a la vez y la muestren las dos.
    if (typeof navigator !== 'undefined' && navigator.locks) return await navigator.locks.request('vara-guided-offer', claim)
  } catch { /* sin cerrojo: igual se reclama */ }
  return claim()
}

/** Marca la oferta como hecha: no vuelve a aparecer. */
export function consumeGuidedOffer() {
  try {
    localStorage.removeItem(OFFER_PENDING_KEY)
    localStorage.setItem(OFFER_DONE_KEY, '1')
  } catch {}
}

/** Borra el recorrido de este navegador y avisa a toda la pantalla. Se usa al cerrar sesión: no debe pasar a la persona que entre después. */
export function clearGuidedJourney() {
  try { localStorage.removeItem(OFFER_PENDING_KEY); localStorage.removeItem(OFFER_DONE_KEY) } catch {}
  cancelPending()
  runId++
  owner = null
  save(null, { skipRemote: true })
  try { sessionStorage.removeItem('vara_spotlight_paused') } catch {}
}

/** Estado del recorrido guiado, guardado en este navegador. Lógica en lib/onboarding/guidedJourney. */
export function useGuidedJourney() {
  const [state, setState] = useBrowserState<GuidedState | null>(load, null)

  // El estado actual vive también en una ref: guardar en localStorage es un efecto
  // secundario y no puede ir dentro del updater de setState (React lo puede correr dos veces).
  const ref = useRef<GuidedState | null>(state)
  useEffect(() => { ref.current = state }, [state])

  // Varias partes de la pantalla usan este hook (menú, barra, diálogo): se mantienen sincronizadas.
  useEffect(() => {
    const sync = () => { const s = load(); ref.current = s; setState(s) }
    window.addEventListener(CHANGE_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => { window.removeEventListener(CHANGE_EVENT, sync); window.removeEventListener('storage', sync) }
  }, [setState])

  const apply = useCallback((fn: (s: GuidedState) => GuidedState) => {
    const prev = ref.current
    if (!prev) return
    const next = fn(prev)
    ref.current = next
    save(next)
    setState(next)
  }, [setState])

  const start = useCallback((goal: GuidedGoal, visit: VisitChoice) => {
    const next = startJourney(goal, visit)
    ref.current = next
    save(next)
    setState(next)
  }, [setState])

  const reset = useCallback(() => { runId++; ref.current = null; save(null); setState(null) }, [setState])

  return {
    state,
    start,
    reset,
    next: useCallback(() => apply(nextStep), [apply]),
    prev: useCallback(() => apply(prevStep), [apply]),
    goTo: useCallback((id: string) => apply(s => goToStep(s, id)), [apply]),
    close: useCallback(() => apply(dismiss), [apply]),
    reopen: useCallback(() => apply(reopen), [apply]),
    change: useCallback((goal: GuidedGoal, visit: VisitChoice) => apply(s => changeChoice(s, goal, visit)), [apply]),
  }
}

/**
 * Mantiene el avance sincronizado con la cuenta. Se monta una sola vez (en GuidedJourneyDock).
 *  - Con sesión: trae lo guardado en la cuenta y lo une con lo del navegador (gana lo más reciente).
 *  - Al cerrar sesión: borra lo del navegador (no lo hereda quien entre después), pero NO lo de la cuenta.
 *  - Sin sesión o sin la tabla: sigue funcionando solo con el navegador.
 */
export function useGuidedJourneySync() {
  useEffect(() => {
    const supabase = tryCreateClient()
    if (!supabase) return
    let cancelled = false

    const run = async () => {
      const mine = ++runId
      const uid = await currentUserId()
      if (cancelled || mine !== runId) return
      if (!uid) {
        // Sin sesión. Si lo guardado en el navegador era de una cuenta (sesión vencida sin cerrar), no se deja a la vista.
        owner = null
        if (load()?.owner) clearGuidedJourney()
        return
      }
      if (owner && owner !== uid) cancelPending()
      owner = uid
      const res = await fetchRemoteJourney()
      // La respuesta es de la cuenta que preguntó: si mientras tanto cambió la sesión, se ignora.
      if (cancelled || mine !== runId || owner !== uid) return
      if (!res.ok) return
      const local = load()
      const merged = mergeJourneys(local, res.state, uid)
      if (!merged) return
      if (merged === res.state) {
        // Lo de la cuenta es más nuevo (o no había nada local): se copia al navegador sin tocar la fecha.
        save({ ...merged, owner: uid }, { skipRemote: true, keepStamp: true })
      } else if (!res.state || (local?.updatedAt ?? 0) !== (res.state.updatedAt ?? 0) || local?.owner !== uid) {
        // Lo del navegador es más nuevo (o todavía no era de esta cuenta): se sube.
        save(merged)
      }
    }

    void run()
    const { data } = supabase.auth.onAuthStateChange(event => {
      if (event === 'SIGNED_OUT') clearGuidedJourney()
      else if (event === 'SIGNED_IN') setTimeout(() => { void run() }, 0)
    })
    // Al cambiar de pestaña o cerrar, lo pendiente se sube enseguida (no se pierde el último paso).
    const onHide = () => { if (document.visibilityState === 'hidden') pushNow() }
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', pushNow)
    return () => {
      cancelled = true
      data.subscription.unsubscribe()
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', pushNow)
    }
  }, [])
}
