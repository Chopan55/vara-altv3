/**
 * Recorrido guiado de VARA: qué quiere hacer la persona (comprar, vender o ambas), si quiere
 * VARA Visit, y en qué paso va. Lógica pura (sin pantalla ni almacenamiento) para poder
 * probarla y para que el asistente la lea de forma estructurada.
 *
 * Reglas de contenido: sin promesas de garantía; el escribano o profesional matriculado
 * tiene la última palabra; elegir VARA Visit no es contratarlo (es un servicio pago).
 */
export type GuidedGoal = 'BUY' | 'SELL' | 'BOTH'
export type VisitChoice = 'yes' | 'no' | 'undecided'

export const GUIDED_VERSION = 1

/** Cantidad de pasos del primer hito: «lo básico». Al llegar, se festeja y el resto queda a gusto de la persona. */
export const FIRST_LEG = 3

export interface GuidedStep {
  id: string
  /** Línea a la que pertenece el paso. */
  line: 'BUY' | 'SELL'
  title: string
  body: string
  /** Qué hacer en esa pantalla, en una frase (lo muestra el spotlight). */
  action: string
  /** Ruta de la plataforma donde se hace este paso. */
  href: string
  /** Solo se muestra si la persona eligió VARA Visit (yes) o no decidió. */
  visitOnly?: boolean
}

export const BUY_STEPS: GuidedStep[] = [
  { id: 'buy-search', line: 'BUY', title: 'Definí qué buscás', body: 'Zona, presupuesto y qué no puede faltar. Con eso VARA filtra y compara por vos.', action: 'Elegí zona, presupuesto y 2 o 3 cosas que no pueden faltar.', href: '/mi-busqueda' },
  { id: 'buy-analyze', line: 'BUY', title: 'Entendé si el precio tiene sentido', body: 'Pegá el link de un aviso y VARA lo compara con precios pedidos de la zona. Son precios pedidos, no de cierre.', action: 'Pegá el link del aviso y tocá Analizar.', href: '/analizar' },
  { id: 'buy-compare', line: 'BUY', title: 'Compará tus opciones', body: 'Ponés dos o tres opciones lado a lado y ves qué podés revisar de cada una.', action: 'Elegí 2 o 3 propiedades para verlas lado a lado.', href: '/comparar' },
  { id: 'buy-visit', line: 'BUY', title: 'Prepará tu visita', body: 'Una lista de qué mirar en la visita, para no olvidarte de nada.', action: 'Abrí el checklist y anotá lo que veas y lo que quieras consultar.', href: '/visitas' },
  { id: 'buy-visit-vara', line: 'BUY', title: 'Si querés, pedí una visita de VARA', body: 'Una persona verificada recorre la propiedad y te entrega un reporte con fotos. Es un servicio pago y elegirlo acá no lo contrata.', action: 'Mirá cómo funciona VARA Visit. Es un servicio pago y elegirlo acá no lo contrata.', href: '/vara-visit', visitOnly: true },
  { id: 'buy-money', line: 'BUY', title: 'Calculá el costo total', body: 'Gastos de la operación y cuánto necesitás tener, con números claros.', action: 'Poné el precio y revisá los gastos que conviene prever.', href: '/dinero' },
  { id: 'buy-notary', line: 'BUY', title: 'Ordená papeles y consultas', body: 'VARA te ayuda a ordenar los documentos y a preparar preguntas para tu escribano. La revisión y la firma son del escribano.', action: 'Subí los documentos que tengas y prepará preguntas para tu escribano; él revisa y decide.', href: '/profesionales' },
]

export const SELL_STEPS: GuidedStep[] = [
  { id: 'sell-property', line: 'SELL', title: 'Cargá los datos de tu propiedad', body: 'Los datos básicos del aviso. VARA te ayuda a ordenar lo que falta revisar.', action: 'Cargá los datos de tu aviso y revisá cómo queda.', href: '/publicar' },
  { id: 'sell-price', line: 'SELL', title: 'Elegí un precio de referencia', body: 'VARA te muestra una banda de precios pedidos de la zona. Es una referencia, no una tasación.', action: 'Mirá los precios publicados comparables y elegí un valor para probar.', href: '/precio-venta' },
  { id: 'sell-photos', line: 'SELL', title: 'Prepará fotos y aviso', body: 'Mejorá las fotos, redactá el aviso con IA y publicalo en los portales.', action: 'Subí tus fotos, mejorá el texto si querés y elegí dónde publicar.', href: '/fotos-venta' },
  { id: 'sell-leads', line: 'SELL', title: 'Ordená consultas y visitas', body: 'Ordená a quienes consultan y coordiná las visitas.', action: 'Registrá quién consulta y coordiná las visitas con la información a mano.', href: '/interesados' },
  { id: 'sell-visit-vara', line: 'SELL', title: 'Si querés, delegá una visita', body: 'Una persona verificada puede mostrar la propiedad por vos. Es un servicio pago y elegirlo acá no lo contrata.', action: 'Mirá cómo funciona VARA Visit. Es un servicio pago y elegirlo acá no lo contrata.', href: '/vara-visit', visitOnly: true },
  { id: 'sell-offers', line: 'SELL', title: 'Compará ofertas con calma', body: 'VARA compara cada oferta. Vos decidís.', action: 'Cargá cada oferta y compará precio, condiciones y fechas. Vos elegís.', href: '/ofertas' },
  { id: 'sell-notary', line: 'SELL', title: 'Llegá al cierre con tu escribano', body: 'Podés usar el escribano que ofrece VARA o el tuyo. La escritura y la firma son del escribano.', action: 'Elegí tu escribano o conocé la opción de VARA; él tiene la última palabra antes de firmar.', href: '/profesionales' },
]

export interface GuidedState {
  version: number
  goal: GuidedGoal
  visit: VisitChoice
  /** Índice del paso actual dentro de `stepsFor(goal, visit)`. */
  index: number
  completed: string[]
  dismissed: boolean
  /** Cuándo se guardó por última vez (ms). Sirve para quedarse con la copia más nueva entre dispositivos. */
  updatedAt?: number
  /** Id de la cuenta a la que pertenece este avance: otra persona en el mismo navegador no lo hereda. */
  owner?: string
}

const GOALS: readonly GuidedGoal[] = ['BUY', 'SELL', 'BOTH']
const VISITS: readonly VisitChoice[] = ['yes', 'no', 'undecided']

/** Pasos de un camino. En «ambas», compra primero y venta después. VARA Visit solo si no se descartó. */
export function stepsFor(goal: GuidedGoal, visit: VisitChoice): GuidedStep[] {
  const base = goal === 'BUY' ? BUY_STEPS : goal === 'SELL' ? SELL_STEPS : [...BUY_STEPS, ...SELL_STEPS]
  return base.filter(s => !s.visitOnly || visit !== 'no')
}

export function startJourney(goal: GuidedGoal, visit: VisitChoice): GuidedState {
  return { version: GUIDED_VERSION, goal, visit, index: 0, completed: [], dismissed: false }
}

export function currentStep(state: GuidedState): GuidedStep | null {
  return stepsFor(state.goal, state.visit)[state.index] ?? null
}

export function isFinished(state: GuidedState): boolean {
  return state.index >= stepsFor(state.goal, state.visit).length
}

export function progress(state: GuidedState): { done: number; total: number } {
  const steps = stepsFor(state.goal, state.visit)
  return { done: steps.filter(s => state.completed.includes(s.id)).length, total: steps.length }
}

/**
 * Pasa al paso siguiente. NO lo da por hecho: «Entendido, seguir» solo avanza de pantalla.
 * Un paso se completa recién cuando la persona hace algo real (ver `markDone`).
 */
export function nextStep(state: GuidedState): GuidedState {
  if (!currentStep(state)) return state
  return { ...state, index: state.index + 1, dismissed: false }
}

/** Marca un paso como COMPLETADO (la persona hizo la acción de verdad). Si ya estaba o no es de su camino, no cambia nada. */
export function markDone(state: GuidedState, stepId: string): GuidedState {
  if (state.completed.includes(stepId)) return state
  if (!stepsFor(state.goal, state.visit).some(s => s.id === stepId)) return state
  return { ...state, completed: [...state.completed, stepId] }
}

export function isStepDone(state: GuidedState, stepId: string): boolean {
  return state.completed.includes(stepId)
}

/** ¿Hizo todas las misiones de su camino? (distinto de haberlas recorrido). */
export function allDone(state: GuidedState): boolean {
  const { done, total } = progress(state)
  return total > 0 && done >= total
}

/** Misiones que le faltan, en orden. */
export function pendingSteps(state: GuidedState): GuidedStep[] {
  return stepsFor(state.goal, state.visit).filter(s => !state.completed.includes(s.id))
}

export function prevStep(state: GuidedState): GuidedState {
  return { ...state, index: Math.max(0, Math.min(state.index, stepsFor(state.goal, state.visit).length) - 1) }
}

export function goToStep(state: GuidedState, stepId: string): GuidedState {
  const i = stepsFor(state.goal, state.visit).findIndex(s => s.id === stepId)
  return i < 0 ? state : { ...state, index: i, dismissed: false }
}

export function dismiss(state: GuidedState): GuidedState {
  return { ...state, dismissed: true }
}

/** Reabrir siempre es posible: vuelve a mostrar el recorrido desde el paso donde quedó. */
export function reopen(state: GuidedState): GuidedState {
  return { ...state, dismissed: false, index: Math.min(state.index, Math.max(0, stepsFor(state.goal, state.visit).length - 1)) }
}

/** Cambiar el objetivo o VARA Visit conserva lo ya hecho y reubica el paso en la lista nueva. */
export function changeChoice(state: GuidedState, goal: GuidedGoal, visit: VisitChoice): GuidedState {
  const steps = stepsFor(goal, visit)
  const firstPending = steps.findIndex(s => !state.completed.includes(s.id))
  const completed = state.completed.filter(id => steps.some(s => s.id === id))
  return { version: GUIDED_VERSION, goal, visit, index: firstPending < 0 ? steps.length : firstPending, completed, dismissed: false }
}

/**
 * Lee lo guardado en el navegador. Es un dato NO confiable: cualquier cosa rara devuelve null
 * y se arranca de cero.
 */
export function parseGuidedState(raw: unknown): GuidedState | null {
  let value = raw
  if (typeof raw === 'string') {
    if (raw.length > 4000) return null
    try { value = JSON.parse(raw) } catch { return null }
  }
  if (!value || typeof value !== 'object') return null
  const v = value as Record<string, unknown>
  if (v.version !== GUIDED_VERSION) return null
  if (!GOALS.includes(v.goal as GuidedGoal) || !VISITS.includes(v.visit as VisitChoice)) return null
  if (typeof v.index !== 'number' || !Number.isInteger(v.index) || v.index < 0) return null
  if (!Array.isArray(v.completed) || v.completed.length > 50 || !v.completed.every(x => typeof x === 'string' && x.length <= 40)) return null
  const goal = v.goal as GuidedGoal
  const visit = v.visit as VisitChoice
  const valid = new Set(stepsFor(goal, visit).map(s => s.id))
  return {
    version: GUIDED_VERSION,
    goal,
    visit,
    index: Math.min(v.index, valid.size),
    completed: (v.completed as string[]).filter(id => valid.has(id)),
    dismissed: v.dismissed === true,
    ...(typeof v.updatedAt === 'number' && Number.isFinite(v.updatedAt) && v.updatedAt > 0 ? { updatedAt: v.updatedAt } : {}),
    ...(typeof v.owner === 'string' && v.owner.length > 0 && v.owner.length <= 64 ? { owner: v.owner } : {}),
  }
}

/**
 * Une el avance guardado en este navegador con el de la cuenta. Reglas:
 *  - Lo del navegador que pertenece a OTRA cuenta se descarta (navegador compartido).
 *  - Si solo hay uno, se usa ese.
 *  - Si hay los dos, gana el más reciente; si empatan, el que tiene más pasos hechos.
 */
export function mergeJourneys(local: GuidedState | null, remote: GuidedState | null, userId: string): GuidedState | null {
  const mine = local && local.owner && local.owner !== userId ? null : local
  if (!mine) return remote
  if (!remote) return mine
  const a = mine.updatedAt ?? 0
  const b = remote.updatedAt ?? 0
  const winner = a !== b ? (a > b ? mine : remote) : (mine.completed.length >= remote.completed.length ? mine : remote)
  const loser = winner === mine ? remote : mine
  // Lo HECHO solo crece: si dos pestañas o dispositivos completaron cosas distintas, se queda todo
  // (limitado a los pasos del camino ganador). Lo demás (paso actual, elección) es del más reciente.
  const valid = new Set(stepsFor(winner.goal, winner.visit).map(s => s.id))
  const union = [...winner.completed, ...loser.completed.filter(id => !winner.completed.includes(id) && valid.has(id))]
  return union.length === winner.completed.length ? winner : { ...winner, completed: union }
}

/** Resumen estructurado para el asistente VARA. Solo datos del recorrido, nada personal. */
export function assistantContext(state: GuidedState | null): Record<string, unknown> | null {
  if (!state) return null
  const step = currentStep(state)
  const { done, total } = progress(state)
  return {
    goal: state.goal,
    varaVisit: state.visit,
    finished: isFinished(state),
    step: step ? { id: step.id, title: step.title, href: step.href } : null,
    done,
    total,
  }
}
