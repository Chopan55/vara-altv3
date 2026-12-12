import type { CountryCode } from '@/types'
import type { DocumentCategory } from './model'

/**
 * Papeles que suelen sumarse cuando la venta o la compra viene de una herencia o de una separación.
 * Es orientativo: cuáles hacen falta en cada caso lo define el escribano (notario en México).
 */
export type Situation = 'HERENCIA' | 'SEPARACION'

export const SITUATION_LABELS: Record<Situation, string> = {
  HERENCIA: 'Es por una herencia',
  SEPARACION: 'Es por separación o divorcio',
}

type Doc = { name: string; category: DocumentCategory }

const DOCS: Record<'AR' | 'MX', Record<Situation, Doc[]>> = {
  AR: {
    HERENCIA: [
      { name: 'Declaratoria de herederos o testamento aprobado', category: 'CERTIFICADOS' },
      { name: 'Partición o adjudicación de la herencia', category: 'ESCRITURA' },
    ],
    SEPARACION: [
      { name: 'Sentencia de divorcio', category: 'CERTIFICADOS' },
      { name: 'Convenio o partición de bienes', category: 'CONTRATOS' },
    ],
  },
  MX: {
    HERENCIA: [
      { name: 'Declaración de herederos o testamento', category: 'CERTIFICADOS' },
      { name: 'Escritura de adjudicación por herencia', category: 'ESCRITURA' },
    ],
    SEPARACION: [
      { name: 'Sentencia de divorcio', category: 'CERTIFICADOS' },
      { name: 'Convenio de liquidación de sociedad conyugal', category: 'CONTRATOS' },
    ],
  },
}

/** Los que faltan agregar: no duplica los que ya están en la operación. */
export function missingSituationDocs(situation: Situation, existingNames: string[], country?: CountryCode): Doc[] {
  const have = new Set(existingNames.map(n => n.trim().toLowerCase()))
  return DOCS[country === 'MX' ? 'MX' : 'AR'][situation].filter(d => !have.has(d.name.toLowerCase()))
}
