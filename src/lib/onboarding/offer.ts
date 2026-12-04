/**
 * Ofrecer el recorrido guiado al terminar el alta. Lógica pura (la pantalla solo guarda y lee las marcas).
 *
 * Reglas: se ofrece UNA sola vez; solo si la persona todavía no tiene un recorrido; y recién cuando
 * llega a una pantalla de la plataforma (no mientras está creando la cuenta o iniciando sesión).
 */

/** Pantallas donde puede aparecer la oferta (los destinos posibles del alta). */
const OFFER_ROUTES = ['/dashboard', '/analizar', '/propiedades', '/mi-operacion', '/preparar-venta'] as const

export interface OfferInput {
  /** Se anotó que hay que ofrecerlo (el alta terminó). */
  pending: boolean
  /** Ya lo ofrecimos antes en este navegador. */
  alreadyOffered: boolean
  /** Ya tiene un recorrido (empezado o terminado). */
  hasJourney: boolean
  pathname: string
}

export function shouldOfferJourney({ pending, alreadyOffered, hasJourney, pathname }: OfferInput): boolean {
  if (!pending || alreadyOffered || hasJourney) return false
  return OFFER_ROUTES.some(r => pathname === r || pathname.startsWith(r + '/'))
}
