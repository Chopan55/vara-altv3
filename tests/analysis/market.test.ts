import { afterEach, describe, it, expect, vi } from 'vitest'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  BrightDataError, clampSweep, downloadSweep, startSweep, sweepProgress, SWEEP_LIMITS, ZONAPROP_DATASET_ID,
  brightDataAnonymousKey, isBrightDataLiveEnabled, brightDataListingStatus, brightDataQuotaIdentity, canStartBrightDataListing,
  mapBrightDataRecord, resetBrightDataListingMemory, startBrightDataListing,
} from '@/lib/analysis/market/brightdata'
import { createFileStore, matchesZone, mergeListing } from '@/lib/analysis/market/store'
import { listingFromZonaprop, listingsFromZonaprop, parseZonapropDate } from '@/lib/analysis/market/zonaprop'
import { detectCommunity } from '@/lib/analysis/normalize'
import { analyzeProperty } from '@/lib/analysis/run'
import { NOW, scrape } from './fixtures'

/** Registro SINTÉTICO con la forma real que devuelve el scraper (valores inventados). */
const rec = (over: Record<string, unknown> = {}) => ({
  url: 'https://www.zonaprop.com.ar/propiedades/clasificado/veclcain-casa-en-venta-en-comunidad-test-90000001.html',
  Title: 'Casa en Venta en Comunidad Test Cc, Pilar, G. B. a. Zona Norte',
  Precio: 500000, Currency: 'USD', Fecha_de_publicacion: '10/15/26',
  Dimension_terreno: '1000', Dimension_propiedad: '300',
  Ambientes: 6, Banos: 3, Dormitorios: 4, Tipo: 'Casa', Nueva_usada: '12 años',
  Operacion: 'venta', Zona: 'GBA Norte', Zona2: 'Pilar', Zona3: 'Barrio Test',
  latitude: -34.43, longitude: -58.87, address: 'Comunidad Test 0, Barrio Test, Pilar',
  expenses: 900000, estatus: 'online', posting_id: '90000001',
  Phone1: '+54 11 5555-0000', Phone2: '+54 11 5555-0001', Seller_name: 'Inmobiliaria Test',
  Seller_ID: '123', Seller_url: 'https://www.zonaprop.com.ar/inmobiliarias/test',
  Imagenes: ['https://imgar.zonapropcdn.com/avisos/1/00/00/foto-aaaaaaaa.jpg'],
  ...over,
})

describe('registro de Zonaprop → ListingFacts', () => {
  it('mapea los campos que sirven para comparar', () => {
    const l = listingFromZonaprop(rec(), NOW)!
    expect(l).toMatchObject({
      id: 'zp-90000001', source: 'Zonaprop', city: 'Pilar', neighborhood: 'Barrio Test', kind: 'house',
      price: 500000, currency: 'USD', priceProvenance: 'ASKING_PRICE', bedrooms: 4, bathrooms: 3,
      coveredArea: 300, landArea: 1000, ageYears: 12, expenses: 900000, status: 'active',
    })
    expect(l.lat).toBeCloseTo(-34.43)
  })

  it('nunca incluye teléfonos ni datos del vendedor', () => {
    const json = JSON.stringify(listingFromZonaprop(rec(), NOW))
    expect(json).not.toMatch(/5555|Inmobiliaria Test|Seller|Phone|inmobiliarias\/test/i)
  })

  it('si el título o la dirección traen un mail o un teléfono, se tapan antes de guardar', () => {
    const l = listingFromZonaprop(rec({ Title: 'Casa en Pilar, llamar al +54 11 5555-1234 o a juan@mail.com', address: 'Calle 1, tel 011 4444 5555' }), NOW)!
    expect(JSON.stringify(l)).not.toMatch(/5555|4444|juan@/)
    expect(l.title).toContain('[contacto omitido]')
  })

  it('un 0 en baños o dormitorios es dato ausente, no un cero', () => {
    const l = listingFromZonaprop(rec({ Banos: 0, Dormitorios: 0 }), NOW)!
    expect(l.bathrooms).toBeUndefined()
    expect(l.bedrooms).toBeUndefined()
  })

  it('la fecha del portal se usa como última actualización, no como publicación', () => {
    const l = listingFromZonaprop(rec(), NOW)!
    expect(l.lastUpdatedAt).toBe('2026-10-15T00:00:00.000Z')
    expect(l.publishedAt).toBeUndefined()
    expect(parseZonapropDate('13/45/26')).toBeUndefined()
    expect(parseZonapropDate('basura')).toBeUndefined()
  })

  it('"En construcción" no inventa antigüedad y "A estrenar" es nueva', () => {
    expect(listingFromZonaprop(rec({ Nueva_usada: 'En construcción' }), NOW)!.ageYears).toBeUndefined()
    const n = listingFromZonaprop(rec({ Nueva_usada: 'A estrenar' }), NOW)!
    expect(n.ageYears).toBe(0)
    expect(n.condition).toBe('new')
  })

  it('"consultar precio" cargado como USD 1 no es un precio de venta', () => {
    const l = listingFromZonaprop(rec({ Precio: 1 }), NOW)!
    expect(l.price).toBeUndefined()
    expect(l.priceProvenance).toBe('UNKNOWN')
  })

  it('un rango absurdo (precio de USD 1 más uno de USD 2 millones) no se convierte en referencia', async () => {
    const bad = [1, 475000, 1980000].map((price, i) => ({
      ...listingFromZonaprop(rec({
        posting_id: `9200000${i}`, url: `https://www.zonaprop.com.ar/propiedades/clasificado/t-9200000${i}.html`,
        Title: `Residencia ${['uno', 'dos', 'tres'][i]} distinta ${['norte', 'sur', 'este'][i]}`,
        Imagenes: [`https://img.test/b/foto-${i}-yyyyyyyy.jpg`],
      }), NOW)!,
      price, currency: 'USD' as const, priceProvenance: 'ASKING_PRICE' as const,
    }))
    const a = await analyzeProperty({
      scrape: scrape({ price: 650000, title: 'Casa 4 dormitorios en Comunidad Test Cc' }),
      providers: [{ name: 'x', fetch: async () => bad }], now: NOW,
    })
    expect(a.pricePositioning.position).not.toBe('WITHIN')
    const band = a.pricePositioning.comparableListingRange
    if (band) expect(band.low).toBeGreaterThan(1000)
  })

  it('sin moneda reconocida no hay precio comparable', () => {
    const l = listingFromZonaprop(rec({ Currency: 'EUR' }), NOW)!
    expect(l.price).toBeUndefined()
    expect(l.priceProvenance).toBe('UNKNOWN')
  })

  it('descarta registros que no son de Zonaprop', () => {
    expect(listingFromZonaprop(rec({ url: 'https://evil.test/x' }), NOW)).toBeNull()
    expect(listingsFromZonaprop([rec(), rec({ url: 'javascript:alert(1)' })], NOW)).toHaveLength(1)
  })

  it('detecta la comunidad en los títulos reales de Zonaprop', () => {
    expect(detectCommunity('Casa en Venta en Mayling Cc, Pilar, G. B. a. Zona Norte')).toBe('Mayling')
    expect(detectCommunity('Casa en Venta Highland Park Cc, Pilar')).toBe('Highland Park')
    expect(detectCommunity('Casa en Venta - Mayling Club de Campo - Hirusta Propiedades')).toBe('Mayling')
    expect(detectCommunity('Casa en Club de Campo Pueyrredon')).toBe('Pueyrredon')
    expect(detectCommunity('Casa en Estancias Del Pilar en el barrio La Paz')).toBeUndefined()
  })
})

describe('store: primera vez vista y cambios de precio', () => {
  const a = listingFromZonaprop(rec(), NOW)!

  it('un aviso nuevo guarda cuándo lo vimos por primera vez', () => {
    const { stored, priceChanged } = mergeListing(undefined, a, NOW)
    expect(stored.firstSeenAt).toBe(NOW.toISOString())
    expect(priceChanged).toBe(false)
  })

  it('si el precio cambia entre barridos, queda registrado y es la actividad más reciente', () => {
    const t1 = new Date('2026-10-22T12:00:00Z')
    const first = mergeListing(undefined, a, NOW).stored
    const { stored, priceChanged } = mergeListing(first, { ...a, price: 470000 }, t1)
    expect(priceChanged).toBe(true)
    expect(stored.firstSeenAt).toBe(NOW.toISOString())
    expect(stored.facts.priceChangedAt).toBe(t1.toISOString())
    expect(stored.priceHistory.map(p => p.price)).toEqual([500000, 470000])
  })

  it('un precio igual no genera cambio', () => {
    const first = mergeListing(undefined, a, NOW).stored
    expect(mergeListing(first, a, new Date('2026-10-22T12:00:00Z')).priceChanged).toBe(false)
  })

  it('persiste en archivo, consulta por zona y no duplica en el segundo barrido', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'vara-market-'))
    try {
      const store = createFileStore(dir)
      const other = listingFromZonaprop(rec({ posting_id: '90000002', url: 'https://www.zonaprop.com.ar/propiedades/clasificado/x-90000002.html', Zona2: 'Escobar', Zona3: 'Otro' }), NOW)!
      expect(await store.upsert([a, other], NOW)).toEqual({ added: 2, updated: 0, priceChanges: 0 })
      expect(await store.upsert([a, other], new Date('2026-10-22T00:00:00Z'))).toEqual({ added: 0, updated: 2, priceChanges: 0 })

      const pilar = await store.query({ city: 'pilar' })
      expect(pilar.map(l => l.id)).toEqual(['zp-90000001'])
      expect(await store.query({})).toEqual([])
      expect((await store.stats()).total).toBe(2)
      expect(matchesZone(a, { neighborhood: 'BARRIO TEST' })).toBe(true)
    } finally {
      await fs.rm(dir, { recursive: true, force: true })
    }
  })
})

describe('cliente de Bright Data: protege el crédito y la clave', () => {
  const KEY = 'clave-de-prueba-123456'
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
  const anon = (key: string) => ({ plan: 'anonymous' as const, key })

  it('arma el pedido de descubrimiento con tope por zona', async () => {
    const calls: { url: string; body?: string }[] = []
    const fetchImpl = async (url: string, init?: RequestInit) => {
      calls.push({ url, body: init?.body as string })
      return json({ snapshot_id: 'sd_abc123' })
    }
    const r = await startSweep({ apiKey: KEY, fetchImpl }, {
      zoneUrls: ['https://www.zonaprop.com.ar/casas-venta-pilar.html'], limitPerZone: 50,
    })
    expect(r).toEqual({ snapshotId: 'sd_abc123', zones: 1, limitPerZone: 50 })
    expect(calls[0].url).toContain(`dataset_id=${ZONAPROP_DATASET_ID}`)
    expect(calls[0].url).toContain('discover_by=domain')
    expect(calls[0].url).toContain('limit_per_input=50')
    expect(JSON.parse(calls[0].body!)).toEqual([{ url: 'https://www.zonaprop.com.ar/casas-venta-pilar.html' }])
  })

  it('los topes impiden gastar de más', () => {
    const z = 'https://www.zonaprop.com.ar/casas-venta-pilar.html'
    expect(clampSweep({ zoneUrls: [z], limitPerZone: 99999 }).limitPerZone).toBe(SWEEP_LIMITS.maxPerZone)
    expect(() => clampSweep({ zoneUrls: [] })).toThrow(BrightDataError)
    expect(() => clampSweep({ zoneUrls: ['https://otro-sitio.test/x'] })).toThrow(/zonaprop/)
    const many = Array.from({ length: 5 }, (_, i) => `https://www.zonaprop.com.ar/zona-${i}.html`)
    expect(() => clampSweep({ zoneUrls: many, limitPerZone: 300 })).toThrow(/tope/)
  })

  it('consulta el progreso y descarga solo con ids válidos', async () => {
    const fetchImpl = async (url: string) =>
      url.includes('/progress/') ? json({ status: 'ready', records: 5, errors: 0 }) : json([{ url: 'x' }])
    const cfg = { apiKey: KEY, fetchImpl }
    expect(await sweepProgress(cfg, 'sd_abc123')).toEqual({ status: 'ready', records: 5, errors: 0 })
    expect(await downloadSweep(cfg, 'sd_abc123')).toHaveLength(1)
    await expect(sweepProgress(cfg, '../../etc/passwd')).rejects.toThrow(/inválido/)
  })

  it('un error de la API no filtra la clave ni el cuerpo de la respuesta', async () => {
    const fetchImpl = async () => new Response(`error con ${KEY}`, { status: 401 })
    const err = await startSweep({ apiKey: KEY, fetchImpl }, { zoneUrls: ['https://www.zonaprop.com.ar/a.html'] }).catch(e => e)
    expect(err).toBeInstanceOf(BrightDataError)
    expect(String(err.message)).not.toContain(KEY)
    expect(err.status).toBe(401)
  })

  afterEach(() => {
    delete process.env.VARA_BRIGHTDATA_LIVE_ENABLED
    delete process.env.VARA_BRIGHTDATA_GLOBAL_DAILY_LIMIT
    resetBrightDataListingMemory()
  })

  it('valida superficies contra la descripción y omite teléfonos', () => {
    const mapped = mapBrightDataRecord({
      Title: 'Casa en Pilar', Description: 'Casa de 160 m2 sobre lote de 1.789 m2. Tel +54 11 5555-0000',
      Dimension_terreno: '160', Dimension_propiedad: '1789', Precio: 500000, Currency: 'USD',
      Imagenes: ['https://img.test/foto.jpg'], Phone1: '+54 11 5555-0000', Seller_name: 'Inmobiliaria',
      expenses: 950000,
    })
    expect(mapped.data.coveredM2).toBe(160)
    expect(mapped.data.lotM2).toBe(1789)
    expect(mapped.warnings.join(' ')).toMatch(/invertida|expensas/i)
    expect(JSON.stringify(mapped)).not.toMatch(/5555|Inmobiliaria/i)
  })

  it('redacta contactos en todos los campos de texto que conserva', () => {
    const mapped = mapBrightDataRecord({
      Title: 'Casa +54 11 5555-0000', Description: 'mail@test.com', Currency: 'USD mail2@test.com',
      address: 'Calle +54 11 4444-1111', Zona: 'Norte mail3@test.com', Tipo: 'Casa +54 11 3333-2222',
      Nueva_usada: 'A estrenar mail4@test.com',
    })
    const json = JSON.stringify(mapped.data)
    expect(json).not.toMatch(/5555|4444|3333|test\.com/i)
    expect(json).toMatch(/contacto omitido|teléfono omitido/)
  })

  it('no llama a Bright Data cuando el interruptor está apagado', async () => {
    const fetchImpl = async () => { throw new Error('no debería llamar') }
    const result = await startBrightDataListing({ apiKey: KEY, fetchImpl }, 'https://www.zonaprop.com.ar/propiedades/aviso-1.html')
    expect(result.state).toBe('disabled')
  })

  it('deriva la identidad en servidor: sesión es free y visitante usa hash sin IP', () => {
    expect(brightDataQuotaIdentity({ id: 'user-123' }, '203.0.113.9')).toEqual({ plan: 'free', key: 'user:user-123' })
    const anonymous = brightDataQuotaIdentity(null, '203.0.113.9')
    expect(anonymous.plan).toBe('anonymous')
    expect(anonymous.key).toBe(brightDataAnonymousKey('203.0.113.9'))
    expect(anonymous.key).not.toContain('203.0.113.9')
  })

  it('ignora cualquier plan enviado por el navegador: la sesión verificada sigue siendo free', () => {
    // La ruta no recibe body.plan para resolver la cuota; solo usa la sesión verificada.
    // Rotar el user-agent ya no crea otra identidad: la clave depende sólo de la IP.
    expect(brightDataQuotaIdentity(null, '198.51.100.4').key).toBe(brightDataQuotaIdentity(null, '198.51.100.4').key)
    expect(brightDataQuotaIdentity({ id: 'user-123' }, '198.51.100.4')).toMatchObject({ plan: 'free' })
  })

  it('el interruptor tolera espacios, comillas y mayúsculas, pero cualquier otro valor lo deja apagado', () => {
    const prev = process.env.VARA_BRIGHTDATA_LIVE_ENABLED
    try {
      for (const on of ['true', ' true ', 'true\n', '"true"', "'true'", 'TRUE', 'True']) {
        process.env.VARA_BRIGHTDATA_LIVE_ENABLED = on
        expect(isBrightDataLiveEnabled(), JSON.stringify(on)).toBe(true)
      }
      for (const off of ['', 'false', '1', 'yes', 'truee', 'bd_abc123secret']) {
        process.env.VARA_BRIGHTDATA_LIVE_ENABLED = off
        expect(isBrightDataLiveEnabled(), JSON.stringify(off)).toBe(false)
      }
      delete process.env.VARA_BRIGHTDATA_LIVE_ENABLED
      expect(isBrightDataLiveEnabled()).toBe(false)
    } finally {
      if (prev === undefined) delete process.env.VARA_BRIGHTDATA_LIVE_ENABLED
      else process.env.VARA_BRIGHTDATA_LIVE_ENABLED = prev
    }
  })

  it('el id del trabajo funciona en cualquier instancia (sin memoria), y uno inventado o alterado se rechaza', async () => {
    process.env.VARA_BRIGHTDATA_LIVE_ENABLED = 'true'
    resetBrightDataListingMemory()
    const rows = [{ url: 'https://www.zonaprop.com.ar/propiedades/clasificado/veclcain-casa-58971124.html', title: 'Casa', price: 100000, currency: 'USD' }]
    const fetchImpl = async (input: RequestInfo | URL) => {
      const u = String(input)
      if (u.includes('/trigger')) return json({ snapshot_id: 'sd_abc123' })
      if (u.includes('/progress/')) return json({ status: 'ready', records: 1, errors: 0 })
      return json(rows)
    }
    const started = await startBrightDataListing({ apiKey: KEY, fetchImpl }, 'https://www.zonaprop.com.ar/propiedades/clasificado/veclcain-casa-58971124.html')
    // «Otra instancia»: se borra toda la memoria local y el id igual se resuelve.
    resetBrightDataListingMemory()
    expect((await brightDataListingStatus({ apiKey: KEY, fetchImpl }, started.jobId!)).state).toBe('ready')
    // Se puede consultar de nuevo sin perder el trabajo y sin volver a llamar a Bright Data.
    const again: string[] = []
    const countingFetch = async (input: RequestInfo | URL) => { again.push(String(input)); return fetchImpl(input) }
    expect((await brightDataListingStatus({ apiKey: KEY, fetchImpl: countingFetch }, started.jobId!)).state).toBe('ready')
    expect(again).toEqual([])
    // La URL del aviso no viaja dentro del id, y los ids/URLs enormes se rechazan.
    expect(Buffer.from(started.jobId!.split('.')[1], 'base64url').toString('utf8')).not.toContain('zonaprop')
    expect((await brightDataListingStatus({ apiKey: KEY, fetchImpl }, `bd.${'a'.repeat(5000)}.x`)).state).toBe('expired')
    await expect(startBrightDataListing({ apiKey: KEY, fetchImpl }, `https://www.zonaprop.com.ar/propiedades/${'a'.repeat(500)}-1.html`)).rejects.toThrow()
    // Alterado, firmado con otra clave o inventado: expirado, sin llamar a Bright Data.
    const calls: string[] = []
    const spy = async (input: RequestInfo | URL) => { calls.push(String(input)); return json({}) }
    const [prefix, payload, sig] = started.jobId!.split('.')
    for (const bad of [`${prefix}.${payload}.${sig.slice(0, -1)}${sig.endsWith('x') ? 'y' : 'x'}`, `${prefix}.${Buffer.from('{"snapshotId":"sd_otro"}').toString('base64url')}.${sig}`, 'bd_abc123', 'x', '']) {
      expect((await brightDataListingStatus({ apiKey: KEY, fetchImpl: spy }, bad)).state, bad).toBe('expired')
    }
    expect((await brightDataListingStatus({ apiKey: 'otra-clave', fetchImpl: spy }, started.jobId!)).state).toBe('expired')
    expect(calls).toEqual([])
  })

  it('la ruta no lee plan ni user-agent del navegador para el cupo', async () => {
    const { readFileSync } = await import('node:fs')
    const route = readFileSync('src/app/api/brightdata/zonaprop/route.ts', 'utf8')
    expect(route).not.toMatch(/body\.plan/)
    expect(route).not.toContain("get('user-agent')")
    expect(route).toContain('serverSessionUser()')
    expect(route).toContain("brightDataQuotaIdentity(user ? { id: user.id } : null, ip)")
  })

  it('acepta únicamente URLs HTTPS de avisos de zonaprop con id numérico', async () => {
    process.env.VARA_BRIGHTDATA_LIVE_ENABLED = 'true'
    const fetchImpl = async () => json({ snapshot_id: 'sd_url123' })
    const cfg = { apiKey: KEY, fetchImpl }
    for (const url of [
      'https://evil.zonaprop.com.ar/propiedades/aviso-1.html',
      'https://zonaprop.com.ar.evil.com/propiedades/aviso-1.html',
      'http://zonaprop.com.ar/propiedades/aviso-1.html',
      'https://zonaprop.com.ar/buscar/aviso-1.html',
    ]) {
      await expect(startBrightDataListing(cfg, url, anon('url-test'))).rejects.toThrow(/HTTPS|avisos/i)
    }
    await expect(startBrightDataListing(cfg, 'https://www.zonaprop.com.ar/propiedades/aviso-1.html', anon('url-test'))).resolves.toMatchObject({ state: 'starting' })
  })

  it('inicia por URL, sondea progreso y reutiliza el caché sin otro trigger', async () => {
    process.env.VARA_BRIGHTDATA_LIVE_ENABLED = 'true'
    const calls: string[] = []
    const fetchImpl = async (url: string, init?: RequestInit) => {
      calls.push(`${init?.method ?? 'GET'} ${url}`)
      if (url.includes('/trigger?')) return json({ snapshot_id: 'sd_url123' })
      if (url.includes('/progress/')) return json({ status: 'ready', records: 1, errors: 0 })
      return json([{ Title: 'Casa', Description: 'Casa de 160 m2 sobre lote de 1.789 m2', Dimension_terreno: 160, Dimension_propiedad: 1789, Precio: 1, Currency: 'USD' }])
    }
    const started = await startBrightDataListing({ apiKey: KEY, fetchImpl }, 'https://www.zonaprop.com.ar/propiedades/aviso-1.html', anon('cache-test'))
    expect(started.state).toBe('starting')
    const status = await brightDataListingStatus({ apiKey: KEY, fetchImpl }, started.jobId!)
    expect(status.state).toBe('ready')
    expect(status.data?.data.coveredM2).toBe(160)
    expect(status.data?.data.price).toBeUndefined()
    expect(status.data?.data.currency).toBeUndefined()
    expect(status.data?.warnings.join(' ')).toMatch(/consultar/)
    const cached = await startBrightDataListing({ apiKey: KEY, fetchImpl }, 'https://www.zonaprop.com.ar/propiedades/aviso-1.html', anon('cache-test'))
    expect(cached.state).toBe('cached')
    expect(calls.filter(c => c.includes('/trigger?'))).toHaveLength(1)
  })

  it('expira el caché de avisos después de 24 horas', async () => {
    process.env.VARA_BRIGHTDATA_LIVE_ENABLED = 'true'
    vi.useFakeTimers()
    const fetchImpl = async (url: string) => {
      if (url.includes('/trigger?')) return json({ snapshot_id: `sd_${Date.now()}` })
      if (url.includes('/progress/')) return json({ status: 'ready', records: 1, errors: 0 })
      return json([{ Title: 'Casa', Precio: 1 }])
    }
    const cfg = { apiKey: KEY, fetchImpl }
    const first = await startBrightDataListing(cfg, 'https://zonaprop.com.ar/propiedades/aviso-24.html', anon('expiry-test'))
    await brightDataListingStatus(cfg, first.jobId!)
    expect((await startBrightDataListing(cfg, 'https://zonaprop.com.ar/propiedades/aviso-24.html', anon('expiry-test'))).state).toBe('cached')
    vi.advanceTimersByTime(24 * 60 * 60 * 1000)
    expect((await startBrightDataListing(cfg, 'https://zonaprop.com.ar/propiedades/aviso-24.html', anon('expiry-test'))).state).toBe('starting')
    vi.useRealTimers()
  })

  it('aplica topes por persona y tope diario global', async () => {
    process.env.VARA_BRIGHTDATA_LIVE_ENABLED = 'true'
    process.env.VARA_BRIGHTDATA_GLOBAL_DAILY_LIMIT = '1'
    const fetchImpl = async (url: string) => url.includes('/trigger?') ? json({ snapshot_id: 'sd_quota1' }) : json({})
    await startBrightDataListing({ apiKey: KEY, fetchImpl }, 'https://www.zonaprop.com.ar/propiedades/a-1.html', anon('person-a'))
    await expect(startBrightDataListing({ apiKey: KEY, fetchImpl }, 'https://www.zonaprop.com.ar/propiedades/b-2.html', anon('person-b'))).rejects.toThrow(/tope/i)
  })

  it('no comparte el cupo mensual entre personas y respeta el global mensual', () => {
    const now = new Date('2026-11-28T12:00:00Z')
    process.env.BRIGHTDATA_MONTHLY_GLOBAL_LIMIT = '100'
    for (let i = 0; i < 20; i++) expect(canStartBrightDataListing({ plan: 'free', key: 'user-a' }, now)).toBe(true)
    expect(canStartBrightDataListing({ plan: 'free', key: 'user-a' }, now)).toBe(false)
    expect(canStartBrightDataListing({ plan: 'free', key: 'user-b' }, now)).toBe(true)
    resetBrightDataListingMemory()
    process.env.BRIGHTDATA_MONTHLY_GLOBAL_LIMIT = '2'
    expect(canStartBrightDataListing({ plan: 'free', key: 'user-a' }, now)).toBe(true)
    expect(canStartBrightDataListing({ plan: 'free', key: 'user-b' }, now)).toBe(true)
    expect(canStartBrightDataListing({ plan: 'free', key: 'user-c' }, now)).toBe(false)
  })
})

describe('endpoint público de mercado: tope de uso y datos mínimos', () => {
  it('no entrega coordenadas y corta cuando una IP pasa el tope', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'vara-market-route-'))
    process.env.MARKET_DATA_DIR = dir
    delete process.env.SUPABASE_SECRET_KEY
    delete process.env.SUPABASE_SERVICE_ROLE_KEY
    try {
      await createFileStore(dir).upsert([listingFromZonaprop(rec(), NOW)!], NOW)
      const { GET } = await import('@/app/api/v3/market/route')
      const call = (ip: string) => GET(new Request('http://localhost/api/v3/market?city=Pilar', { headers: { 'x-forwarded-for': ip } }))

      const first = await call('10.0.0.1')
      const body = (await first.json()) as { listings: Record<string, unknown>[] }
      expect(first.status).toBe(200)
      expect(body.listings).toHaveLength(1)
      expect(body.listings[0]).not.toHaveProperty('lat')
      expect(body.listings[0]).not.toHaveProperty('lng')
      expect(JSON.stringify(body)).not.toMatch(/5555|Seller|Phone/i)

      for (let i = 1; i < 40; i++) await call('10.0.0.1')
      const blocked = await call('10.0.0.1')
      expect(blocked.status).toBe(429)
      expect(blocked.headers.get('Retry-After')).toBeTruthy()

      // Otra dirección no se ve afectada.
      expect((await call('10.0.0.2')).status).toBe(200)
    } finally {
      await fs.rm(dir, { recursive: true, force: true })
    }
  })
})

describe('de punta a punta con avisos de mercado', () => {
  it('los avisos barridos alimentan el análisis y el precio sale con confianza', async () => {
    const market = [480000, 495000, 505000, 515000, 520000, 530000].map((price, i) =>
      listingFromZonaprop(rec({
        posting_id: `9100000${i}`, url: `https://www.zonaprop.com.ar/propiedades/clasificado/t-9100000${i}.html`,
        Title: `Residencia ${['alfa', 'beta', 'gamma', 'delta', 'epsilon', 'zeta'][i]} luminosa ${['norte', 'sur', 'este', 'oeste', 'centro', 'fondo'][i]}`,
        Precio: price, Dimension_propiedad: String(285 + i * 6), Dimension_terreno: String(950 + i * 40),
        Imagenes: [`https://img.test/a/foto-${i}-xxxxxxxx.jpg`],
      }), NOW)!,
    )
    const a = await analyzeProperty({
      scrape: scrape({ price: 540000, coveredM2: 300, neighborhood: 'Barrio Test', city: 'Pilar', title: 'Casa 4 dormitorios en Comunidad Test Cc' }),
      providers: [{ name: 'Avisos de Zonaprop', fetch: async () => market }],
      now: NOW,
    })
    expect(a.comparableEvidence.strongMatches).toBeGreaterThanOrEqual(5)
    expect(a.pricePositioning.confidence).not.toBe('INSUFFICIENT')
    expect(a.pricePositioning.comparableListingRange?.basis).toBe('ASKING_PRICE')
    expect(JSON.stringify(a)).not.toMatch(/5555|Seller|Phone/i)
  })
})
