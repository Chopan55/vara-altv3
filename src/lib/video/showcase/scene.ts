/**
 * Escena 3D del video (three.js). Determinística: `draw(t)` dibuja el instante t y nada más, así el reproductor
 * y la exportación cuadro por cuadro dan exactamente la misma imagen.
 *
 * Qué significa cada cosa:
 *   edificio       ilustración, no es el real (se aclara en pantalla)
 *   bloques fondo  un bloque por aviso revisado, todos iguales: su alto no significa nada
 *   torres         precio pedido de cada aviso que entró al rango; el alto arranca en cero
 *   franja / línea banda y mediana del análisis
 */
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { planScenes, type SceneId, type ShowcaseData } from './data'

const NIGHT = 0x070e33, NIGHT_SOFT = 0x111c58, BLUE = 0x6f8bff, MINT = 0x6ee7b7, SUN = 0xfcd34d
const TOWER_W = 0.95, SUBJECT_W = 1.7, GAP = 0.5
const MAX_BLOCKS = 240

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x))
export const smooth = (x: number) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10) }
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3)

/** Azar con semilla: el mismo análisis da siempre el mismo video. */
function seeded(seed: number) {
  let s = seed >>> 0
  return () => { s = (s + 0x6d2b79f5) | 0; let r = Math.imul(s ^ (s >>> 15), 1 | s); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296 }
}

export interface Projected { x: number; y: number }
export interface SceneFrame {
  /** Punto de anclaje en pantalla (px) del extremo de cada torre, en el orden de `data.towers`. */
  towers: (Projected & { grow: number })[]
  /** Mitad del ancho de una torre en pantalla. */
  towerHalf: number
  median: Projected | null
  low: Projected | null
  high: Projected | null
}

interface CamKey { t: number; az: number; el: number; dist: number; target: [number, number, number]; ox: number; oy: number }

export class ShowcaseScene {
  readonly canvas: HTMLCanvasElement
  private renderer: THREE.WebGLRenderer
  private composer: EffectComposer
  private scene = new THREE.Scene()
  private camera: THREE.PerspectiveCamera
  private keys: CamKey[]
  private start: Partial<Record<SceneId, number>> = {}
  private duration: number
  private floors: { group: THREE.Group; y: number }[] = []
  private subject = new THREE.Group()
  private subjectX = 0
  private unit: THREE.Object3D[] = []
  private towers: { mesh: THREE.Group; x: number; h: number; from: THREE.Vector3 }[] = []
  private blocks!: THREE.InstancedMesh
  private blockPos: THREE.Vector3[] = []
  private wave!: THREE.Mesh
  private skyline!: THREE.Group
  private dust!: THREE.Points
  private halo!: THREE.Mesh
  private band: THREE.Mesh | null = null
  private bandEdges: THREE.Mesh[] = []
  private median: THREE.Mesh | null = null
  private rowHalf = 0
  /** Alto del precio más alto que se muestra: más alto en vertical, que tiene lugar de sobra. */
  private maxH: number
  private scale: number
  private subjectH: number

  constructor(private data: ShowcaseData, private width: number, private height: number) {
    const plan = planScenes(data)
    this.duration = plan.duration
    for (const s of plan.scenes) this.start[s.id] = s.start

    this.renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(1)
    this.renderer.setSize(width, height, false)
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.15
    this.canvas = this.renderer.domElement
    this.camera = new THREE.PerspectiveCamera(30, width / height, 1, 900)

    const max = Math.max(1, ...data.towers.map(t => t.value), data.band?.high ?? 0)
    this.maxH = width > height ? 7.2 : 11.5
    this.scale = this.maxH / max
    const own = data.towers.find(t => t.subject)
    // Sin precio o sin avisos para comparar, el alto no representa nada: medida fija.
    this.subjectH = own && data.towers.length > 1 ? Math.max(1.6, own.value * this.scale) : width > height ? 5.2 : 7

    this.scene.background = new THREE.Color(NIGHT)
    this.scene.fog = new THREE.FogExp2(NIGHT, 0.017)
    this.lights()
    this.ground()
    this.layoutTowers()
    this.buildSubject()
    this.buildBand()
    this.buildBlocks()
    this.buildSkyline()
    this.buildDust()
    this.keys = this.cameraKeys()

    const target = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, samples: 4 })
    this.composer = new EffectComposer(this.renderer, target)
    this.composer.addPass(new RenderPass(this.scene, this.camera))
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(width / 2, height / 2), 0.55, 0.65, 0.72))
    this.composer.addPass(new OutputPass())
  }

  private lights() {
    this.scene.add(new THREE.HemisphereLight(0x9fb2ff, 0x0a1650, 1.5))
    const key = new THREE.DirectionalLight(0xdfe6ff, 2.2); key.position.set(6, 12, 9)
    const rim = new THREE.DirectionalLight(MINT, 1.1); rim.position.set(-9, 6, -6)
    this.scene.add(key, rim)
  }

  private ground() {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshStandardMaterial({ color: 0x0a1445, roughness: 0.85 }))
    plane.rotation.x = -Math.PI / 2
    plane.position.y = -0.02
    const grid = new THREE.GridHelper(160, 100, 0x2c4bff, 0x1b2a78)
    const m = grid.material as THREE.LineBasicMaterial
    m.transparent = true; m.opacity = 0.3
    // Halo azul bajo la propiedad.
    const c = document.createElement('canvas'); c.width = c.height = 256
    const g = c.getContext('2d')!
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 128)
    r.addColorStop(0, 'rgba(70,110,255,.75)'); r.addColorStop(0.4, 'rgba(44,75,255,.28)'); r.addColorStop(1, 'rgba(44,75,255,0)')
    g.fillStyle = r; g.fillRect(0, 0, 256, 256)
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(22, 22), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
    halo.rotation.x = -Math.PI / 2
    halo.position.y = 0.01
    this.halo = halo
    this.scene.add(plane, grid, halo)
  }

  /** Fila ordenada por precio, con la propiedad en su lugar. La propiedad queda en x = subjectX. */
  private layoutTowers() {
    const list = this.data.towers.length ? this.data.towers : [{ value: 0, subject: true }]
    const hasOwn = list.some(t => t.subject)
    const widths = list.map(t => (t.subject ? SUBJECT_W : TOWER_W))
    const total = widths.reduce((a, b) => a + b, 0) + GAP * (list.length - 1)
    const rnd = seeded(11)
    let x = -total / 2
    list.forEach((t, i) => {
      const cx = x + widths[i] / 2
      x += widths[i] + GAP
      if (t.subject) { this.subjectX = cx; this.towers.push({ mesh: new THREE.Group(), x: cx, h: this.subjectH, from: new THREE.Vector3() }); return }
      // Un aviso suelto no compara nada: alto fijo.
      const h = list.length > 1 ? Math.max(0.05, t.value * this.scale) : 1.2
      const g = new THREE.Group()
      const geo = new THREE.BoxGeometry(TOWER_W, 1, TOWER_W); geo.translate(0, 0.5, 0)
      const ghost = !this.data.band
      g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x3f5be0, emissive: 0x2c4bff, emissiveIntensity: 0.28, transparent: true, opacity: ghost ? 0.18 : 0.62, roughness: 0.25, metalness: 0.2, depthWrite: !ghost })))
      g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0xa3b8ff, transparent: true, opacity: 0.85 })))
      // Pisos marcados: líneas cada unidad de alto, para que se lea como edificio.
      const lines: number[] = []
      const step = 0.42 / h
      for (let y = step; y < 1; y += step) lines.push(-TOWER_W / 2, y, TOWER_W / 2 + 0.002, TOWER_W / 2, y, TOWER_W / 2 + 0.002)
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3))
      g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xa3b8ff, transparent: true, opacity: 0.28 })))
      this.scene.add(g)
      this.towers.push({ mesh: g, x: cx, h, from: new THREE.Vector3((rnd() - 0.5) * 16, 0, -6 - rnd() * 9) })
    })
    this.rowHalf = total / 2
    if (!hasOwn) this.subjectX = -total / 2 - GAP - SUBJECT_W / 2
  }

  private buildSubject() {
    const { kind } = this.data
    if (kind === 'house' || kind === 'lot') this.buildHouse(kind === 'lot')
    else this.buildTowerBlock()
    this.subject.position.x = this.subjectX
    this.scene.add(this.subject)
  }

  private buildTowerBlock() {
    const n = Math.max(6, Math.round(this.subjectH / 0.46))
    const fh = this.subjectH / n
    const W = SUBJECT_W * 0.82, D = 1.25
    const rnd = seeded(7)
    const unitFloor = Math.round(n * 0.6)
    const wall = new THREE.MeshStandardMaterial({ color: 0xd8e0ff, roughness: 0.6 })
    const core = new THREE.MeshStandardMaterial({ color: 0x1a2768, roughness: 0.35, metalness: 0.3 })
    const rail = new THREE.MeshStandardMaterial({ color: 0x9db4ff, transparent: true, opacity: 0.28, roughness: 0.1, depthWrite: false })
    const lit = [0xffd9a0, 0xffe7bf, 0xffc878].map(c => new THREE.MeshStandardMaterial({ color: 0x20180a, emissive: c, emissiveIntensity: 0.85 }))
    const off = new THREE.MeshStandardMaterial({ color: 0x24357f, roughness: 0.15, metalness: 0.5 })
    const own = new THREE.MeshStandardMaterial({ color: 0x0d3b30, emissive: MINT, emissiveIntensity: 1.5 })
    const pane = new THREE.BoxGeometry(W / 4 - 0.07, fh * 0.6, 0.02)
    const side = new THREE.BoxGeometry(0.02, fh * 0.5, D / 3 - 0.12)
    for (let i = 0; i < n; i++) {
      const g = new THREE.Group()
      const mine = i === unitFloor
      const body = new THREE.Mesh(new THREE.BoxGeometry(W, fh * 0.9, D), core); body.position.y = fh * 0.5
      const slab = new THREE.Mesh(new THREE.BoxGeometry(W + 0.08, fh * 0.1, D + 0.08), wall); slab.position.y = fh * 0.05
      g.add(body, slab)
      const pick = () => (mine ? own : rnd() > 0.52 ? lit[Math.floor(rnd() * 3)] : off)
      for (let c = 0; c < 4; c++) for (const z of [1, -1]) {
        const w = new THREE.Mesh(pane, pick()); w.position.set((c - 1.5) * (W / 4), fh * 0.52, z * (D / 2 + 0.005)); g.add(w)
      }
      for (let c = 0; c < 3; c++) for (const x of [1, -1]) {
        const w = new THREE.Mesh(side, pick()); w.position.set(x * (W / 2 + 0.005), fh * 0.52, (c - 1) * (D / 3)); g.add(w)
      }
      if (i > 0) {
        const deck = new THREE.Mesh(new THREE.BoxGeometry(W * 0.92, fh * 0.08, 0.26), wall); deck.position.set(0, fh * 0.06, D / 2 + 0.15)
        const glass = new THREE.Mesh(new THREE.BoxGeometry(W * 0.92, fh * 0.32, 0.015), rail); glass.position.set(0, fh * 0.26, D / 2 + 0.275)
        g.add(deck, glass)
      }
      if (mine) {
        const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(W + 0.2, fh * 1.06, D + 0.62)), new THREE.LineBasicMaterial({ color: MINT, transparent: true }))
        frame.position.set(0, fh * 0.53, 0.1)
        g.add(frame); this.unit.push(frame)
      }
      g.position.y = i * fh
      this.subject.add(g)
      this.floors.push({ group: g, y: i * fh })
    }
    // Remate.
    const top = new THREE.Group()
    const cap = new THREE.Mesh(new THREE.BoxGeometry(W + 0.1, 0.06, D + 0.1), wall)
    top.add(cap); top.position.y = this.subjectH
    this.subject.add(top); this.floors.push({ group: top, y: this.subjectH })
  }

  /** Casa o lote: va sobre una base cuyo alto es el precio, igual que las torres. */
  private buildHouse(lot: boolean) {
    const houseH = lot ? 0.25 : 1.25
    const baseH = Math.max(0.3, this.subjectH - houseH)
    const mk = (geo: THREE.BufferGeometry, mat: THREE.Material, y: number, z = 0, x = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m }
    const base = new THREE.Group()
    const mint = new THREE.MeshStandardMaterial({ color: 0x14606a, emissive: MINT, emissiveIntensity: 0.22, transparent: true, opacity: 0.85 })
    const box = new THREE.BoxGeometry(SUBJECT_W, baseH, 1.5)
    base.add(mk(box, mint, baseH / 2))
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(box), new THREE.LineBasicMaterial({ color: MINT, transparent: true })); edges.position.y = baseH / 2
    base.add(edges); this.unit.push(edges)
    const top = new THREE.Group()
    top.position.y = baseH
    top.add(mk(new THREE.BoxGeometry(SUBJECT_W, 0.06, 1.5), new THREE.MeshStandardMaterial({ color: 0x1f8a5f, roughness: 0.9 }), 0.03))
    const wall = new THREE.MeshStandardMaterial({ color: 0xe6ebff, roughness: 0.6 })
    if (!lot) {
      const glow = new THREE.MeshStandardMaterial({ color: 0x20180a, emissive: 0xffd9a0, emissiveIntensity: 1 })
      top.add(mk(new THREE.BoxGeometry(1.15, 0.6, 0.85), wall, 0.36, -0.12))
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.0, 0.92, 0.5, 4), new THREE.MeshStandardMaterial({ color: 0x3f56c4, roughness: 0.5 }))
      roof.rotation.y = Math.PI / 4; roof.position.set(0, 0.91, -0.12); roof.scale.z = 0.8
      top.add(roof)
      for (const x of [-0.34, 0.34]) top.add(mk(new THREE.BoxGeometry(0.26, 0.24, 0.02), glow, 0.4, 0.31, x))
      top.add(mk(new THREE.BoxGeometry(0.2, 0.38, 0.02), new THREE.MeshStandardMaterial({ color: 0x121f63 }), 0.25, 0.31))
    } else for (const [x, z] of [[-0.8, -0.7], [0.8, -0.7], [-0.8, 0.7], [0.8, 0.7]]) top.add(mk(new THREE.BoxGeometry(0.05, 0.25, 0.05), wall, 0.12, z, x))
    this.subject.add(base, top)
    this.floors.push({ group: base, y: 0 }, { group: top, y: baseH })
  }

  private buildBand() {
    const b = this.data.band
    if (!b) return
    const w = this.rowHalf * 2 + 1.2
    const lo = b.low * this.scale, hi = b.high * this.scale
    this.band = new THREE.Mesh(new THREE.PlaneGeometry(w, hi - lo), new THREE.MeshBasicMaterial({ color: BLUE, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }))
    this.band.position.set(0, (lo + hi) / 2, -0.95)
    this.scene.add(this.band)
    for (const y of [lo, hi]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.025, 0.025), new THREE.MeshBasicMaterial({ color: 0xa3b8ff, transparent: true, opacity: 0 }))
      m.position.set(0, y, -0.94); this.bandEdges.push(m); this.scene.add(m)
    }
    this.median = new THREE.Mesh(new THREE.BoxGeometry(w, 0.055, 0.055), new THREE.MeshBasicMaterial({ color: SUN, transparent: true, opacity: 0 }))
    this.median.position.set(0, b.median * this.scale, 1.0)
    this.scene.add(this.median)
  }

  private buildBlocks() {
    // Un bloque por aviso revisado que no terminó siendo torre.
    const n = Math.min(MAX_BLOCKS, Math.max(0, this.data.reviewed - this.data.used))
    const geo = new THREE.BoxGeometry(0.7, 0.34, 0.7); geo.translate(0, 0.17, 0)
    this.blocks = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }), Math.max(1, n))
    this.blocks.count = n
    this.blocks.frustumCulled = false
    const rnd = seeded(3)
    const cols = Math.max(6, Math.ceil(Math.sqrt(n * 1.7)))
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / cols), col = i % cols
      this.blockPos.push(new THREE.Vector3((col - (cols - 1) / 2) * 1.55 + (rnd() - 0.5) * 0.35, 0, -3.2 - row * 1.55 + (rnd() - 0.5) * 0.35))
    }
    this.scene.add(this.blocks)
    this.wave = new THREE.Mesh(new THREE.PlaneGeometry(60, 0.14), new THREE.MeshBasicMaterial({ color: MINT, transparent: true, opacity: 0, depthWrite: false }))
    this.wave.rotation.x = -Math.PI / 2; this.wave.position.y = 0.36
    this.scene.add(this.wave)
  }

  /** Siluetas lejanas del comienzo: ambiente, no datos. Se van antes de mostrar avisos. */
  private buildSkyline() {
    this.skyline = new THREE.Group()
    const rnd = seeded(21)
    const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0)
    const mat = new THREE.MeshStandardMaterial({ color: NIGHT_SOFT, roughness: 0.8, transparent: true })
    const N = 260
    const boxes = new THREE.InstancedMesh(geo, mat, N)
    const pts: number[] = []
    const m = new THREE.Matrix4()
    for (let i = 0; i < N; i++) {
      const a = rnd() * Math.PI * 2, r = 13 + rnd() * 26
      // Ninguna en el sector por donde pasa la cámara: taparía la propiedad.
      const phi = Math.atan2(Math.cos(a), Math.sin(a))
      if (phi > -1.75 && phi < 1.45) { m.makeScale(0, 0, 0); boxes.setMatrixAt(i, m); continue }
      const w = 1.2 + rnd() * 1.6, h = 1.2 + rnd() * rnd() * 9
      const x = Math.cos(a) * r, z = Math.sin(a) * r
      m.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion(), new THREE.Vector3(w, h, w))
      boxes.setMatrixAt(i, m)
      for (let k = 0; k < h * 5; k++) {
        const s = rnd() > 0.5
        pts.push(x + (s ? (rnd() - 0.5) * w * 0.8 : Math.sign(-x) * (w / 2 + 0.02)), 0.3 + rnd() * (h - 0.4), z + (s ? Math.sign(-z) * (w / 2 + 0.02) : (rnd() - 0.5) * w * 0.8))
      }
    }
    boxes.frustumCulled = false
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
    this.skyline.add(boxes, new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffdca8, size: 0.13, transparent: true, opacity: 0.8 })))
    this.scene.add(this.skyline)
  }

  private buildDust() {
    const rnd = seeded(5), p: number[] = []
    for (let i = 0; i < 260; i++) p.push((rnd() - 0.5) * 30, rnd() * 12, (rnd() - 0.5) * 24)
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    this.dust = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xa7f3d0, size: 0.045, transparent: true, opacity: 0.55, depthWrite: false }))
    this.scene.add(this.dust)
  }

  /** Recorrido de cámara. ox/oy corren el centro de la escena (fracción de pantalla) para dejarle lugar al texto. */
  private cameraKeys(): CamKey[] {
    const wide = this.width > this.height
    const s = this.start, sx = this.subjectX, H = this.subjectH
    const end = this.duration
    const ox = wide ? 0.2 : 0, oy = wide ? 0 : 0.13
    const vfov = (this.camera.fov * Math.PI) / 180
    const aspect = this.width / this.height
    // Distancia para que algo de ese ancho y alto entre en la porción libre de la pantalla.
    const fit = (w: number, h: number, fw: number, fh: number) => Math.max(w / fw / (2 * Math.tan(vfov / 2) * aspect), h / fh / (2 * Math.tan(vfov / 2)))
    const near = fit(3.4, H * 1.25, wide ? 0.5 : 0.95, wide ? 0.95 : 0.62)
    const rowW = this.rowHalf * 2 + 0.8
    const row = fit(rowW, this.maxH + 1, wide ? 0.54 : 0.95, wide ? 0.8 : 0.5) + 1
    const c: [number, number, number] = [sx, H * 0.5, 0]
    const mid: [number, number, number] = [0, this.maxH * 0.46, 0]
    const cmp = s.compare ?? s.nobase!
    const after = s.number ?? cmp + 4.4
    const k: CamKey[] = [
      { t: 0, az: -1.15, el: 0.62, dist: near * 2.1, target: [sx, H * 0.35, 0], ox: 0, oy: wide ? 0.02 : 0.1 },
      { t: s.facts!, az: -0.5, el: 0.2, dist: near * 1.06, target: c, ox, oy },
      { t: s.highlights ?? s.scan!, az: 0.55, el: 0.13, dist: near * 0.98, target: c, ox, oy },
    ]
    if (s.highlights !== undefined) k.push({ t: s.scan!, az: 0.8, el: 0.24, dist: near * 0.72, target: [sx, H * 0.62, 0], ox, oy })
    k.push(
      { t: s.scan! + 1.5, az: 0.12, el: 0.6, dist: row * 1.05, target: [0, 0.6, -4], ox: wide ? 0.12 : 0, oy: wide ? 0.04 : 0.1 },
      { t: cmp + 0.6, az: 0.05, el: 0.42, dist: row * 1.02, target: [0, 2, -1.5], ox: wide ? 0.215 : 0, oy },
      { t: cmp + 2.6, az: -0.06, el: 0.1, dist: row, target: mid, ox: wide ? 0.215 : 0, oy },
      { t: after, az: 0.07, el: 0.09, dist: row * 0.98, target: mid, ox: wide ? 0.215 : 0, oy },
    )
    if (s.number !== undefined) k.push({ t: s.verdict!, az: 0.2, el: 0.12, dist: row * (wide ? 1 : 0.94), target: wide ? mid : [sx * 0.35, this.maxH * 0.44, 0], ox: wide ? 0.215 : 0, oy })
    k.push(
      { t: s.verdict! + 1.6, az: -0.42, el: 0.12, dist: near * 1.12, target: c, ox, oy },
      { t: s.outro!, az: -0.15, el: 0.2, dist: near * 1.2, target: c, ox, oy },
      { t: end, az: 0.15, el: 0.5, dist: near * 2, target: [sx, H * 0.3, 0], ox: 0, oy: 0.12 },
    )
    return k
  }

  /** Curva suave entre puntos (Hermite monótona): sin frenadas en cada cambio de escena. */
  private at(t: number, get: (k: CamKey) => number): number {
    const k = this.keys
    let i = 0
    while (i < k.length - 2 && t > k[i + 1].t) i++
    const slope = (j: number) => {
      if (j <= 0 || j >= k.length - 1) return 0
      const d0 = (get(k[j]) - get(k[j - 1])) / (k[j].t - k[j - 1].t), d1 = (get(k[j + 1]) - get(k[j])) / (k[j + 1].t - k[j].t)
      return d0 * d1 <= 0 ? 0 : (2 * d0 * d1) / (d0 + d1)
    }
    const a = k[i], b = k[i + 1], h = b.t - a.t
    const u = clamp01((t - a.t) / h), u2 = u * u, u3 = u2 * u
    return (2 * u3 - 3 * u2 + 1) * get(a) + (u3 - 2 * u2 + u) * h * slope(i) + (-2 * u3 + 3 * u2) * get(b) + (u3 - u2) * h * slope(i + 1)
  }

  draw(t: number): SceneFrame {
    const s = this.start
    const scan = s.scan!, cmp = s.compare ?? s.nobase!, verdict = s.verdict!

    // Cámara
    const az = this.at(t, k => k.az), el = this.at(t, k => k.el), d = this.at(t, k => k.dist)
    const tx = this.at(t, k => k.target[0]), ty = this.at(t, k => k.target[1]), tz = this.at(t, k => k.target[2])
    this.camera.position.set(tx + Math.sin(az) * Math.cos(el) * d, ty + Math.sin(el) * d, tz + Math.cos(az) * Math.cos(el) * d)
    this.camera.lookAt(tx, ty, tz)
    const { width: w, height: h } = this
    this.camera.setViewOffset(w, h, -this.at(t, k => k.ox) * w, -this.at(t, k => k.oy) * h, w, h)
    ;(this.scene.fog as THREE.FogExp2).density = 0.36 / Math.max(14, d)

    // El edificio se arma piso por piso.
    this.floors.forEach(({ group, y }, i) => {
      const p = easeOut((t - 0.15 - (i / this.floors.length) * 1.7) / 0.8)
      group.visible = p > 0
      group.position.y = y + (1 - p) * 3.2
      group.scale.set(0.4 + 0.6 * p, 1, 0.4 + 0.6 * p)
    })
    const pulse = 0.65 + 0.35 * Math.sin(t * 3.2)
    for (const o of this.unit) ((o as THREE.LineSegments).material as THREE.LineBasicMaterial).opacity = smooth((t - 2.4) / 0.6) * pulse

    // Ambiente del comienzo.
    const sky = 1 - smooth((t - scan + 0.7) / 1.3)
    this.skyline.visible = sky > 0.01
    this.skyline.scale.y = Math.max(0.01, sky)

    // Avisos revisados: aparecen y los recorre una luz.
    const inScan = smooth((t - scan) / 0.9)
    const waveZ = 1 - (t - scan - 0.5) * 9
    const fade = smooth((t - cmp - 0.4) / 1.6)
    this.blocks.visible = inScan > 0
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(), dim = new THREE.Color(0x22358f), hot = new THREE.Color(MINT)
    this.blockPos.forEach((p, i) => {
      const up = easeOut((t - scan - 0.15 - (-p.z) * 0.03) / 0.5) * (1 - 0.55 * fade)
      m.compose(p, q, new THREE.Vector3(1, Math.max(0.001, up), 1))
      this.blocks.setMatrixAt(i, m)
      this.blocks.setColorAt(i, col.copy(dim).lerp(hot, Math.exp(-Math.pow((p.z - waveZ) / 1.1, 2)) * 0.9 * (1 - fade)))
    })
    this.blocks.instanceMatrix.needsUpdate = true
    if (this.blocks.instanceColor) this.blocks.instanceColor.needsUpdate = true
    this.wave.position.z = waveZ
    ;(this.wave.material as THREE.MeshBasicMaterial).opacity = t > scan + 0.4 && waveZ > -20 ? 0.9 : 0

    // Los parecidos salen del fondo, ocupan su lugar en la fila y crecen hasta su precio.
    const hide = smooth((t - verdict) / 1.1)
    this.halo.position.x = this.subjectX * (1 - smooth((t - scan) / 1.5) * (1 - hide))
    const grows = this.towers.map((tw, i) => {
      if (this.data.towers[i]?.subject || !this.data.towers.length) return smooth((t - cmp - 1.9) / 0.5)
      const lag = (i / this.towers.length) * 0.9
      const show = easeOut((t - scan - 1.5 - lag * 0.4) / 0.6)
      const move = smooth((t - cmp - lag * 0.5) / 1.1)
      const grow = smooth((t - cmp - 0.8 - lag) / 1.0)
      tw.mesh.visible = show > 0 && hide < 0.995
      tw.mesh.position.set(THREE.MathUtils.lerp(tw.from.x, tw.x, move), 0, THREE.MathUtils.lerp(tw.from.z, 0, move))
      tw.mesh.scale.set(1, Math.max(0.001, THREE.MathUtils.lerp(0.5 * show, tw.h, grow) * (1 - hide)), 1)
      return grow
    })

    const vis = (from: number) => smooth((t - cmp - from) / 0.7) * (1 - hide)
    if (this.band && this.median) {
      const open = vis(2.7), med = vis(3.3)
      ;(this.band.material as THREE.MeshBasicMaterial).opacity = 0.2 * open
      this.band.scale.x = Math.max(0.001, open)
      for (const e of this.bandEdges) { (e.material as THREE.MeshBasicMaterial).opacity = 0.7 * open; e.scale.x = Math.max(0.001, open) }
      ;(this.median.material as THREE.MeshBasicMaterial).opacity = med
      this.median.scale.x = Math.max(0.001, med)
    }
    this.dust.rotation.y = t * 0.02
    this.dust.position.y = t * 0.05

    this.composer.render()

    this.camera.updateMatrixWorld()
    const project = (x: number, y: number, z: number): Projected => {
      const v = new THREE.Vector3(x, y, z).project(this.camera)
      return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h }
    }
    const b = this.data.band
    const edge = this.rowHalf + 0.6
    const a0 = project(0, 0, TOWER_W / 2), a1 = project(TOWER_W / 2, 0, TOWER_W / 2)
    return {
      towers: this.data.towers.map((_, i) => ({ ...project(this.towers[i].x, this.towers[i].h, 0), grow: grows[i] })),
      towerHalf: Math.abs(a1.x - a0.x),
      median: b ? project(-edge, b.median * this.scale, 1) : null,
      low: b ? project(-edge, b.low * this.scale, -0.94) : null,
      high: b ? project(-edge, b.high * this.scale, -0.94) : null,
    }
  }

  dispose() {
    this.scene.traverse(o => {
      const m = o as THREE.Mesh
      m.geometry?.dispose()
      for (const x of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) x.dispose()
    })
    this.composer.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }
}
