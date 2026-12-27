/**
 * Textos del video, en canvas 2D sobre la escena 3D. Van dibujados (no en HTML) para que queden dentro del MP4.
 * Tono según docs/VARA_MARCA_TONO_Y_MEDIOS.md: datos primero, sin promesas y sin mencionar a terceros.
 */
import { planScenes, shortPrice, type Scene, type SceneId, type ShowcaseData } from './data'
import { clamp01, easeOut, smooth, type SceneFrame } from './scene'

const WHITE = '#ffffff', SOFT = '#c9d6ff', MINT = '#6ee7b7', SUN = '#fcd34d', NIGHT = '#070e33'

export class Overlay {
  private scenes: Scene[]
  private u: number
  private wide: boolean
  /** Margen izquierdo y ancho útil del bloque de texto. */
  private x: number
  private tw: number
  private top: number

  constructor(private ctx: CanvasRenderingContext2D, private d: ShowcaseData, private w: number, private h: number, private font: string) {
    this.scenes = planScenes(d).scenes
    this.u = Math.min(w, h) / 1080
    this.wide = w > h
    this.x = 76 * this.u
    this.tw = this.wide ? w * 0.335 : w - this.x * 2
    this.top = this.wide ? h * 0.2 : h * 0.115
  }

  private setFont(size: number, weight = 800) { this.ctx.font = `${weight} ${size * this.u}px ${this.font}` }

  /** Texto en renglones que entran en `max`; devuelve la línea base siguiente. */
  private text(s: string, x: number, y: number, size: number, o: { weight?: number; color?: string | CanvasGradient; alpha?: number; max?: number; lh?: number } = {}): number {
    const { ctx } = this
    this.setFont(size, o.weight)
    ctx.letterSpacing = size > 60 ? `${-size * 0.025 * this.u}px` : '0px'
    const lines: string[] = []
    let line = ''
    for (const word of s.split(' ')) {
      const next = line ? `${line} ${word}` : word
      if (line && ctx.measureText(next).width > (o.max ?? this.tw)) { lines.push(line); line = word } else line = next
    }
    lines.push(line)
    ctx.globalAlpha = o.alpha ?? 1
    ctx.fillStyle = o.color ?? WHITE
    const step = size * (o.lh ?? 1.14) * this.u
    lines.forEach((l, i) => ctx.fillText(l, x, y + i * step))
    ctx.globalAlpha = 1
    ctx.letterSpacing = '0px'
    return y + lines.length * step
  }

  /** El tamaño más grande (hasta `size`) con el que el texto entra en un renglón. */
  private fitSize(s: string, size: number, max: number) {
    this.setFont(size)
    const m = this.ctx.measureText(s).width
    return m > max ? (size * max) / m : size
  }

  private pill(s: string, x: number, y: number, size: number, o: { bg: string; color: string; alpha?: number; border?: string; dot?: string }): number {
    const { ctx, u } = this
    this.setFont(size, 700)
    const dot = o.dot ? size * 0.95 * u : 0
    const pw = ctx.measureText(s).width + size * 1.5 * u + dot, ph = size * 2 * u
    ctx.globalAlpha = o.alpha ?? 1
    ctx.beginPath(); ctx.roundRect(x, y, pw, ph, ph / 2); ctx.fillStyle = o.bg; ctx.fill()
    if (o.border) { ctx.strokeStyle = o.border; ctx.lineWidth = 2 * u; ctx.stroke() }
    if (o.dot) { ctx.beginPath(); ctx.arc(x + size * 0.95 * u, y + ph / 2, size * 0.28 * u, 0, 7); ctx.fillStyle = o.dot; ctx.fill() }
    ctx.fillStyle = o.color
    ctx.textBaseline = 'middle'
    ctx.fillText(s, x + size * 0.75 * u + dot, y + ph / 2 + size * 0.04 * u)
    ctx.textBaseline = 'alphabetic'
    ctx.globalAlpha = 1
    return pw
  }

  private highlight(x: number, width: number) {
    const g = this.ctx.createLinearGradient(x, 0, x + width, 0)
    g.addColorStop(0, MINT); g.addColorStop(1, SUN)
    return g
  }

  private mark(x: number, y: number, size: number, alpha = 1) {
    const { ctx } = this
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.translate(x, y); ctx.scale(size / 48, size / 48)
    ctx.strokeStyle = WHITE; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
    ctx.lineWidth = 5.5; ctx.stroke(new Path2D('M5 22 C3 14 7 7 13 5 C17 3 20 6 19 12 L25 40')); ctx.stroke(new Path2D('M25 40 L40 5'))
    ctx.lineWidth = 4.5; ctx.stroke(new Path2D('M40 5 L47 17')); ctx.stroke(new Path2D('M40 5 L30 7'))
    ctx.restore()
  }

  /** Aparición con leve subida. */
  private rise(p: number, y: number) { return y + (1 - easeOut(p)) * 34 * this.u }

  draw(t: number, frame: SceneFrame) {
    const { ctx, w, h, u } = this
    // Velo para que el texto se lea siempre sobre la escena.
    const veil = this.wide ? ctx.createLinearGradient(0, 0, w * 0.56, 0) : ctx.createLinearGradient(0, 0, 0, h * 0.42)
    veil.addColorStop(0, 'rgba(7,14,51,.86)'); veil.addColorStop(this.wide ? 0.6 : 0.62, 'rgba(7,14,51,.5)'); veil.addColorStop(1, 'rgba(7,14,51,0)')
    ctx.fillStyle = veil
    if (this.wide) ctx.fillRect(0, 0, w * 0.56, h); else ctx.fillRect(0, 0, w, h * 0.42)

    const last = this.scenes[this.scenes.length - 1]
    const brand = smooth((t - 0.2) / 0.6) * (1 - smooth((t - last.start) / 0.4))
    this.mark(this.x, 60 * u, 46 * u, brand)
    this.text('VARA', this.x + 62 * u, 98 * u, 36, { weight: 900, alpha: brand })

    this.towerLabels(t, frame)

    for (const s of this.scenes) {
      if (t < s.start || t > s.end) continue
      const local = t - s.start
      const out = s.id === 'outro' ? 1 : 1 - smooth((t - s.end + 0.35) / 0.35)
      this[s.id](local, out)
    }
    this.footer(t)
    const black = Math.max(1 - smooth(t / 0.5), smooth((t - last.end + 0.45) / 0.45))
    if (black > 0) { ctx.globalAlpha = black; ctx.fillStyle = NIGHT; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1 }
  }

  private get(id: SceneId) { return this.scenes.find(s => s.id === id) }

  /** Aclaraciones fijas al pie: qué es ilustración y qué tipo de precio se muestra. */
  private footer(t: number) {
    const scan = this.get('scan')!, verdict = this.get('verdict')!, outro = this.get('outro')!
    const y = this.h - (this.wide ? 44 : 96) * this.u
    const show = (s: string, from: number, to: number) => {
      const alpha = smooth((t - from) / 0.5) * (1 - smooth((t - to + 0.3) / 0.3)) * 0.85
      if (alpha > 0) this.text(s, this.x, y, 24, { weight: 500, color: SOFT, alpha, max: this.w - this.x * 2, lh: 1.3 })
    }
    show('Imagen ilustrativa: no es el edificio real.', 0.6, scan.start)
    const cmp = this.get('compare')
    if (cmp) show(`Precios pedidos en avisos${this.d.sizedTo ? `, llevados a ${this.d.sizedTo} m²` : ''}. No son precios de cierre.`, cmp.start + 0.8, verdict.start)
    show('Imagen ilustrativa: no es el edificio real.', verdict.start + 1, outro.start)
  }

  private towerLabels(t: number, f: SceneFrame) {
    const { ctx, d, u } = this
    if (d.towers.length < 2) return
    const gone = 1 - smooth((t - this.get('verdict')!.start + 0.35) / 0.35)
    if (gone <= 0) return
    const size = Math.max(17, Math.min(30, (f.towerHalf * 2) / u / 2.2))
    // La etiqueta de la propiedad va por encima de las vecinas que pisaría, con una guía hasta su techo.
    const me = d.towers.findIndex(x => x.subject)
    let mine: { x: number; y: number; w: number; s: string } | null = null
    if (me >= 0 && f.towers[me].grow > 0) {
      const p = f.towers[me], s = `Esta · ${shortPrice(d.towers[me].value, d.currency)}`
      this.setFont(30, 700)
      const pw = ctx.measureText(s).width + 30 * 1.5 * u
      const x = Math.max(12 * u, Math.min(this.w - pw - 12 * u, p.x - pw / 2))
      const near = f.towers.filter((q, i) => i !== me && q.x + f.towerHalf * 1.4 > x && q.x - f.towerHalf * 1.4 < x + pw)
      mine = { x, y: Math.min(p.y, ...near.map(q => q.y - size * u)) - 100 * u, w: pw, s }
    }
    ctx.textAlign = 'center'
    d.towers.forEach((tw, i) => {
      const p = f.towers[i]
      if (p.grow < 0.35 || tw.subject) return
      this.text(shortPrice(tw.value * p.grow, d.currency), p.x, p.y - 14 * u, size, { weight: 700, color: SOFT, alpha: clamp01((p.grow - 0.35) / 0.4) * gone, max: 1e4 })
    })
    ctx.textAlign = 'left'
    const cmp = this.get('compare')
    if (f.median && cmp && d.band) {
      const s = `Mediana ${shortPrice(d.band.median, d.currency)}`
      const a = smooth((t - cmp.start - 3.6) / 0.5) * gone
      this.setFont(25, 700)
      const pw = ctx.measureText(s).width + 25 * 1.5 * u
      const px = Math.max(this.wide ? this.x + this.tw + 14 * u : 14 * u, f.median.x - (this.wide ? pw + 10 * u : 0))
      // En vertical las dos etiquetas pueden coincidir a lo ancho: la de la propiedad pasa arriba.
      if (mine && mine.x < px + pw + 8 * u) mine.y = Math.min(mine.y, f.median.y - 128 * u)
      if (a > 0) this.pill(s, px, f.median.y - (this.wide ? 25 : 56) * u, 25, { bg: SUN, color: NIGHT, alpha: a })
    }
    if (mine) {
      const p = f.towers[me], alpha = p.grow * gone
      ctx.globalAlpha = alpha; ctx.fillStyle = MINT
      ctx.fillRect(p.x - 1.5 * u, mine.y + 58 * u, 3 * u, Math.max(0, p.y - mine.y - 66 * u))
      this.pill(mine.s, mine.x, mine.y, 30, { bg: MINT, color: NIGHT, alpha })
    }
  }

  // ───────────────────────── Escenas ─────────────────────────

  private title(t: number, out: number) {
    const { d, x } = this
    const a = (from: number) => smooth((t - from) / 0.6) * out
    let y = this.rise(a(0.5), this.top + 60 * this.u)
    this.text('Tu análisis, en 3D', x, y, 34, { weight: 700, color: MINT, alpha: a(0.5) })
    y = this.rise(a(0.7), this.top + 170 * this.u)
    y = this.text(d.title, x, y, this.wide ? 78 : 88, { weight: 900, alpha: a(0.7), lh: 1.04 })
    this.text(d.place, x, y + 6 * this.u, 44, { weight: 600, color: SOFT, alpha: a(1) })
  }

  private facts(t: number, out: number) {
    const { d, x, u } = this
    const a = (from: number) => smooth((t - from) / 0.5) * out
    let y = this.top + 40 * u
    this.text(d.price ? 'Precio publicado' : 'El aviso no publica precio', x, this.rise(a(0), y), 34, { weight: 600, color: SOFT, alpha: a(0) })
    if (d.price) {
      const [cur, num] = d.price.split(' ')
      const n = Number(num.replace(/\D/g, ''))
      const shown = Math.round(n * easeOut((t - 0.2) / 1.1))
      const loc = d.currency === 'MXN' ? 'es-MX' : 'es-AR'
      const size = this.fitSize(d.price, 128, this.tw)
      y += size * 1.08 * u
      this.text(`${cur} ${shown.toLocaleString(loc)}`, x, y, size, { weight: 900, alpha: a(0.1), max: 1e5 })
    }
    // Datos en fila: número grande y rótulo.
    const col = this.tw / Math.min(d.facts.length, this.wide ? 2 : 4)
    d.facts.forEach((f, i) => {
      const row = this.wide ? Math.floor(i / 2) : 0, c = this.wide ? i % 2 : i
      const al = a(1 + i * 0.28)
      const fy = this.rise(al, y + (110 + row * 150) * u)
      this.text(f.value, x + c * col, fy, 68, { weight: 900, color: MINT, alpha: al, max: 1e5 })
      this.text(f.label, x + c * col, fy + 38 * u, 27, { weight: 600, color: SOFT, alpha: al, max: col - 10 * u, lh: 1.1 })
    })
  }

  private highlights(t: number, out: number) {
    const { d, x, u } = this
    const a = (from: number) => smooth((t - from) / 0.45) * out
    this.text('Lo que destaca el aviso', x, this.rise(a(0), this.top + 60 * u), this.fitSize('Lo que destaca el aviso', 72, this.tw), { weight: 900, alpha: a(0), max: 1e5 })
    let px = x, py = this.top + 115 * u
    d.highlights.forEach((l, i) => {
      const al = a(0.4 + i * 0.32)
      this.setFont(38, 700)
      const pw = this.ctx.measureText(l).width + 38 * 1.5 * u + 38 * 0.95 * u
      if (px > x && px + pw > x + this.tw) { px = x; py += 96 * u }
      this.pill(l, px, this.rise(al, py), 38, { bg: 'rgba(17,28,88,.92)', color: WHITE, border: 'rgba(110,231,183,.7)', dot: MINT, alpha: al })
      px += pw + 18 * u
    })
    this.text(`Según el aviso en ${d.portal}. Conviene confirmarlo en la visita.`, x, py + 134 * u, 26, { weight: 500, color: SOFT, alpha: a(1.4) })
  }

  private scan(t: number, out: number) {
    const { d, x, u } = this
    const a = (from: number) => smooth((t - from) / 0.5) * out
    const n = Math.round(d.reviewed * easeOut((t - 0.2) / 1.3))
    const y = this.top + 130 * u
    this.text(String(n), x, y, 150, { weight: 900, alpha: a(0) })
    this.setFont(150, 900)
    const nx = x + this.ctx.measureText(String(d.reviewed)).width + 30 * u
    this.text(d.reviewed === 1 ? 'aviso revisado' : 'avisos revisados', nx, y - 50 * u, 38, { weight: 700, color: SOFT, alpha: a(0.1), max: 1e5 })
    this.text('de la zona', nx, y - 4 * u, 38, { weight: 700, color: SOFT, alpha: a(0.1), max: 1e5 })
    const s = d.used === 0 ? 'Ninguno alcanza para comparar' : d.used === 1 ? '1 se parece de verdad' : `${d.used} se parecen de verdad`
    const size = this.fitSize(s, 66, this.tw)
    this.setFont(size)
    this.text(s, x, this.rise(a(1.5), y + 92 * u), size, { weight: 900, color: d.used ? MINT : SUN, alpha: a(1.5), max: 1e5 })
  }

  private confidenceChip(x: number, y: number, alpha: number) {
    const { d } = this
    const weak = d.confidence === 'LOW' || d.confidence === 'INSUFFICIENT'
    return this.pill(d.confidenceText, x, y, 28, { bg: weak ? SUN : 'rgba(17,28,88,.95)', color: weak ? NIGHT : WHITE, border: weak ? undefined : 'rgba(163,184,255,.6)', alpha })
  }

  private compare(t: number, out: number) {
    const { d, x, u } = this
    const a = (from: number) => smooth((t - from) / 0.5) * out
    const b = d.band!
    const s = 'Así queda frente a las parecidas'
    const y = this.text(s, x, this.rise(a(0.1), this.top + 50 * u), this.wide ? 66 : 74, { weight: 900, alpha: a(0.1), lh: 1.06 })
    const range = `La mitad central pide entre ${shortPrice(b.low, d.currency)} y ${shortPrice(b.high, d.currency)}`
    this.text(range, x, this.rise(a(2.9), y + 14 * u), 33, { weight: 600, color: SOFT, alpha: a(2.9), lh: 1.25 })
    if (d.confidence === 'LOW') this.confidenceChip(x, y + (this.wide ? 110 : 44) * u, a(3.4))
  }

  private number(t: number, out: number) {
    const { d, x, u } = this
    const a = (from: number) => smooth((t - from) / 0.5) * out
    const df = d.difference!
    const weak = d.confidence === 'LOW'
    const size = this.fitSize(df.text, 176, this.tw)
    this.setFont(size)
    const width = this.ctx.measureText(df.text).width
    let y = this.top + 130 * u
    this.text(df.text, x, this.rise(a(0), y), size, { weight: 900, color: weak ? SUN : this.highlight(x, width), alpha: a(0), max: 1e5 })
    const what = df.side === 'en línea' ? 'con la mediana de los avisos parecidos' : `${df.side} de la mediana${df.inRange ? ', dentro del rango' : ' y fuera del rango'}`
    y = this.text(what, x, this.rise(a(0.3), y + 76 * u), 40, { weight: 700, alpha: a(0.3) })
    d.stats.forEach((s, i) => {
      const al = a(0.9 + i * 0.35)
      const sy = y + (22 + i * 48) * u
      this.ctx.globalAlpha = al; this.ctx.fillStyle = MINT
      this.ctx.beginPath(); this.ctx.arc(x + 8 * u, sy - 10 * u, 7 * u, 0, 7); this.ctx.fill()
      this.text(s, x + 32 * u, sy, this.fitSize(s, 31, this.tw - 32 * u), { weight: 600, color: SOFT, alpha: al, max: 1e5 })
    })
    this.confidenceChip(x, y + (12 + d.stats.length * 48) * u, a(2))
  }

  private nobase(t: number, out: number) {
    const { d, x, u } = this
    const a = (from: number) => smooth((t - from) / 0.5) * out
    let y = this.text('Todavía no hay con qué comparar', x, this.rise(a(0.1), this.top + 50 * u), this.wide ? 66 : 78, { weight: 900, color: SUN, alpha: a(0.1), lh: 1.06 })
    if (d.confidenceReason) y = this.text(d.confidenceReason, x, this.rise(a(0.9), y + 14 * u), 36, { weight: 600, alpha: a(0.9), lh: 1.25 })
    this.text('Sin esa referencia, VARA no dice si el precio es alto o bajo.', x, this.rise(a(1.7), y + 16 * u), 34, { weight: 500, color: SOFT, alpha: a(1.7), lh: 1.25 })
  }

  private verdict(t: number, out: number) {
    const { d, x, u } = this
    const a = (from: number) => smooth((t - from) / 0.5) * out
    const dot = { PROMISING: '#34d399', CAUTION: '#fbbf24', WEAK: '#fb7185', UNDETERMINED: '#cbd5e1' }[d.verdict]
    this.pill(d.verdictLabel, x, this.rise(a(0.2), this.top - 10 * u), 38, { bg: 'rgba(17,28,88,.95)', color: WHITE, border: dot, dot, alpha: a(0.2) })
    const long = d.headline.length > 95
    const y = this.text(d.headline, x, this.rise(a(0.5), this.top + 128 * u), long ? 45 : 52, { weight: 800, alpha: a(0.5), lh: 1.15 })
    this.text(d.pending, x, this.rise(a(1.4), y + 12 * u), 32, { weight: 600, color: SUN, alpha: a(1.4), lh: 1.25 })
  }

  private outro(t: number) {
    const { ctx, d, w, h, u } = this
    const a = (from: number) => smooth((t - from) / 0.5)
    ctx.globalAlpha = 0.72 * a(0); ctx.fillStyle = NIGHT; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1
    const cy = h * 0.44
    this.mark(w / 2 - 210 * u, cy - 92 * u, 118 * u, a(0.1))
    this.text('VARA', w / 2 - 60 * u, cy + 6 * u, 108, { weight: 900, alpha: a(0.1), max: 1e5 })
    ctx.textAlign = 'center'
    this.text('Compra o vende tu propiedad con claridad y control', w / 2, cy + 110 * u, 42, { weight: 700, alpha: a(0.4), max: w - this.x * 2 - (this.wide ? w * 0.2 : 0) })
    this.text('itsvara.com', w / 2, cy + (this.wide ? 200 : 240) * u, 38, { weight: 800, color: MINT, alpha: a(0.6), max: 1e5 })
    this.text(`Análisis del ${d.date}. Orienta, no reemplaza una tasación ni a tu ${d.currency === 'MXN' ? 'notario' : 'escribano'}.`, w / 2, h - (this.wide ? 60 : 130) * u, 24, { weight: 500, color: SOFT, alpha: a(0.8) * 0.9, max: w - this.x * 2, lh: 1.35 })
    ctx.textAlign = 'left'
  }
}
