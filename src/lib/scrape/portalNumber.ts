/** Lee un número de un aviso: «US$ 185.000», «1,234,567», «185,5», «420 m²». */
export function portalNumber(v: unknown): number | undefined {
  if (typeof v === 'number') return isFinite(v) && v > 0 ? v : undefined
  if (typeof v !== 'string') return undefined
  const cleaned = v.replace(/[^\d.,]/g, '')
  if (!cleaned) return undefined

  const lastDot = cleaned.lastIndexOf('.')
  const lastComma = cleaned.lastIndexOf(',')
  let decimal: '.' | ',' | null = null
  if (lastDot >= 0 && lastComma >= 0) decimal = lastDot > lastComma ? '.' : ','
  else {
    // Un solo tipo de separador: es decimal únicamente si aparece una vez y no deja grupos de tres cifras.
    const sep = lastDot >= 0 ? '.' : ','
    const parts = cleaned.split(sep)
    if (parts.length === 2 && parts[1].length !== 3) decimal = sep
  }
  const at = decimal ? cleaned.lastIndexOf(decimal) : -1
  const whole = (at < 0 ? cleaned : cleaned.slice(0, at)).replace(/[.,]/g, '')
  const n = parseFloat(at < 0 ? whole : `${whole}.${cleaned.slice(at + 1).replace(/[.,]/g, '')}`)
  return isFinite(n) && n > 0 ? n : undefined
}

/**
 * «USD» solo si el signo de dólar está pegado a ese precio. Que la página diga «USD» en cualquier lado
 * (un selector de moneda, otro aviso) no dice en qué moneda está este.
 */
export function currencyNextToPrice(html: string, price: number | undefined): 'USD' | undefined {
  if (!price || !Number.isInteger(price)) return undefined
  const digits = String(price).replace(/\B(?=(\d{3})+(?!\d))/g, '[.,]?')
  const sign = '(?:US\\$|U\\$S|USD)', gap = '(?:\\s|&nbsp;)*'
  const before = `${sign}${gap}${digits}(?![.,]?\\d)`
  const after = `(?<!\\d[.,]?)${digits}${gap}(?:USD|d[óo]lares)`
  return new RegExp(`${before}|${after}`, 'i').test(html) ? 'USD' : undefined
}
