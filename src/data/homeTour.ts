import { EXAMPLE_LISTING, formatCopiedAt } from './exampleListing'

/**
 * Lo que muestran las pantallas de la portada: el análisis real del caso Palermo (/casos/palermo), tal como lo devuelve el motor.
 * tests/casosReales.test.ts vuelve a correr el análisis y compara: si cambian los costos o el aviso, avisa que hay que actualizar acá.
 */
export const HOME_TOUR = {
  caseHref: `/casos/${EXAMPLE_LISTING.id}`,
  place: 'Palermo, CABA',
  copied: formatCopiedAt(EXAMPLE_LISTING.copiedAt),
  asking: 149_000,
  totalMin: 155_465,
  totalMax: 156_561,
  bandLow: 115_000,
  bandHigh: 230_000,
  comparables: 6,
  questions: [
    '¿Está al día con los impuestos, los servicios y las expensas?',
    '¿Quiénes son los titulares y pueden firmar todos?',
    '¿Tiene hipoteca, embargo o alguna inhibición?',
  ],
} as const

/** 155465 → «155.465» (sin depender del idioma del navegador). */
export const miles = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '.')
