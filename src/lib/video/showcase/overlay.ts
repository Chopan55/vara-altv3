/**
 * Textos sobre la ciudad, en canvas 2D para que queden dentro del MP4. Pocas palabras y grandes: cada escena dice
 * una sola cosa, y siempre algo que está en el análisis. Tono según docs/VARA_MARCA_TONO_Y_MEDIOS.md.
 */
import { BEAT, planScenes, shortPrice, type Scene, type SceneId, type ShowcaseData } from './data'
import type { CityFrame } from './city'
import { clamp01, easeOut, expoOut, hit, smooth } from './math'

const WHITE = '#ffffff', SOFT = '#dbe4ff', MINT = '#6ee7b7', SUN = '#fcd34d'

interface TextOptions { weight?: number; color?: string | CanvasGradient; alpha?: number; align?: CanvasTextAlign; scale?: number; shadow?: number }

export class Overlay {
  private scenes: Scene[]
  private u: number
  private wide: boolean
  /** Centro y ancho útil del bloque de texto, y línea base del primer renglón grande. */
  private cx: number
  private tw: number
  private top: number
  private align: CanvasTextAlign

  constructor(private ctx: CanvasRenderingContext2D, private d: ShowcaseData, private w: number, private h: number, private font: string, private shotText: boolean) {
    this.scenes = planScenes(d).scenes
    this.u = Math.min(w, h) / 1080
    this.wide = w > h
    this.align = this.wide ? 'left' : 'center'
    this.cx = this.wide ? w * 0.055 : w / 2
    this.tw = this.wide ? w * 0.46 : w * 0.86
    this.top = this.wide ? h * 0.42 : h * 0.2
  }

  private setFont(size: number, weight = 900) { this.ctx.font = `${weight} ${size * this.u}px ${this.font}`; this.ctx.letterSpacing = size > 60 ? `${-size * 0.04 * this.u}px` : '0px' }

  private fit(s: string, size: number, max = this.tw, weight = 900) {
    this.setFont(size, weight)
    const m = this.ctx.measureText(s).width
    return m > max ? (size * max) / m : size
  }

  private put(s: string, x: number, y: number, size: number, o: TextOptions = {}) {
    const { ctx, u } = this
    if ((o.alpha ?? 1) <= 0.003) return
    ctx.save()
    ctx.textAlign = o.align ?? this.align
    ctx.globalAlpha = clamp01(o.alpha ?? 1)
    ctx.translate(x, y); ctx.scale(o.scale ?? 1, o.scale ?? 1)
    this.setFont(size, o.weight)
    ctx.shadowColor = 'rgba(2,6,28,.8)'; ctx.shadowBlur = (o.shadow ?? 34) * u
    ctx.fillStyle = o.color ?? WHITE
    ctx.fillText(s, 0, 0)
    ctx.restore()
  }

  /** Renglón que sube desde una máscara, letra por letra, en el pulso. */
  private slam(s: string, y: number, size: number, t: number, out: number, o: TextOptions = {}) {
    if (t <= 0) return
    const { ctx, u } = this
    const gap = Math.min(0.028, 0.22 / s.length)
    if (t > 0.45 + gap * s.length) return this.put(s, this.cx, y, size, { ...o, alpha: out * (o.alpha ?? 1) })
    ctx.save()
    ctx.beginPath(); ctx.rect(0, y - size * 1.05 * u, this.w, size * 1.42 * u); ctx.clip()
    ctx.translate(this.cx, y); ctx.textAlign = 'left'; ctx.globalAlpha = clamp01(out * (o.alpha ?? 1)); ctx.fillStyle = o.color ?? WHITE
    this.setFont(size, o.weight)
    const x0 = this.align === 'center' ? -ctx.measureText(s).width / 2 : 0
    // Primero todas las sombras, después todas las letras: así ninguna sombra ensucia a la vecina.
    for (const blur of [(o.shadow ?? 34) * u, 0]) {
      ctx.shadowColor = blur ? 'rgba(2,6,28,.8)' : 'transparent'; ctx.shadowBlur = blur
      for (let i = 0; i < s.length; i++) {
        const k = expoOut((t - i * gap) / 0.45)
        if (k > 0) ctx.fillText(s[i], x0 + ctx.measureText(s.slice(0, i + 1)).width - ctx.measureText(s[i]).width, (1 - k) * size * 1.15 * u)
      }
    }
    ctx.restore()
  }

  private glow(width: number) {
    const x = this.align === 'center' ? -width / 2 : 0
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

  draw(t: number, city: CityFrame | null) {
    const { u } = this
    const outro = this.get('outro')!
    const brand = smooth((t - 0.9) / 0.4) * (1 - smooth((t - outro.start) / 0.3)) * 0.92
    if (brand > 0) {
      const x = (this.wide ? 60 : 64) * u, y = (this.wide ? 48 : 84) * u
      this.mark(x, y, 44 * u, brand)
      this.put('VARA', x + 58 * u, y + 36 * u, 35, { alpha: brand, align: 'left', shadow: 18 })
    }
    if (city && this.get('compare')) this.labels(t, city)
    const s = this.scenes.find(x => t < x.end) ?? outro
    const local = t - s.start, out = 1 - smooth((t - s.end + 0.16) / 0.16)
    if (s.id === 'shot' || s.id === 'verdict') { if (this.shotText && s.big) this.lines(s.big, s.sub, local, out) }
    else if (s.id !== 'rush') this[s.id](local, out)
  }

  private get(id: SceneId) { return this.scenes.find(s => s.id === id) }

  private lines(big: string, sub: string | undefined, t: number, out: number) {
    const words = big.split(' ')
    const two = !this.wide && words.length > 1 && big.length > 8
    const at = words.length > 2 ? Math.ceil(words.length / 2) : 1
    const rows = two ? [words.slice(0, at).join(' '), words.slice(at).join(' ')] : [big]
    const size = Math.min(...rows.map(r => this.fit(r, this.wide ? 170 : 270)))
    rows.forEach((r, i) => this.slam(r, this.top + i * size * 0.95 * this.u, size, t - 0.05 - i * 0.07, out))
    if (sub) this.slam(sub, this.top + ((rows.length - 1) * size * 0.95 + 84) * this.u, this.fit(sub, 54, this.tw, 700), t - 0.25, out, { weight: 700, color: SOFT })
  }

  private price(t: number, out: number) {
    const size = this.fit(this.d.price!, 230)
    this.slam(this.d.price!, this.top, size, t + 0.01, out)
    this.slam(this.d.place, this.top + 74 * this.u, this.fit(this.d.place, 52, this.tw, 700), t - 0.25, out, { weight: 700, color: SOFT })
  }

  private market(t: number, out: number) {
    const { d } = this
    const turn = BEAT * 2
    const first = t < turn
    const n = first ? Math.max(1, Math.round(d.reviewed * easeOut(t / 0.75))) : d.used
    const k = first ? t : t - turn
    const size = 400
    this.put(n.toLocaleString('es-AR'), this.cx, this.top + 90 * this.u, size, { alpha: out * clamp01(k * 9), scale: 1 + 0.16 * hit(k, 0, 7), color: first ? WHITE : MINT })
    const label = first ? (d.reviewed === 1 ? 'aviso revisado' : 'avisos revisados') : 'parecidos a este'
    this.slam(label, this.top + 180 * this.u, 66, k - 0.04, out, { weight: 800, color: SOFT })
  }

  private compare(t: number, out: number) {
    const { d } = this
    const long = this.get('compare')!.end - this.get('compare')!.start
    const y = this.wide ? this.h * 0.2 : this.top - 90 * this.u
    this.slam('Así se ubica', y, this.wide ? 92 : 124, t - long * 0.6, out)
    if (d.sizedTo) this.slam(`Precios pedidos, llevados a ${d.sizedTo} m²`, y + 62 * this.u, 38, t - long * 0.6 - 0.2, out, { weight: 600, color: SOFT })
    else this.slam('Precios pedidos', y + 62 * this.u, 38, t - long * 0.6 - 0.2, out, { weight: 600, color: SOFT })
  }

  private number(t: number, out: number) {
    const diff = this.d.difference!, n = this.d.used
    const line = diff.side === 'en línea'
    const text = line ? 'En línea' : diff.text
    const size = this.fit(text, 330)
    this.setFont(size)
    const color = this.glow(this.ctx.measureText(text).width)
    this.slam(text, this.top + 30 * this.u, size, t + 0.01, out, { color, shadow: 60 })
    this.slam(line ? 'con la mediana' : `${diff.side} de la mediana`, this.top + 170 * this.u, this.fit(`${diff.side} de la mediana`, 68, this.tw, 800), t - 0.25, out, { weight: 800 })
    this.slam(`de ${n} avisos parecidos`, this.top + 230 * this.u, 42, t - 0.4, out, { weight: 600, color: SOFT })
  }

  private stats(t: number, out: number) {
    const { d } = this
    const each = (this.get('stats')!.end - this.get('stats')!.start) / Math.max(1, d.stats.length)
    const i = Math.min(d.stats.length - 1, Math.floor(t / each))
    if (i < 0) return
    // «Pide menos que | 6 de 10»: la cifra va aparte y enorme.
    const m = d.stats[i].match(/^(.*) (\d+ de \d+)(?:, (.*))?$/)
    const k = t - i * each
    if (!m) return this.slam(d.stats[i], this.top, this.fit(d.stats[i], 90), k, out)
    const lead = this.fit(m[1], 88, this.tw, 800)
    this.slam(m[1], this.top - 138 * this.u, lead, k + 0.01, out, { weight: 800 })
    const size = this.fit(m[2], 270)
    this.setFont(size)
    this.slam(m[2], this.top + 100 * this.u, size, k - 0.06, out, { color: this.glow(this.ctx.measureText(m[2]).width), shadow: 60 })
    if (m[3]) this.slam(m[3], this.top + 168 * this.u, 46, k - 0.15, out, { weight: 600, color: SOFT })
  }

  private gallery(t: number, out: number) {
    const { d } = this
    if (d.price) return this.lines(d.title, d.place, t, out)
    this.lines(d.place.split(', ')[0], d.title, t, out)
  }

  private labels(t: number, f: CityFrame) {
    const { ctx, d, u } = this
    const cmp = this.get('compare')!, rush = this.get('rush')!
    if (t < cmp.start || t > rush.start) return
    const later = this.get('number') ?? this.get('stats')
    // Durante el número quedan la mediana y la propiedad: el resto distrae.
    const calm = later ? 1 - smooth((t - later.start) / 0.3) : 1
    const placed: { x: number; y: number; r: number; h: number }[] = []
    const order = d.towers.map((tw, i) => ({ tw, i, p: f.towers[i] })).sort((a, b) => Number(b.tw.subject) - Number(a.tw.subject) || b.p.scale - a.p.scale)
    for (const { tw, p } of order) {
      if (!p.visible || p.grow < 0.05) continue
      const size = Math.max(tw.subject ? 40 : 29, Math.min(tw.subject ? 64 : 50, p.scale * 1500)) * (tw.subject ? 1.15 : 1)
      const alpha = p.grow * (tw.subject ? (t < cmp.start + 0.4 ? smooth((t - cmp.start) / 0.4) : 1) : calm)
      const s = shortPrice(tw.value, d.currency)
      this.setFont(size, 800)
      const r = ctx.measureText(s).width / 2 + 10 * u
      if (placed.some(q => Math.abs(q.x - p.x) < q.r + r && Math.abs(q.y - p.y) < Math.max(size, q.h) * 1.25 * u)) continue
      placed.push({ x: p.x, y: p.y, r, h: size })
      const pop = 1 + (tw.subject ? 0 : 0.5 * hit(t, p.at, 7))
      if (tw.subject) {
        ctx.globalAlpha = clamp01(alpha); ctx.fillStyle = MINT
        ctx.beginPath(); ctx.roundRect(p.x - r - 8 * u, p.y - size * 1.12 * u, (r + 8 * u) * 2, size * 1.5 * u, size * 0.4 * u); ctx.fill()
        ctx.globalAlpha = 1
      }
      this.put(s, p.x, p.y, size, { alpha, weight: 800, align: 'center', color: tw.subject ? '#070e33' : WHITE, scale: pop, shadow: tw.subject ? 0 : 20 })
    }
    if (f.median && d.band) {
      const from = cmp.start + (cmp.end - cmp.start) * 0.6 + 0.35
      const a = smooth((t - from) / 0.3)
      const s = `Mediana ${shortPrice(d.band.median, d.currency)}`
      this.setFont(38, 800)
      const mw = ctx.measureText(s).width
      const x = Math.min(this.w - mw - 40 * u, Math.max(28 * u, f.median.x)), y = f.median.y - 20 * u
      if (f.median.visible || calm > 0) this.put(s, x, y, 38, { alpha: a * calm, weight: 800, color: SUN, align: 'left', shadow: 24 })
    }
  }

  private outro(t: number) {
    const { w, h, u } = this
    const k = expoOut((t - 0.1) / 0.6), a = (from: number) => smooth((t - from) / 0.35)
    const cy = h * (this.wide ? 0.3 : 0.24), s = 1.25 - 0.25 * k + 0.012 * t
    this.ctx.save(); this.ctx.translate(w / 2, cy); this.ctx.scale(s, s)
    this.mark(-262 * u, -104 * u, 142 * u, k)
    this.put('VARA', -84 * u, 14 * u, 140, { alpha: k, align: 'left' })
    this.ctx.restore()
    this.put('Compra o vende con claridad y control', w / 2, cy + 112 * u, this.fit('Compra o vende con claridad y control', 48, w * 0.86, 700), { weight: 700, alpha: a(0.35), align: 'center' })
    this.put('itsvara.com', w / 2, cy + 196 * u, 52, { weight: 800, color: MINT, alpha: a(0.55), align: 'center' })
    const last = this.get('outro')!
    const black = smooth((t - (last.end - last.start) + 0.4) / 0.35)
    if (black > 0) { this.ctx.globalAlpha = black; this.ctx.fillStyle = '#02040f'; this.ctx.fillRect(0, 0, w, h); this.ctx.globalAlpha = 1 }
  }
}
