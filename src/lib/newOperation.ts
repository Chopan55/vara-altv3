import { isEnabled } from '@/lib/flags'

/**
 * Adónde lleva «Empezar una venta» (o una compra nueva).
 *
 * `/empezar` solo funciona con el interruptor `conversationalEntry` encendido; con él apagado
 * (el valor por defecto) redirige siempre al Inicio y el botón no crea nada. En ese caso el alta
 * que sí funciona es `/onboarding`.
 */
export function newOperationHref(): string {
  return isEnabled('conversationalEntry') ? '/empezar?nuevo=1' : '/onboarding'
}
