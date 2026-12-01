/**
 * Guion del video de aviso: una frase corta por foto, armada SOLO con los datos que cargó el vendedor.
 * Es una plantilla, no una IA: no cuesta, no manda nada afuera y no puede inventar nada.
 * Si falta un dato, la frase no se escribe. Cada frase se puede editar o borrar antes de armar el video.
 * Nunca incluye la dirección exacta; el precio solo si la persona lo tilda.
 */
export const CAPTION_MAX_CHARS = 60
export const CTA_MAX_CHARS = 60
export const DEFAULT_CTA = 'Consultá por esta propiedad'

export interface ScriptData {
  type?: string
  price?: string
  currency?: string
  surface?: string
  coveredSurface?: string
  rooms?: string
  bedrooms?: string
  bathrooms?: string
  features?: string[]
}

export interface ScriptItem { label?: string }

/** Número entero positivo que escribió la persona, o null (vacío, cero, negativo o no numérico). */
function positiveInt(value: string | undefined): number | null {
  if (!value) return null
  const n = Number(String(value).replace(',', '.').trim())
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

function clip(text: string, max = CAPTION_MAX_CHARS): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, max)
}

/** Cada dato se usa en una sola foto: la primera que corresponde. */
export function buildVideoCaptions(items: ScriptItem[], data: ScriptData): (string | undefined)[] {
  const out: (string | undefined)[] = items.map(() => undefined)
  const has = (f: string) => (data.features ?? []).includes(f)
  const covered = positiveInt(data.coveredSurface)
  const total = positiveInt(data.surface)
  const rooms = positiveInt(data.rooms)
  const beds = positiveInt(data.bedrooms)
  const baths = positiveInt(data.bathrooms)

  const used = new Set<string>()
  const put = (index: number, key: string, text: string | null) => {
    if (!text || used.has(key) || out[index]) return
    used.add(key)
    out[index] = clip(text)
  }

  items.forEach((item, i) => {
    const label = item.label ?? ''
    if (label === 'Frente' || label === 'Entrada') {
      const parts = [covered ? `${covered} m² cubiertos` : null, total ? `${total} m² totales` : null].filter(Boolean)
      put(i, 'surface', parts.length ? parts.join(' · ') : null)
    } else if (label === 'Living' || label === 'Comedor') {
      put(i, 'rooms', rooms ? plural(rooms, 'ambiente', 'ambientes') : null)
    } else if (/^Dormitorio/.test(label)) {
      put(i, 'beds', beds ? plural(beds, 'dormitorio', 'dormitorios') : null)
    } else if (label === 'Baño') {
      put(i, 'baths', baths ? plural(baths, 'baño', 'baños') : null)
    } else if (label === 'Pileta') {
      put(i, 'pileta', has('Pileta') ? 'Con pileta' : null)
    } else if (label === 'Quincho') {
      put(i, 'quincho', has('Quincho') ? 'Con quincho' : null)
    } else if (label === 'Jardín') {
      put(i, 'jardin', has('Jardín') ? 'Con jardín' : null)
    } else if (label === 'Garage / Cochera') {
      put(i, 'cochera', has('Cochera') ? 'Con cochera' : null)
    }
  })
  return out
}

/** Línea de precio: solo si la persona lo tildó y cargó un monto válido. */
export function priceLine(data: ScriptData, show: boolean): string | null {
  if (!show) return null
  const n = positiveInt(data.price)
  if (!n) return null
  const currency = (data.currency ?? '').trim().slice(0, 4)
  return clip(`${currency} ${n.toLocaleString('es-AR')}`.trim())
}

/** Líneas del cierre (sobre la última foto): precio opcional y llamado a la acción. Una frase vacía no se dibuja. */
export function endLines(data: ScriptData, opts: { showPrice: boolean; cta: string }): string[] {
  return [priceLine(data, opts.showPrice), clip(opts.cta, CTA_MAX_CHARS)].filter((l): l is string => Boolean(l))
}

/** Frase final que se dibuja: lo que editó la persona (aunque sea vacío) o la sugerida. */
export function finalCaption(suggested: string | undefined, edited: string | undefined): string | undefined {
  const text = edited !== undefined ? edited : suggested
  const clean = text ? clip(text) : ''
  return clean || undefined
}
