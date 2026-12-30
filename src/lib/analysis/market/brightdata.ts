/**
 * Cliente de Bright Data para el barrido de Zonaprop. SOLO servidor.
 *
 * Es asíncrono a propósito: un barrido tarda más de un minuto, así que se
 * separa en dos pasos (iniciar y recolectar) y no se hace nunca dentro de un
 * análisis de usuario. Los análisis leen del store, que es instantáneo.
 *
 * Protege el crédito: tope de registros por zona y por barrido. La clave sale
 * de `BRIGHTDATA_API_KEY` y nunca se incluye en errores ni en logs.
 */

import type { ZonapropRecord } from './zonaprop'
import { cabaBarrio } from '../caba'
import { isPlausiblePrice } from '../priceIntelligence'
import type { ListingCurrency } from '../types'
import type { ScrapedData } from '@/app/api/scrape-property/route'
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

const BASE = 'https://api.brightdata.com/datasets/v3'

/** Scraper "Zonaprop Argentina - Properties Listing" (collect by URL / discover by domain). */
export const ZONAPROP_DATASET_ID = 'gd_lfsbhfgo2bglgrecm6'

export const SWEEP_LIMITS = {
  maxPerZone: 500,
  maxTotal: 1000,
  defaultPerZone: 100,
} as const

export class BrightDataError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message)
    this.name = 'BrightDataError'
  }
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>

export interface BrightDataConfig {
  apiKey: string
  fetchImpl?: FetchLike
}

/**
 * Lectura individual por URL. Está apagada salvo que la variable valga `true`.
 * Tolera lo que suele pasar al cargarla a mano: espacios, saltos de línea, comillas y mayúsculas.
 * Cualquier otro valor (`false`, `1`, `yes`, una clave pegada por error) la deja apagada.
 */
export const isBrightDataLiveEnabled = () =>
  (process.env.VARA_BRIGHTDATA_LIVE_ENABLED ?? '').trim().replace(/^["']|["']$/g, '').trim().toLowerCase() === 'true'

export type BrightDataPlan = 'anonymous' | 'free' | 'plan'
export type ListingReadState = 'disabled' | 'cached' | 'starting' | 'running' | 'ready' | 'failed' | 'expired'

export interface BrightDataMappedListing {
  data: ScrapedData
  photos: string[]
  warnings: string[]
}

interface ListingJob { listingId: string; snapshotId: string; createdAt: number }
const MAX_JOB_ID_LENGTH = 600
const MAX_LISTING_URL_LENGTH = 400
interface Quota { day: string; dayCount: number; month: string; monthCount: number }
interface ListingCacheEntry { listing: BrightDataMappedListing; expiresAt: number }
export interface BrightDataQuotaIdentity { plan: BrightDataPlan; key: string }

export const LISTING_CACHE_TTL_MS = 24 * 60 * 60 * 1000

// El almacenamiento es en memoria por instancia serverless: se pierde al reiniciar
// y no coordina réplicas. El tope global y el propio límite de crédito de Bright Data
// son la defensa real; esto no reemplaza un contador persistente.
const listingCache = new Map<string, ListingCacheEntry>()
const listingQuota = new Map<string, Quota>()

export function resetBrightDataListingMemory(): void {
  listingCache.clear(); listingQuota.clear()
}

export function brightDataListingId(rawUrl: string): string {
  const url = new URL(rawUrl)
  return url.pathname.replace(/\/+$/, '').split('/').filter(Boolean).pop() ?? url.pathname
}

export function brightDataQuotaLimit(plan: BrightDataPlan): number {
  return plan === 'anonymous' ? 3 : plan === 'free' ? 20 : 100
}

/** Hash corto para visitantes sin sesión: nunca guardamos la IP en claro. */
export function brightDataAnonymousKey(ip: string): string {
  return `anon:${createHash('sha256').update(ip).digest('hex').slice(0, 24)}`
}

/** Sólo la IP: el user-agent se rota sin costo y reiniciaría el cupo. */
export function brightDataQuotaIdentity(user: { id: string } | null, ip: string): BrightDataQuotaIdentity {
  return user
    ? { plan: 'free', key: `user:${user.id}` }
    : { plan: 'anonymous', key: brightDataAnonymousKey(ip) }
}

export function canStartBrightDataListing(identity: BrightDataQuotaIdentity, now = new Date()): boolean {
  const { plan, key } = identity
  const day = now.toISOString().slice(0, 10)
  const month = now.toISOString().slice(0, 7)
  const old = listingQuota.get(key)
  const dayCount = old?.day === day ? old.dayCount : 0
  const monthCount = old?.month === month ? old.monthCount : 0
  const globalDailyLimit = Math.max(1, Number(process.env.VARA_BRIGHTDATA_GLOBAL_DAILY_LIMIT ?? 100) || 100)
  const globalMonthlyLimit = Math.max(1, Number(process.env.BRIGHTDATA_MONTHLY_GLOBAL_LIMIT ?? 1000) || 1000)
  const globalDaily = [...listingQuota.values()].reduce((n, q) => n + (q.day === day ? q.dayCount : 0), 0)
  const globalMonthly = [...listingQuota.values()].reduce((n, q) => n + (q.month === month ? q.monthCount : 0), 0)
  const personLimited = plan === 'anonymous'
    ? dayCount >= brightDataQuotaLimit(plan)
    : monthCount >= brightDataQuotaLimit(plan)
  if (personLimited || globalDaily >= globalDailyLimit || globalMonthly >= globalMonthlyLimit) return false
  listingQuota.set(key, { day, dayCount: dayCount + 1, month, monthCount: monthCount + 1 })
  return true
}

function numberValue(...values: unknown[]): number | undefined {
  const value = values.find(v => typeof v === 'number' || (typeof v === 'string' && v.trim()))
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? value : undefined
  if (typeof value !== 'string') return undefined
  const cleaned = value.replace(/[^\d.,]/g, '')
  if (!cleaned) return undefined
  const normalized = cleaned.includes('.') && cleaned.includes(',')
    ? cleaned.lastIndexOf('.') > cleaned.lastIndexOf(',') ? cleaned.replace(/,/g, '') : cleaned.replace(/\./g, '').replace(',', '.')
    : cleaned.replace(/[.,](?=\d{3}(?:\D|$))/g, '').replace(',', '.')
  const n = Number(normalized)
  return Number.isFinite(n) && n > 0 ? n : undefined
}

function textValue(...values: unknown[]): string | undefined {
  const value = values.find(v => typeof v === 'string' && v.trim())
  return typeof value === 'string' ? value.trim() : undefined
}

/** Evita retener teléfonos, emails y campos de vendedor que Bright Data pueda devolver. */
function redactContacts(value: string | undefined): string | undefined {
  return value?.replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, '[contacto omitido]')
    .replace(/(?:\+?\d[\d\s().-]{7,}\d)/g, '[teléfono omitido]')
    .slice(0, 6000)
}

function safeText(...values: unknown[]): string | undefined {
  return redactContacts(textValue(...values))
}

function textNumber(value: string): number | undefined { return numberValue(value) }

/** Mapea los nombres reales del dataset y valida superficies contra la descripción. */
export function mapBrightDataRecord(record: Record<string, unknown>): BrightDataMappedListing {
  const title = safeText(record.Title, record.title)
  const description = safeText(record.Description, record.description)
  const terrain = numberValue(record.Dimension_terreno)
  const property = numberValue(record.Dimension_propiedad)
  const sourceText = `${title ?? ''} ${description ?? ''}`
  const explicit = sourceText.match(/(?:casa|propiedad|vivienda)[^\d]{0,40}(\d[\d.,]*)\s*m[²2][^\d]{0,50}(?:sobre|en)\s+(?:un\s+)?lote[^\d]{0,20}(\d[\d.,]*)\s*m[²2]/i)
  const coveredM2 = explicit ? textNumber(explicit[1]) : property
  const lotM2 = explicit ? textNumber(explicit[2]) : terrain
  const warnings: string[] = []
  if (explicit || (terrain !== undefined && property !== undefined && terrain > property * 3)) {
    warnings.push('La superficie de terreno y propiedad podría estar invertida; revisá la descripción y confirmá los m².')
  }
  if (record.expenses !== undefined || record.Expenses !== undefined) {
    warnings.push('Las expensas provienen del aviso y quedan a confirmar; no son un dato verificado.')
  }
  const rawPhotos = [record.Imagenes, record.images, record.Images].flatMap(value => Array.isArray(value) ? value : typeof value === 'string' ? [value] : [])
  const photos = rawPhotos.filter((value): value is string => typeof value === 'string' && /^https?:\/\//.test(value)).slice(0, 12)
  // Zona es la región («GBA Norte»), Zona2 el partido (o el barrio, en CABA) y Zona3 el barrio o la subzona.
  const place = { city: safeText(record.Zona2), neighborhood: safeText(record.Zona3) }
  const barrio = cabaBarrio(place)
  const city = barrio ? 'Capital Federal' : place.city
  const neighborhood = barrio
    ? (cabaBarrio({ city, neighborhood: place.neighborhood }) ? place.neighborhood : barrio)
    : place.neighborhood ?? (place.city ? undefined : safeText(record.Zona))
  // «Consultar precio» llega como USD 1: no es un precio de venta, no se afirma.
  const rawPrice = numberValue(record.Precio, record.price)
  const rawCurrency = safeText(record.Currency, record.currency)
  const pricePlausible = rawPrice !== undefined && isPlausiblePrice(rawPrice, rawCurrency as ListingCurrency | undefined)
  if (rawPrice !== undefined && !pricePlausible) warnings.push('El aviso no informa un precio de venta claro (figura «consultar»); queda a confirmar.')
  return {
    data: {
      title, description, price: pricePlausible ? rawPrice : undefined, currency: pricePlausible ? rawCurrency : undefined,
      address: safeText(record.address, record.Address), city, neighborhood,
      propertyType: safeText(record.Tipo, record.type), totalM2: coveredM2, coveredM2, lotM2,
      rooms: numberValue(record.Ambientes, record.rooms), bedrooms: numberValue(record.Dormitorios, record.bedrooms),
      bathrooms: numberValue(record.Banos, record.Bathrooms), expenses: numberValue(record.expenses, record.Expenses),
      features: [safeText(record.Nueva_usada)].filter((v): v is string => !!v),
    }, photos, warnings,
  }
}

export function validListingUrl(rawUrl: string): URL {
  if (rawUrl.length > MAX_LISTING_URL_LENGTH) throw new BrightDataError('Solo se pueden leer links HTTPS de avisos de zonaprop.com.ar.')
  const url = new URL(rawUrl)
  if (
    url.protocol !== 'https:' ||
    !['zonaprop.com.ar', 'www.zonaprop.com.ar'].includes(url.hostname.toLowerCase()) ||
    url.username || url.password || url.port ||
    !/^\/propiedades\/.+-\d+\.html$/i.test(url.pathname)
  ) throw new BrightDataError('Solo se pueden leer links HTTPS de avisos de zonaprop.com.ar.')
  return url
}

export async function startBrightDataListing(cfg: BrightDataConfig, rawUrl: string, identity: BrightDataQuotaIdentity = { plan: 'anonymous', key: 'legacy:anonymous' }):
  Promise<{ state: ListingReadState; listingId: string; jobId?: string; data?: BrightDataMappedListing }> {
  if (!isBrightDataLiveEnabled()) return { state: 'disabled', listingId: brightDataListingId(rawUrl) }
  const url = validListingUrl(rawUrl)
  const listingId = brightDataListingId(url.toString())
  const cached = listingCache.get(listingId)
  if (cached && cached.expiresAt > Date.now()) return { state: 'cached', listingId, data: cached.listing }
  if (cached) listingCache.delete(listingId)
  if (!canStartBrightDataListing(identity)) throw new BrightDataError('Se alcanzó el tope de lecturas de Bright Data. Pegá el encabezado del aviso para seguir.', 429)
  const qs = new URLSearchParams({ dataset_id: ZONAPROP_DATASET_ID, include_errors: 'true' })
  const response = await call(cfg, `/trigger?${qs}`, { method: 'POST', body: JSON.stringify([{ url: url.toString() }]) })
  const body = await response.json() as { snapshot_id?: string }
  if (!body.snapshot_id || !/^sd_[A-Za-z0-9]+$/.test(body.snapshot_id)) throw new BrightDataError('Bright Data no devolvió un id de lectura.')
  const jobId = signListingJob(cfg.apiKey, { listingId, snapshotId: body.snapshot_id, createdAt: Date.now() })
  return { state: 'starting', listingId, jobId }
}

/**
 * El id del trabajo lleva el estado y va firmado con la clave de Bright Data (que sólo vive en el servidor):
 * cualquier instancia serverless puede consultarlo, y nadie puede inventar uno para leer otro snapshot.
 */
function signListingJob(secret: string, job: ListingJob): string {
  const payload = Buffer.from(JSON.stringify(job)).toString('base64url')
  const sig = createHmac('sha256', secret).update(payload).digest('base64url').slice(0, 22)
  return `bd.${payload}.${sig}`
}

function readListingJob(secret: string, jobId: string): ListingJob | null {
  if (typeof jobId !== 'string' || jobId.length > MAX_JOB_ID_LENGTH) return null
  const [prefix, payload, sig, extra] = jobId.split('.')
  if (prefix !== 'bd' || !payload || !sig || extra !== undefined) return null
  const expected = createHmac('sha256', secret).update(payload).digest('base64url').slice(0, 22)
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  try {
    const job = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Partial<ListingJob>
    if (typeof job.snapshotId !== 'string' || !/^sd_[A-Za-z0-9]+$/.test(job.snapshotId)) return null
    if (typeof job.listingId !== 'string' || typeof job.createdAt !== 'number') return null
    return { listingId: job.listingId, snapshotId: job.snapshotId, createdAt: job.createdAt }
  } catch { return null }
}

export async function brightDataListingStatus(cfg: BrightDataConfig, jobId: string): Promise<{ state: ListingReadState; progress?: SweepProgress; data?: BrightDataMappedListing }> {
  const job = readListingJob(cfg.apiKey, jobId)
  if (!job || Date.now() - job.createdAt > 10 * 60_000) return { state: 'expired' }
  // Ya leído en esta instancia: se sirve lo guardado y no se vuelve a llamar a Bright Data.
  const cached = listingCache.get(job.listingId)
  if (cached && cached.expiresAt > Date.now()) return { state: 'ready', data: cached.listing }
  const progress = await sweepProgress(cfg, job.snapshotId)
  if (progress.status === 'failed') return { state: 'failed', progress }
  if (progress.status !== 'ready') return { state: 'running', progress }
  const records = await downloadSweep(cfg, job.snapshotId)
  const raw = records.find(record => typeof record === 'object' && record !== null) as Record<string, unknown> | undefined
  if (!raw) return { state: 'failed', progress }
  const mapped = mapBrightDataRecord(raw)
  listingCache.set(job.listingId, { listing: mapped, expiresAt: Date.now() + LISTING_CACHE_TTL_MS })
  return { state: 'ready', progress, data: mapped }
}

export interface StartSweepInput {
  zoneUrls: string[]
  limitPerZone?: number
}

export function clampSweep(input: StartSweepInput): { zoneUrls: string[]; limitPerZone: number } {
  const zones = [...new Set(input.zoneUrls.map(u => u.trim()).filter(Boolean))]
  if (zones.length === 0) throw new BrightDataError('Falta al menos una zona para el barrido.')
  for (const z of zones) {
    if (!/^https:\/\/(www\.)?zonaprop\.com\.ar\//.test(z)) {
      throw new BrightDataError('Solo se pueden barrer links de zonaprop.com.ar.')
    }
  }
  const limit = Math.max(1, Math.min(SWEEP_LIMITS.maxPerZone, Math.floor(input.limitPerZone ?? SWEEP_LIMITS.defaultPerZone)))
  if (zones.length * limit > SWEEP_LIMITS.maxTotal) {
    throw new BrightDataError(`El barrido pasa el tope de ${SWEEP_LIMITS.maxTotal} registros: bajá zonas o límite.`)
  }
  return { zoneUrls: zones, limitPerZone: limit }
}

async function call(cfg: BrightDataConfig, path: string, init: RequestInit = {}): Promise<Response> {
  const f = cfg.fetchImpl ?? fetch
  const res = await f(`${BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${cfg.apiKey}`,
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
    cache: 'no-store',
  })
  if (!res.ok) {
    // Nunca se reenvía el cuerpo: puede reflejar la solicitud.
    throw new BrightDataError(`Bright Data respondió ${res.status}.`, res.status)
  }
  return res
}

/** Inicia el barrido y devuelve el id del snapshot. */
export async function startSweep(cfg: BrightDataConfig, input: StartSweepInput): Promise<{ snapshotId: string; zones: number; limitPerZone: number }> {
  const { zoneUrls, limitPerZone } = clampSweep(input)
  const qs = new URLSearchParams({
    dataset_id: ZONAPROP_DATASET_ID,
    include_errors: 'true',
    type: 'discover_new',
    discover_by: 'domain',
    limit_per_input: String(limitPerZone),
  })
  const res = await call(cfg, `/trigger?${qs}`, {
    method: 'POST',
    body: JSON.stringify(zoneUrls.map(url => ({ url }))),
  })
  const json = (await res.json()) as { snapshot_id?: string }
  if (!json.snapshot_id) throw new BrightDataError('Bright Data no devolvió un id de barrido.')
  return { snapshotId: json.snapshot_id, zones: zoneUrls.length, limitPerZone }
}

export type SweepProgress =
  | { status: 'running' | 'starting' | 'building' }
  | { status: 'ready'; records: number; errors: number }
  | { status: 'failed' }

export async function sweepProgress(cfg: BrightDataConfig, snapshotId: string): Promise<SweepProgress> {
  if (!/^sd_[A-Za-z0-9]+$/.test(snapshotId)) throw new BrightDataError('Id de barrido inválido.')
  const res = await call(cfg, `/progress/${snapshotId}`)
  const j = (await res.json()) as { status?: string; records?: number; errors?: number }
  if (j.status === 'ready') return { status: 'ready', records: j.records ?? 0, errors: j.errors ?? 0 }
  if (j.status === 'failed') return { status: 'failed' }
  return { status: j.status === 'starting' || j.status === 'building' ? j.status : 'running' }
}

export interface SweepSummary {
  id: string
  status: string
  createdAt: string
}

/** Barridos ya hechos del dataset de Zonaprop, del más nuevo al más viejo. */
export async function listSweeps(cfg: BrightDataConfig): Promise<SweepSummary[]> {
  const res = await call(cfg, `/snapshots?dataset_id=${ZONAPROP_DATASET_ID}`)
  const json = (await res.json()) as unknown
  const rows = Array.isArray(json) ? json : []
  return rows
    .filter((r): r is { id: string; status: string; created: string } =>
      !!r && typeof r.id === 'string' && /^sd_[A-Za-z0-9]+$/.test(r.id) && typeof r.created === 'string')
    .map(r => ({ id: r.id, status: String(r.status), createdAt: r.created }))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
}

export type CronDecision =
  | { action: 'start' }
  | { action: 'ingest'; snapshotId: string }
  | { action: 'wait'; snapshotId: string }
  | { action: 'idle' }

/**
 * Qué hace la corrida programada, sin guardar estado: el ingreso es idempotente
 * (upsert por aviso), así que alcanza mirar el último barrido.
 *  - sin barrido en los últimos `everyDays` días, o el último falló → iniciar uno;
 *  - el último está en curso → esperar;
 *  - el último está listo y tiene menos de 2 días → ingresarlo (repetirlo no duplica);
 *  - el último está listo y es más viejo → nada que hacer hasta que toque el próximo.
 */
export function decideCronAction(sweeps: SweepSummary[], now: Date, everyDays = 7): CronDecision {
  const latest = sweeps[0]
  const ageDays = latest ? (now.getTime() - Date.parse(latest.createdAt)) / 86_400_000 : Infinity
  if (!latest || !Number.isFinite(ageDays) || ageDays >= everyDays) return { action: 'start' }
  if (latest.status === 'failed') return { action: 'start' }
  if (latest.status !== 'ready') return { action: 'wait', snapshotId: latest.id }
  return ageDays < 2 ? { action: 'ingest', snapshotId: latest.id } : { action: 'idle' }
}

export async function downloadSweep(cfg: BrightDataConfig, snapshotId: string): Promise<ZonapropRecord[]> {
  if (!/^sd_[A-Za-z0-9]+$/.test(snapshotId)) throw new BrightDataError('Id de barrido inválido.')
  const res = await call(cfg, `/snapshot/${snapshotId}?format=json`)
  const data = (await res.json()) as unknown
  return Array.isArray(data) ? (data as ZonapropRecord[]) : []
}
