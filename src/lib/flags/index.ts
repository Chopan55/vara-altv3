/**
 * Feature flags.
 *
 * Un flag apagado por defecto se enciende agregando su nombre a la variable de
 * entorno NEXT_PUBLIC_FLAGS (separado por comas). Ejemplo en .env.local:
 *   NEXT_PUBLIC_FLAGS=docIntelligence,publicApi
 *
 * Las flags están resueltas en tiempo de módulo (build + runtime) — no cambian
 * en una misma sesión sin recargar. Para desarrollo se pueden encender sin
 * hacer un deploy: basta con setear la variable y reiniciar el servidor.
 */

const ALL_FLAGS = {
  /** Lector de PDF con citas por página (/api/documents/read). Encendido 2026-11-30 tras revisión de Codex. Rollback: NEXT_PUBLIC_FLAGS_OFF=docIntelligence. */
  docIntelligence: true,
  /** P3: API pública v1 expuesta a integraciones externas. */
  publicApi: false,

  /**
   * Después del login, quien no tiene operaciones pasa por /empezar. APAGADA por defecto hasta
   * verificar el flujo con sesión real; se enciende con NEXT_PUBLIC_FLAGS=conversationalEntry.
   * Con ella apagada, /empezar redirige a /dashboard y el login también va a /dashboard.
   */
  conversationalEntry: false,
  /** Encendidos por defecto: se apagan con NEXT_PUBLIC_FLAGS_OFF=nombre (rollback sin tocar código). */
  /** Menú lateral agrupado por etapa del recorrido. */
  groupedMenu: true,
  /** Herramientas nuevas de venta y compra (precio, ficha, video, interesados, mi búsqueda). */
  journeyTools: true,
  /**
   * Pegás el link de un aviso y /analizar te dice cuánto sale de verdad, cómo está el precio y qué
   * preguntar. Es la puerta de entrada de la home. Rollback: NEXT_PUBLIC_FLAGS_OFF=buyWowV3.
   */
  buyWowV3: true,
  /**
   * VARA Beta Fundadores: pantallas y chequeos de la beta privada por invitación. Encendida por defecto, pero
   * sin efecto mientras la beta esté apagada en la base (beta_settings.enabled = false, el estado inicial).
   * Rollback inmediato: NEXT_PUBLIC_FLAGS_OFF=betaFounders.
   */
  betaFounders: true,
} as const

export type FlagName = keyof typeof ALL_FLAGS

function resolveFlags(): Readonly<Record<FlagName, boolean>> {
  const enabled = (process.env.NEXT_PUBLIC_FLAGS ?? '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)
  const off = (process.env.NEXT_PUBLIC_FLAGS_OFF ?? '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)
  return Object.fromEntries(
    (Object.keys(ALL_FLAGS) as FlagName[]).map(k => [k, (enabled.includes(k) || ALL_FLAGS[k]) && !off.includes(k)])
  ) as Record<FlagName, boolean>
}

export const flags: Readonly<Record<FlagName, boolean>> = resolveFlags()

export function isEnabled(name: FlagName): boolean {
  return flags[name]
}
