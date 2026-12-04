/**
 * Perfil de marca personal del Visit Partner: reglas de texto y medidor de perfil completo.
 *
 * Las reglas de texto son las MISMAS que aplica la base (supabase/migrations/20261202000004):
 * acá se muestran en vivo mientras escribe; la base manda y rechaza lo que no cumpla.
 * Objetivo: el contacto con el partner se mantiene dentro de VARA y nadie promete resultados.
 */
import type { PartnerPublicProfile } from '@/types/varaVisit'

export const PROFILE_LIMITS = { headline: 120, specialty: 40, specialties: 8, about: 400, bio: 280 } as const

const CONTACTO: RegExp[] = [
  /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i,
  /(^|[^a-z0-9])@[a-z0-9_.]{3,}/i,
  /(https?:\/\/|www\.|\.(com|net|org|ar|mx|io|me|ly|co)([^a-z]|$))/i,
  /(\d[\s().-]*){9,}/,
  /(whatsapp|wasap|watsap|telegram|instagram|insta[^a-z]|facebook|linkedin|tiktok|twitter|arroba|punto com|guion bajo|gui[oó]n bajo|mandame un mensaje|escribime al|llamame al)/i,
]
const PROMESA = /(garantiz|garant[ií]a|100 ?%|sin riesgo|riesgo cero|resultado asegurado|aseguro que|seguro que (vend|compr))/i

export type TextProblem = 'contacto' | 'promesa' | null

/** Qué tiene de malo un texto del perfil público (null = está bien). */
export function textProblem(raw: string | null | undefined): TextProblem {
  if (!raw || !raw.trim()) return null
  // Igual que la base: unificar variantes Unicode y sacar caracteres invisibles.
  const text = raw.normalize('NFKC').replace(/[\u200B-\u200F\u2060\uFEFF\u00AD]/g, '')
  if (CONTACTO.some(r => r.test(text))) return 'contacto'
  if (PROMESA.test(text)) return 'promesa'
  return null
}

export const PROBLEM_MESSAGES: Record<Exclude<TextProblem, null>, string> = {
  contacto: 'No incluyas teléfonos, mails, redes ni enlaces: el contacto se mantiene dentro de VARA.',
  promesa: 'No prometas resultados ni garantías: contá cómo trabajás, no lo que vas a lograr.',
}

export interface ProfileFields {
  headline?: string
  bio?: string
  profession?: string
  displayName?: string
  homeZoneLabel?: string
  coverageZones?: string[]
  specialties?: string[]
  aboutWhy?: string
  aboutFirst?: string
  aboutPromise?: string
}

/** Problemas por campo, para mostrarlos al lado de cada uno. Vacío = todo bien. */
export function profileProblems(f: ProfileFields): Partial<Record<keyof ProfileFields, string>> {
  const out: Partial<Record<keyof ProfileFields, string>> = {}
  const check = (k: keyof ProfileFields, text: string | undefined, max: number) => {
    if (text && text.length > max) out[k] = `Máximo ${max} caracteres.`
    else { const p = textProblem(text); if (p) out[k] = PROBLEM_MESSAGES[p] }
  }
  check('headline', f.headline, PROFILE_LIMITS.headline)
  check('bio', f.bio, PROFILE_LIMITS.bio)
  check('profession', f.profession, 80)
  check('displayName', f.displayName, 80)
  check('homeZoneLabel', f.homeZoneLabel, 80)
  for (const z of f.coverageZones ?? []) { const p = textProblem(z); if (p) { out.coverageZones = PROBLEM_MESSAGES[p]; break } }
  check('aboutWhy', f.aboutWhy, PROFILE_LIMITS.about)
  check('aboutFirst', f.aboutFirst, PROFILE_LIMITS.about)
  check('aboutPromise', f.aboutPromise, PROFILE_LIMITS.about)
  const sp = f.specialties ?? []
  if (sp.length > PROFILE_LIMITS.specialties) out.specialties = `Hasta ${PROFILE_LIMITS.specialties} especialidades.`
  else for (const s of sp) {
    if (s.length > PROFILE_LIMITS.specialty) { out.specialties = `Cada especialidad, hasta ${PROFILE_LIMITS.specialty} caracteres.`; break }
    const p = textProblem(s); if (p) { out.specialties = PROBLEM_MESSAGES[p]; break }
  }
  return out
}

export interface ProfilePart { key: string; label: string; hint: string; done: boolean }

/** Medidor de perfil completo: qué tiene y qué le falta para destacarse. (La foto se suma cuando el alta permita subirla.) */
export function profileCompleteness(p: Pick<PartnerPublicProfile, 'headline' | 'specialties' | 'aboutWhy' | 'aboutFirst' | 'aboutPromise' | 'bio' | 'profession' | 'experienceYears' | 'languages' | 'coverageZones'>) {
  const parts: ProfilePart[] = [
    { key: 'headline', label: 'Titular', hint: 'Una línea que diga quién sos y cómo mirás una propiedad.', done: !!p.headline?.trim() },
    { key: 'about', label: 'Sobre mí', hint: 'Contá por qué hacés esto, qué mirás primero y qué le decís a quien te contrata.', done: [p.aboutWhy, p.aboutFirst, p.aboutPromise].filter(x => x?.trim()).length >= 2 },
    { key: 'specialties', label: 'Especialidades', hint: 'Tipos de propiedad o barrios que conocés a fondo (hasta 8).', done: (p.specialties?.length ?? 0) >= 2 },
    { key: 'profession', label: 'Profesión y experiencia', hint: 'Tu oficio y cuántos años hace que lo hacés.', done: !!p.profession?.trim() && p.experienceYears != null },
    { key: 'zones', label: 'Zonas y idiomas', hint: 'Dónde trabajás y en qué idiomas atendés.', done: (p.coverageZones?.length ?? 0) >= 1 && (p.languages?.length ?? 0) >= 1 },
  ]
  const done = parts.filter(x => x.done).length
  return { percent: Math.round((done / parts.length) * 100), parts, missing: parts.filter(x => !x.done) }
}
