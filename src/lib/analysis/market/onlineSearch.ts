import { createHmac, timingSafeEqual } from 'node:crypto'
import { listingsWithin, type GeoPoint } from './nearby'
import { geocodeAddress } from './geocode'
import { downloadSweep, startSweep, sweepProgress, type BrightDataConfig, type SweepProgress } from './brightdata'
import { listingsFromZonaprop } from './zonaprop'
import type { ListingFacts, ListingCurrency, PropertyKind } from '../types'

export const ONLINE_RADIUS = { initialM: 5_000, expandedM: 10_000, maxM: 20_000 } as const
const JOB_TTL_MS = 10 * 60_000

export interface OnlineSearchSubject {
  id?: string
  country: string
  city?: string
  neighborhood?: string
  address?: string
  kind?: PropertyKind
  currency?: ListingCurrency
  coveredArea?: number
  bedrooms?: number
}

interface OnlineJob extends OnlineSearchSubject { snapshotId: string; center: GeoPoint; radiusM: number; createdAt: number }

const slug = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70)

export function zonapropSearchUrl(subject: OnlineSearchSubject): string {
  const place = slug(subject.neighborhood || subject.city || 'capital-federal') || 'capital-federal'
  const kind = subject.kind === 'house' ? 'casas' : subject.kind === 'apartment' ? 'departamentos' : 'inmuebles'
  return `https://www.zonaprop.com.ar/${kind}-venta-${place}.html`
}

function signJob(secret: string, job: OnlineJob): string {
  const payload = Buffer.from(JSON.stringify(job)).toString('base64url')
  const sig = createHmac('sha256', secret).update(payload).digest('base64url').slice(0, 22)
  return `oc.${payload}.${sig}`
}

function readJob(secret: string, token: string): OnlineJob | null {
  if (typeof token !== 'string' || token.length > 2500) return null
  const [prefix, payload, sig, extra] = token.split('.')
  if (prefix !== 'oc' || !payload || !sig || extra !== undefined) return null
  const expected = createHmac('sha256', secret).update(payload).digest('base64url').slice(0, 22)
  const a = Buffer.from(sig); const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  try {
    const job = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as OnlineJob
    if (!/^sd_[A-Za-z0-9]+$/.test(job.snapshotId) || !Number.isFinite(job.createdAt)) return null
    if (!Number.isFinite(job.center?.lat) || !Number.isFinite(job.center?.lng)) return null
    return job
  } catch { return null }
}

function subjectText(subject: OnlineSearchSubject): string {
  return [subject.address, subject.neighborhood, subject.city, subject.country === 'AR' ? 'Argentina' : subject.country]
    .filter(Boolean).join(', ')
}

export async function startOnlineSearch(cfg: BrightDataConfig, secret: string, subject: OnlineSearchSubject, radiusM: number, zoneUrls?: string[]) {
  if (subject.country !== 'AR') throw new Error('La búsqueda online está disponible por ahora para propiedades de Argentina.')
  const radius = Math.min(ONLINE_RADIUS.maxM, Math.max(ONLINE_RADIUS.initialM, Math.round(radiusM)))
  const center = await geocodeAddress(subjectText(subject), 'AR')
  if (!center) throw new Error('No pude ubicar la propiedad con precisión para buscar en un radio de 5 km.')
  const started = await startSweep(cfg, { zoneUrls: zoneUrls?.length ? zoneUrls : [zonapropSearchUrl(subject)], limitPerZone: 100 })
  return { state: 'starting' as const, jobId: signJob(secret, { ...subject, center, radiusM: radius, snapshotId: started.snapshotId, createdAt: Date.now() }) }
}

export async function onlineSearchStatus(cfg: BrightDataConfig, secret: string, token: string): Promise<{
  state: 'running' | 'ready' | 'failed' | 'expired'; progress?: SweepProgress; listings?: ListingFacts[]; radiusM?: number; totalWithLocation?: number
}> {
  const job = readJob(secret, token)
  if (!job || Date.now() - job.createdAt > JOB_TTL_MS) return { state: 'expired' }
  const progress = await sweepProgress(cfg, job.snapshotId)
  if (progress.status === 'failed') return { state: 'failed', progress }
  if (progress.status !== 'ready') return { state: 'running', progress }
  const records = await downloadSweep(cfg, job.snapshotId)
  const listings = listingsFromZonaprop(records).filter(l => l.id !== job.id)
  const withLocation = listings.filter(l => typeof l.lat === 'number' && typeof l.lng === 'number')
  const nearby = listingsWithin(withLocation, job.center, job.radiusM, {
    kind: job.kind, currency: job.currency ?? 'USD', coveredArea: job.coveredArea, areaTolerancePct: job.coveredArea ? 0.3 : undefined,
    minBedrooms: job.bedrooms, excludeId: job.id,
  })
  return {
    state: 'ready', progress, radiusM: job.radiusM, totalWithLocation: withLocation.length,
    listings: nearby.slice(0, 50).map(({ listing }) => ({ ...listing, lat: undefined, lng: undefined })),
  }
}
