/**
 * Embudo de producto: visita → analiza → crea operación → vuelve → invita.
 *
 * Sin datos personales: un identificador al azar por navegador, el nombre del
 * paso y datos técnicos cortos (de dónde llegó, país). Va a la función
 * `track_event` de la base; si no hay base configurada, no hace nada. Nunca
 * rompe el producto: cualquier error se ignora.
 */

import { clientAppEnv } from '@/lib/config/env'
import { tryCreateClient } from '@/lib/supabase/client'
import { measurementAllowed } from '@/lib/cookiePrefs'

export type FunnelStep =
  | 'visit' | 'analyze_start' | 'analyze_done' | 'share' | 'shared_view'
  | 'operation_created' | 'invite_sent' | 'plan_viewed' | 'plan_selected_simulation'
  | 'property_saved' | 'follow_started' | 'analyze_failed'

export type FunnelProps = Record<string, string | number | boolean | null>

const ANON_KEY = 'vara_anon_id'
const LAST_VISIT_KEY = 'vara_last_visit_day'

/** De dónde llega alguien: solo valores cortos y conocidos, nunca texto libre. */
const KNOWN_REFS = new Set([
  'share', 'wa', 'ig', 'fb', 'li', 'x', 'email', 'google', 'ads',
  'tt', 'yt', 'reddit', 'bing', 'ia', 'partner', 'pro', 'prensa',
])

/** Otras formas de escribir el mismo origen en un link. */
const REF_ALIASES: Record<string, string> = {
  whatsapp: 'wa', instagram: 'ig', facebook: 'fb', linkedin: 'li', twitter: 'x', tiktok: 'tt', youtube: 'yt',
  // ChatGPT agrega solo `utm_source=chatgpt.com` a los links que recomienda.
  'chatgpt.com': 'ia', 'perplexity.ai': 'ia', perplexity: 'ia',
}

/** Sitios de los que puede llegar alguien sin `?ref=`: dominio (o cualquier subdominio) → origen. */
const HOST_REFS: [domain: string, ref: string][] = [
  ['chatgpt.com', 'ia'], ['chat.openai.com', 'ia'], ['perplexity.ai', 'ia'], ['claude.ai', 'ia'],
  ['gemini.google.com', 'ia'], ['copilot.microsoft.com', 'ia'],
  ['bing.com', 'bing'], ['instagram.com', 'ig'], ['facebook.com', 'fb'], ['whatsapp.com', 'wa'],
  ['tiktok.com', 'tt'], ['youtube.com', 'yt'], ['youtu.be', 'yt'], ['linkedin.com', 'li'], ['lnkd.in', 'li'],
  ['reddit.com', 'reddit'], ['t.co', 'x'], ['x.com', 'x'],
]

function randomId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  } catch { /* sin crypto: sigue abajo */ }
  const hex = Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function anonId(): string | null {
  try {
    let id = localStorage.getItem(ANON_KEY)
    if (!id || !UUID.test(id)) {
      id = randomId()
      localStorage.setItem(ANON_KEY, id)
    }
    return id
  } catch {
    return null
  }
}

/**
 * Identificador del dispositivo para prevenir abusos al canjear invitaciones (función necesaria).
 * Si la persona apagó la medición, usa uno aparte: así «apagar» nunca vuelve a crear el de medición.
 */
export function deviceId(): string | null {
  if (measurementAllowed()) return anonId()
  try {
    let id = localStorage.getItem('vara_device_id')
    if (!id || !UUID.test(id)) { id = randomId(); localStorage.setItem('vara_device_id', id) }
    return id
  } catch { return null }
}

/** Limpia las props: claves y valores cortos, sin nada que parezca un dato personal. */
export function cleanProps(props: FunnelProps = {}): FunnelProps {
  const out: FunnelProps = {}
  for (const [k, v] of Object.entries(props).slice(0, 10)) {
    if (!/^[a-z_]{1,30}$/.test(k)) continue
    if (typeof v === 'string') {
      if (v.includes('@') || /\d{6,}/.test(v)) continue
      out[k] = v.slice(0, 40)
    } else if (typeof v === 'number') {
      if (Number.isFinite(v)) out[k] = v
    } else if (typeof v === 'boolean' || v === null) {
      out[k] = v
    }
  }
  return out
}

/** Origen declarado en el link (`?ref=` o `?utm_source=`), si es uno conocido. */
export function refFromSearch(search: string): string | null {
  try {
    const q = new URLSearchParams(search)
    const raw = (q.get('ref') ?? q.get('utm_source') ?? '').toLowerCase().trim()
    const ref = Object.hasOwn(REF_ALIASES, raw) ? REF_ALIASES[raw] : raw
    return KNOWN_REFS.has(ref) ? ref : null
  } catch {
    return null
  }
}

/**
 * Origen según el sitio anterior. Se usa solo su dominio para elegir un valor de la lista:
 * ni la dirección ni el dominio se guardan. Un sitio que no está en la lista no se registra.
 */
export function refFromReferrer(referrer: string): string | null {
  try {
    const host = new URL(referrer).hostname.toLowerCase()
    const match = HOST_REFS.find(([d]) => host === d || host.endsWith(`.${d}`))
    if (match) return match[1]
    // El buscador, en cualquier país (google.com, google.com.ar). Mail, Docs y demás no son una búsqueda.
    return /^(www\.)?google\.(com|[a-z]{2})(\.[a-z]{2})?$/.test(host) ? 'google' : null
  } catch {
    return null
  }
}

export function trackFunnel(step: FunnelStep, props?: FunnelProps): void {
  if (typeof window === 'undefined') return
  if (!measurementAllowed()) return
  try {
    const anon = anonId()
    const supabase = tryCreateClient()
    if (!anon || !supabase) return
    void supabase.rpc('track_event', {
      p_anon: anon,
      p_name: step,
      p_env: clientAppEnv(),
      p_path: window.location.pathname.slice(0, 200),
      p_props: cleanProps(props),
    }).then(() => undefined, () => undefined)
  } catch { /* la medición nunca rompe el producto */ }
}

/** Una visita por navegador y por día: sirve para medir quién vuelve. */
export function trackDailyVisit(now: Date = new Date()): boolean {
  try {
    if (!measurementAllowed()) return false
    const day = now.toISOString().slice(0, 10)
    if (localStorage.getItem(LAST_VISIT_KEY) === day) return false
    localStorage.setItem(LAST_VISIT_KEY, day)
    // El link marcado manda; si no trae marca, cuenta el sitio del que viene.
    const ref = refFromSearch(window.location.search)
      ?? refFromReferrer(typeof document === 'undefined' ? '' : document.referrer)
    trackFunnel('visit', ref ? { ref } : {})
    return true
  } catch {
    return false
  }
}
