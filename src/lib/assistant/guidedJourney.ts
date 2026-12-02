/**
 * El asistente VARA y el recorrido guiado: leerlo, explicarlo y ofrecer iniciarlo.
 *
 * Todo acá es puro (se prueba sin red). Reglas de seguridad:
 *  - Lo que manda el navegador sobre el recorrido NO es confiable: se pasa por `parseGuidedState`
 *    (solo se aceptan pasos que existen) y se le dice al modelo que es información sin verificar.
 *  - El modelo no inicia nada por su cuenta: el servidor decide si hay una acción posible y la
 *    pantalla la muestra como un BOTÓN; empieza cuando la persona lo toca.
 *  - Sin garantías; el escribano o profesional tiene la última palabra; VARA Visit es un servicio
 *    pago y elegirlo no lo contrata.
 */
import {
  currentStep, isFinished, isStepDone, parseGuidedState, pendingSteps, progress, stepsFor,
  type GuidedGoal, type GuidedState,
} from '@/lib/onboarding/guidedJourney'

export type JourneyIntent = { kind: 'start'; goal: GuidedGoal | null } | { kind: 'resume' } | { kind: 'explain' } | null

/** Acción que la pantalla muestra como botón. Nunca se ejecuta sola. */
export type JourneyAction =
  | { kind: 'start'; goal: GuidedGoal | null; label: string }
  | { kind: 'resume'; label: string; href: string }

const GOAL_WORD: Record<GuidedGoal, string> = { BUY: 'compra', SELL: 'venta', BOTH: 'compra y venta' }

const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

/** Qué quiere la persona con el recorrido, según lo que escribió. Solo mira el último mensaje. */
export function journeyIntent(text: string): JourneyIntent {
  const t = norm(text).slice(0, 400)
  // Solo palabras propias del recorrido: «guía» o «paso a paso» sueltas son demasiado comunes
  // («guía de documentos», «explicame paso a paso cómo negociar») y no deben activarlo.
  const mentions = /recorrido|\btour\b|guiame|guiarme|primeros pasos|(llevame|ayudame|acompaname).{0,25}paso a paso|guia (de |del )?(vara|la plataforma|inicial)/.test(t)
  if (!mentions) return null
  if (/(segui|seguir|continu|retom|reanud|donde (me )?qued)/.test(t)) return { kind: 'resume' }
  if (/(empez|inici|arranc|comenz|abri|activ|quiero|necesito|llevame|guiame|ayudame|hace(r)? el|mostrame)/.test(t)) {
    const goal: GuidedGoal | null = /(compr).*(vend)|(vend).*(compr)|las dos|ambas/.test(t) ? 'BOTH'
      : /compr/.test(t) ? 'BUY' : /vend/.test(t) ? 'SELL' : null
    return { kind: 'start', goal }
  }
  if (/(que (es|significa|sigue|falta|me falta|hago)|para que sirve|como (funciona|sigo)|explic|cuanto (falta|me falta)|en que paso)/.test(t)) return { kind: 'explain' }
  return null
}

/** Lee el estado que manda el navegador. Cualquier cosa rara devuelve null. */
export function parseJourneyInput(raw: unknown): GuidedState | null {
  if (raw === null || raw === undefined) return null
  return parseGuidedState(raw)
}

/** Texto que se suma a las instrucciones del modelo cuando la persona habla del recorrido. */
export function journeyPrompt(state: GuidedState | null, intent: Exclude<JourneyIntent, null>): string {
  const lines: string[] = [
    'RECORRIDO GUIADO DE VARA (contenido propio de VARA, usalo para explicar):',
    'Es una guía paso a paso por la plataforma, según lo que la persona quiere hacer. En cada pantalla VARA marca dónde mirar y qué hacer. Se puede pausar, retomar y cambiar el objetivo cuando quiera.',
  ]
  // Sin recorrido empezado, se muestran los pasos del objetivo que pidió (compra por defecto).
  const goal: GuidedGoal = state?.goal ?? (intent.kind === 'start' && intent.goal ? intent.goal : 'BUY')
  const visit = state?.visit ?? 'undecided'
  const steps = state ? stepsFor(state.goal, state.visit) : stepsFor(goal, visit)
  lines.push('', state ? 'Pasos de ESTA persona:' : `Ejemplo de pasos (camino de ${goal === 'SELL' ? 'venta' : goal === 'BOTH' ? 'compra y venta' : 'compra'}; el otro camino tiene otros pasos):`)
  steps.forEach((s, i) => {
    const done = state && isStepDone(state, s.id) ? ' [hecho]' : ''
    lines.push(`${i + 1}. ${s.title}${done} — ${s.body} Qué hacer: ${s.action}`)
  })
  if (state) {
    const { done, total } = progress(state)
    const cur = currentStep(state)
    if (intent.kind === 'start' && intent.goal && intent.goal !== state.goal) {
      lines.push('', `AVISO: ya tiene un recorrido de ${GOAL_WORD[state.goal]} y pidió el de ${GOAL_WORD[intent.goal]}. Decile que abajo tiene un botón para cambiarlo y que NO pierde lo que ya hizo.`)
    }
    lines.push(
      '',
      'ESTADO (lo informa el navegador, sin verificar):',
      `- Hizo ${done} de ${total} misiones.`,
      cur ? `- Paso actual: ${cur.title}.` : '- Ya pasó por todas las pantallas.',
      isFinished(state) && pendingSteps(state).length > 0 ? `- Le faltan: ${pendingSteps(state).map(s => s.title).join(', ')}.` : '',
    )
  } else {
    lines.push('', 'La persona todavía NO empezó el recorrido.')
  }
  lines.push(
    '',
    'REGLAS PARA ESTA RESPUESTA:',
    '- Respondé corto y concreto, en el tono de VARA. No inventes pasos que no estén en la lista.',
    intent.kind === 'explain'
      ? '- Explicá qué es el recorrido y/o qué sigue, usando solo los pasos de arriba.'
      : '- Decile en una o dos frases de qué trata y que abajo tiene un botón para empezarlo o retomarlo. NO digas que ya lo iniciaste: lo inicia la persona tocando el botón.',
    '- VARA Visit es un servicio pago: nombrarlo o verlo en el recorrido NO lo contrata.',
    '- No prometas garantías ni resultados. El escribano o profesional matriculado tiene la última palabra.',
  )
  return lines.filter(l => l !== '').join('\n')
}

/** Botón que se ofrece junto a la respuesta; null si no corresponde. */
export function journeyAction(intent: JourneyIntent, state: GuidedState | null): JourneyAction | null {
  if (!intent) return null
  if (intent.kind === 'explain') {
    if (state && !isFinished(state)) return resume(state)
    return state ? null : { kind: 'start', goal: null, label: 'Empezar el recorrido' }
  }
  if (intent.kind === 'resume') {
    if (state) return resume(state)
    return { kind: 'start', goal: null, label: 'Empezar el recorrido' }
  }
  // start
  if (state && intent.goal && intent.goal !== state.goal) {
    // Ya tiene un recorrido de otro objetivo: se ofrece CAMBIARLO (lo ya hecho se conserva), no retomar el viejo.
    return { kind: 'start', goal: intent.goal, label: `Cambiar mi recorrido a ${GOAL_WORD[intent.goal]}` }
  }
  if (state && !isFinished(state)) return resume(state)
  const label = intent.goal === 'BUY' ? 'Empezar el recorrido de compra'
    : intent.goal === 'SELL' ? 'Empezar el recorrido de venta'
    : intent.goal === 'BOTH' ? 'Empezar el recorrido de compra y venta'
    : 'Empezar el recorrido'
  return { kind: 'start', goal: intent.goal, label }
}

function resume(state: GuidedState): JourneyAction {
  const cur = currentStep(state)
  return { kind: 'resume', label: cur ? `Seguir con: ${cur.title}` : 'Abrir mi recorrido', href: cur?.href ?? '/dashboard' }
}

/** Solo se navega a pantallas internas de VARA (nunca a un enlace externo ni a un esquema raro). */
export function isSafeInternalHref(href: unknown): href is string {
  return typeof href === 'string' && href.length <= 200 && /^\/(?!\/)[a-zA-Z0-9\-_/?=&%.]*$/.test(href)
}

/**
 * Valida un botón que llegó de afuera (la respuesta del servidor o mensajes guardados en el navegador).
 * Cualquier cosa fuera de forma se descarta.
 */
export function sanitizeJourneyAction(raw: unknown): JourneyAction | null {
  if (!raw || typeof raw !== 'object') return null
  const a = raw as Record<string, unknown>
  const label = typeof a.label === 'string' ? a.label.trim().slice(0, 80) : ''
  if (!label) return null
  if (a.kind === 'start') {
    const goal = a.goal === 'BUY' || a.goal === 'SELL' || a.goal === 'BOTH' ? a.goal : null
    return { kind: 'start', goal, label }
  }
  if (a.kind === 'resume' && isSafeInternalHref(a.href)) return { kind: 'resume', label, href: a.href }
  return null
}
