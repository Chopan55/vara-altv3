/**
 * La ciudad de noche donde se comparan los precios.
 *
 *   torres claras       precio pedido de cada aviso parecido; el alto arranca en cero y es proporcional
 *   torre con pantalla  la propiedad, en la misma escala
 *   placas              una por aviso revisado
 *   edificios oscuros   decorado: no representan ningún dato
 */
import * as THREE from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { BEAT, planScenes, type Scene, type SceneId, type ShowcaseData } from './data'
import { clamp01, easeOut, expoOut, hit, lerp, seeded, smooth } from './math'

const TOWER_W = 1.3, SUBJECT_W = 2.7, GAP = 0.6
const MAX_CARDS = 160
const MINT = 0x6ee7b7, SUN = 0xfcd34d

const SKY = `
vec3 sky(vec3 d){
  float h = max(d.y, 0.);
  vec3 c = mix(vec3(.010,.018,.090), vec3(.001,.003,.018), pow(h, .42));
  float a = atan(d.x, -d.z);
  c += vec3(.085,.022,.15) * exp(-h*8.) * (.55 + .45*sin(a*1.5 + .6));
  c += vec3(.006,.060,.095) * exp(-h*11.) * (.5 + .5*sin(a*2.3 + 2.4));
  return c;
}
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }`

const FOG = `
vec3 haze(vec3 c, vec3 world, vec3 eye){
  float dist = length(world - eye);
  return mix(sky(normalize(vec3(world.x-eye.x, .02, world.z-eye.z))) * .85, c, exp(-dist*.0085));
}`

const BUILDING = {
  vertexShader: `
  attribute vec4 look; varying vec3 vWorld, vNormalW, vLocal; flat varying vec4 vLook; flat varying vec3 vSize;
  void main(){
    vSize = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
    vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.);
    vWorld = w.xyz; vLocal = position; vNormalW = normal; vLook = look;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`,
  // look: x = semilla, y = protagonismo (0 decorado, 1 aviso, 2 la propiedad), z = brillo, w = entrada
  fragmentShader: `uniform float time; varying vec3 vWorld, vNormalW, vLocal; flat varying vec4 vLook; flat varying vec3 vSize;
  ${SKY}${FOG}
  void main(){
    vec3 V = normalize(vWorld - cameraPosition), N = normalize(vNormalW);
    float fres = pow(1. - max(0., dot(-V, N)), 4.);
    float star = step(.5, vLook.y), own = step(1.5, vLook.y);
    vec3 glass = mix(vec3(.006,.010,.035), mix(vec3(.010,.028,.15), vec3(.012,.075,.085), own), star);
    vec3 c = glass + sky(reflect(V, N)) * (.35 + 1.6*fres) * (1. + star*1.4);
    if (abs(N.y) < .5) {
      float along = abs(N.x) > .5 ? vLocal.z*vSize.z : vLocal.x*vSize.x;
      float wide = abs(N.x) > .5 ? vSize.z : vSize.x;
      float up = vLocal.y*vSize.y;
      float cols = max(2., floor(wide / mix(.42,.27,star)));
      vec2 g = vec2((along/wide + .5)*cols, up / mix(.40,.30,star));
      vec2 id = floor(g), f = fract(g);
      vec2 aa = fwidth(g) * 1.2;
      vec2 e = smoothstep(vec2(.16)-aa, vec2(.16)+aa, f) * smoothstep(vec2(.16)-aa, vec2(.16)+aa, 1.-f);
      float pane = mix(e.x*e.y, .46, clamp(max(aa.x, aa.y)*1.1 - .25, 0., 1.));
      float r = h21(id + vLook.x*91.7 + N.xz*7.3), r2 = h21(id*1.7 + vLook.x*13.1);
      float lit = step(mix(.80,.50,star), r);
      vec3 warm = mix(vec3(1.,.55,.20), vec3(1.,.80,.50), r2);
      vec3 cool = mix(vec3(.18,.36,1.), vec3(.42,.72,1.), r2);
      vec3 mint = mix(vec3(.16,.95,.58), vec3(.9,.95,.62), r2*r2);
      vec3 w = mix(mix(warm, cool, step(.72, h21(vec2(vLook.x, 3.)))), mix(cool, mint, own), star);
      c += w * pane * lit * mix(.7, mix(1.15,.85,own), star) * (.35 + .65*r2) * vLook.z;
      c += w * pane * (1.-lit) * .05 * star;
      // Aristas de luz en las torres que cuentan un precio.
      float edge = min(abs(along/wide + .5), abs(.5 - along/wide)) * wide;
      c += mix(vec3(.25,.45,1.6), vec3(.35,1.7,1.05), own) * star * smoothstep(.055, .0, edge) * .9;
    } else {
      c += mix(vec3(.20,.42,1.6), vec3(.4,1.9,1.2), own) * star * .9;
    }
    // Al encenderse, una luz recorre la torre de abajo hacia arriba.
    c += mix(vec3(.2,.45,1.7), vec3(.10,.42,.27), own) * star * exp(-pow((vWorld.y - vLook.w)/.45, 2.)) * step(.01, vLook.w);
    gl_FragColor = vec4(haze(c, vWorld, cameraPosition), 1.);
  }`,
}

const FLOOR = {
  name: 'PisoMojado',
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, pulse: { value: 0 }, center: { value: new THREE.Vector2() }, ring: { value: 0 } },
  vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vWorld;
  void main(){ vUv = textureMatrix * vec4(position,1.); vWorld = (modelMatrix * vec4(position,1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float pulse, ring; uniform vec2 center; varying vec4 vUv; varying vec3 vWorld;
  ${SKY}${FOG}
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
  void main(){
    vec2 uv = vUv.xy / vUv.w;
    float n = noise(vWorld.xz*1.6), wet = smoothstep(.25,.75, noise(vWorld.xz*.35 + 4.));
    vec3 r = vec3(0.);
    // Reflejo estirado hacia la cámara, como en el asfalto mojado.
    for (int i=0;i<7;i++){ float k = float(i)/6.; r += texture2D(tDiffuse, uv + vec2((n-.5)*.010, (k-.35)*mix(.055,.012,wet))).rgb * (1.-.55*k); }
    r /= 5.1;
    vec3 V = normalize(cameraPosition - vWorld);
    float fres = .30 + .70*pow(1.-max(0.,V.y), 3.);
    vec3 c = vec3(.004,.007,.026)*(.6+.8*n) + r * fres * mix(.55,1.0,wet);
    vec2 g = abs(fract(vWorld.xz/4. + .5) - .5)*4.; vec2 a = fwidth(vWorld.xz)*1.2;
    float line = max(1.-smoothstep(0., a.x+.018, g.x), 1.-smoothstep(0., a.y+.018, g.y));
    float dist = length(vWorld.xz - center);
    c += vec3(.03,.07,.34) * line * exp(-dist*.035) * (.5 + pulse);
    c += vec3(.25,1.5,.95) * exp(-pow((dist - ring)/.35, 2.)) * exp(-ring*.09) * step(.01, ring);
    c += vec3(.02,.16,.12) * exp(-dist*.32);
    gl_FragColor = vec4(haze(c, vWorld, cameraPosition), 1.);
  }`,
}

/** Sin fotos, la pantalla lleva la marca. */
function brandScreen(aspect: number) {
  const c = document.createElement('canvas'); c.width = 768; c.height = Math.round(768 / aspect)
  const g = c.getContext('2d')!, h = c.height
  const bg = g.createLinearGradient(0, 0, 768, h); bg.addColorStop(0, '#1d9c78'); bg.addColorStop(1, '#0a1650')
  g.fillStyle = bg; g.fillRect(0, 0, 768, h)
  const k = (Math.min(768, h) * 0.5) / 48
  g.translate(384 - 25 * k, h / 2 - 22 * k); g.scale(k, k)
  g.strokeStyle = '#e8fff6'; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 5
  for (const p of ['M5 22 C3 14 7 7 13 5 C17 3 20 6 19 12 L25 40', 'M25 40 L40 5', 'M40 5 L47 17', 'M40 5 L30 7']) g.stroke(new Path2D(p))
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
}

export interface Projected { x: number; y: number; scale: number; visible: boolean }
export interface CityFrame { towers: (Projected & { grow: number; at: number })[]; median: Projected | null; subjectTop: Projected }

interface Key { t: number; p: [number, number, number]; to: [number, number, number]; fov: number; roll?: number }

export class City {
  readonly scene = new THREE.Scene()
  readonly subjectX: number
  readonly subjectH: number
  private plan: Scene[]
  private maxH: number
  private solid!: THREE.InstancedMesh
  private look!: THREE.InstancedBufferAttribute
  private rows: { x: number; h: number; w: number; at: number; index: number; subject: boolean }[] = []
  private rowHalf = 0
  private screen!: THREE.Mesh
  private screenH: number
  private cards!: THREE.InstancedMesh
  private cardSeed: { r: number; a: number; y: number; s: number; tower: number }[] = []
  private traffic!: THREE.InstancedMesh
  private cars: { x: number; z: number; dir: number; v: number; along: boolean; c: number }[] = []
  private floor!: Reflector
  private beam!: THREE.Mesh
  private band: THREE.Mesh | null = null
  private medianLine: THREE.Mesh | null = null
  private panels: THREE.Mesh[] = []
  private keys: Key[]
  private skyDome!: THREE.Mesh
  private wide: boolean

  constructor(private d: ShowcaseData, private width: number, private height: number, photos: { texture: THREE.Texture; aspect: number }[]) {
    this.wide = width > height
    this.plan = planScenes(d).scenes
    const max = Math.max(1, ...d.towers.map(t => t.value), d.band?.high ?? 0)
    this.maxH = this.wide ? 9 : 16
    const scale = this.maxH / max
    const own = d.towers.find(t => t.subject)
    // Sin comparación, el alto no representa ningún precio: medida fija.
    this.subjectH = own && d.towers.length > 1 ? Math.max(2.4, own.value * scale) : this.wide ? 6 : 8.5
    this.screenH = Math.min(this.wide ? 1.75 : 3.5, this.subjectH * 0.62)

    const list = d.towers.length ? d.towers : [{ value: 0, subject: true }]
    const total = list.reduce((a, t) => a + (t.subject ? SUBJECT_W : TOWER_W), 0) + GAP * (list.length - 1)
    this.rowHalf = total / 2
    const cmp = this.at('compare')
    let x = -total / 2, order = 0
    const others = list.filter(t => !t.subject).length
    // Las torres suben en corcheas; con pocos avisos, en negras.
    const step = others > 7 ? BEAT / 2 : BEAT
    this.subjectX = 0
    for (const t of list) {
      const w = t.subject ? SUBJECT_W : TOWER_W
      if (t.subject) this.subjectX = x + w / 2
      this.rows.push({ x: x + w / 2, h: t.subject ? this.subjectH : Math.max(0.1, t.value * scale), w, at: t.subject ? 0 : (cmp?.start ?? 0) + Math.min(order++ * step, 3), index: 0, subject: t.subject })
      x += w + GAP
    }
    if (!list.some(t => t.subject)) this.rows.push({ x: (this.subjectX = -total / 2 - GAP - SUBJECT_W / 2), h: this.subjectH, w: SUBJECT_W, at: 0, index: 0, subject: true })

    this.scene.background = new THREE.Color(0x02040f)
    this.buildSky(); this.buildSolid(); this.buildFloor(); this.buildScreen(photos); this.buildCards(); this.buildTraffic(); this.buildBand(scale)
    if (this.at('gallery')) this.buildPanels(photos)
    this.keys = this.path()
  }

  private at(id: SceneId) { return this.plan.find(s => s.id === id) }

  private buildSky() {
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec3 vD; ${SKY} void main(){ vec3 d = normalize(vD); vec3 c = sky(d);
        vec2 g = vec2(atan(d.x,-d.z)*60., d.y*70.); vec2 f = fract(g)-.5; float r = h21(floor(g));
        c += vec3(.7,.8,1.) * step(.975, r) * smoothstep(.16, 0., length(f)) * smoothstep(.08,.4,d.y) * fract(r*77.);
        gl_FragColor = vec4(c,1.); }`,
    }))
    this.scene.add(this.skyDome)
  }

  private buildSolid() {
    const rnd = seeded(23)
    const decor: { x: number; z: number; w: number; d: number; h: number }[] = []
    for (let gx = -22; gx <= 22; gx++) for (let gz = -26; gz <= 11; gz++) {
      const x = gx * 4 + (rnd() - 0.5) * 0.6, z = gz * 4 + (rnd() - 0.5) * 0.6
      // Avenida libre para las torres y la cámara.
      if (z > -5 && z < 34 && Math.abs(x) < this.rowHalf + 16) continue
      if (rnd() < 0.16) continue
      const far = clamp01((-z - 6) / 60)
      const tall = rnd() < 0.05 + far * 0.13 ? 9 + rnd() * 17 * (0.4 + far) : 1.2 + rnd() * (3 + far * 7)
      decor.push({ x, z, w: 2 + rnd() * 1.1, d: 2 + rnd() * 1.1, h: z > -14 && z < 0 ? Math.min(tall, 3.4) : tall })
    }
    const n = decor.length + this.rows.length
    const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0)
    this.look = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)
    geo.setAttribute('look', this.look)
    this.solid = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({ ...BUILDING, uniforms: { time: { value: 0 } } }), n)
    this.solid.frustumCulled = false
    const m = new THREE.Matrix4()
    decor.forEach((b, i) => { m.makeScale(b.w, b.h, b.d).setPosition(b.x, 0, b.z); this.solid.setMatrixAt(i, m); this.look.setXYZW(i, rnd(), 0, 0.5 + rnd() * 0.7, 0) })
    this.rows.forEach((r, i) => { r.index = decor.length + i; this.look.setXYZW(r.index, rnd(), r.subject ? 2 : 1, 1, 0) })
    this.scene.add(this.solid)
  }

  private buildFloor() {
    const size = Math.round(Math.min(1024, Math.max(this.width, this.height) * 0.5))
    this.floor = new Reflector(new THREE.PlaneGeometry(700, 700), {
      textureWidth: Math.round((size * this.width) / Math.max(this.width, this.height)), textureHeight: Math.round((size * this.height) / Math.max(this.width, this.height)),
      clipBias: 0.002, multisample: 0, shader: FLOOR,
    })
    this.floor.rotation.x = -Math.PI / 2
    this.scene.add(this.floor)
  }

  /** Pantalla gigante en la fachada con la foto del aviso (o la marca, si no hay fotos). */
  private buildScreen(photos: { texture: THREE.Texture; aspect: number }[]) {
    const w = SUBJECT_W * 0.9, h = this.screenH
    const geo = new THREE.PlaneGeometry(w, h)
    const map = photos[0]?.texture ?? brandScreen(w / h)
    if (photos[0]) {
      const a = w / h, pa = photos[0].aspect, uv = geo.attributes.uv as THREE.BufferAttribute
      for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + (uv.getX(i) - 0.5) * Math.min(1, a / pa), 0.5 + (uv.getY(i) - 0.5) * Math.min(1, pa / a))
    }
    this.screen = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, color: 0xffffff }))
    const y = this.subjectH - h / 2 - 0.3, z = SUBJECT_W * 0.42
    this.screen.position.set(this.subjectX, y, z)
    const frame = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.12, h + 0.12), new THREE.MeshBasicMaterial({ color: new THREE.Color(MINT).multiplyScalar(1.5) }))
    frame.position.set(this.subjectX, y, z - 0.012)
    this.scene.add(frame, this.screen)
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.5, 60, 24, 1, true), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: 0 } },
      vertexShader: 'varying vec2 vUv; varying float vF; void main(){ vUv = uv; vec4 p = modelViewMatrix*vec4(position,1.); vF = pow(abs(dot(normalize(normalMatrix*normal), normalize(-p.xyz))), 2.); gl_Position = projectionMatrix*p; }',
      fragmentShader: 'uniform float k; varying vec2 vUv; varying float vF; void main(){ gl_FragColor = vec4(vec3(.25,1.,.68)*k*vF*vF*pow(1.-vUv.y, 3.2)*.26, 1.); }',
    }))
    this.beam.position.set(this.subjectX, this.subjectH + 30, 0)
    this.scene.add(this.beam)
  }

  private buildCards() {
    const n = this.d.band ? Math.min(MAX_CARDS, this.d.reviewed) : 0
    const c = document.createElement('canvas'); c.width = 192; c.height = 240
    const g = c.getContext('2d')!
    const grad = g.createLinearGradient(0, 0, 192, 240); grad.addColorStop(0, '#5f7dff'); grad.addColorStop(1, '#1b2f9e')
    g.fillStyle = grad; g.beginPath(); g.roundRect(6, 6, 180, 228, 20); g.fill()
    g.strokeStyle = '#c4d2ff'; g.lineWidth = 5; g.stroke()
    // Casita: es un aviso cualquiera, sin datos inventados.
    g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.moveTo(96, 50); g.lineTo(150, 98); g.lineTo(136, 98); g.lineTo(136, 142); g.lineTo(56, 142); g.lineTo(56, 98); g.lineTo(42, 98); g.fill()
    g.globalAlpha = 0.6; g.fillRect(34, 170, 124, 14); g.fillRect(34, 196, 78, 14)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
    this.cards = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.8, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, alphaTest: 0.05 }), Math.max(1, n))
    this.cards.count = n
    this.cards.frustumCulled = false
    const rnd = seeded(5)
    const slots = this.rows.map((r, i) => ({ r, i })).filter(o => !o.r.subject)
    for (let i = 0; i < n; i++) this.cardSeed.push({ r: 3.2 + rnd() * 9, a: rnd() * Math.PI * 2, y: (rnd() - 0.42) * this.subjectH * 1.3, s: 0.75 + rnd() * 0.7, tower: i < slots.length ? slots[i].i : -1 })
    this.scene.add(this.cards)
  }

  private buildTraffic() {
    const rnd = seeded(77)
    for (let i = 0; i < 190; i++) {
      const along = rnd() > 0.35, dir = rnd() > 0.5 ? 1 : -1
      this.cars.push({ x: (rnd() - 0.5) * 150, z: along ? [6.6, 9.2, -6.6, 30, -22][Math.floor(rnd() * 5)] + dir * 0.55 : Math.round((rnd() - 0.5) * 30) * 4 + 2 + dir * 0.4, dir, v: 9 + rnd() * 12, along, c: rnd() })
    }
    const mat = new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })
    this.traffic = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.05, 0.09), mat, this.cars.length)
    this.traffic.frustumCulled = false
    this.cars.forEach((c, i) => this.traffic.setColorAt(i, c.dir > 0 ? new THREE.Color(3.2, 2.3, 1.3) : new THREE.Color(3, 0.32, 0.22)))
    this.scene.add(this.traffic)
  }

  private buildBand(scale: number) {
    const { band } = this.d
    if (!band) return
    const L = this.rowHalf * 2 + 4, y0 = band.low * scale, y1 = band.high * scale, z = 1.35
    this.band = new THREE.Mesh(new THREE.PlaneGeometry(L, Math.max(0.05, y1 - y0)), new THREE.MeshBasicMaterial({ color: MINT, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }))
    this.band.position.set(0, (y0 + y1) / 2, -1.2)
    const line = new THREE.BoxGeometry(L, 0.07, 0.07); line.translate(L / 2, 0, 0)
    this.medianLine = new THREE.Mesh(line, new THREE.MeshBasicMaterial({ color: new THREE.Color(SUN).multiplyScalar(1.9) }))
    this.medianLine.position.set(-L / 2, band.median * scale, z)
    this.scene.add(this.band, this.medianLine)
  }

  private buildPanels(photos: { texture: THREE.Texture; aspect: number }[]) {
    photos.slice(0, 6).forEach((p, i, all) => {
      const h = this.wide ? 3 : 3.4
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(h * p.aspect, h), new THREE.MeshBasicMaterial({ map: p.texture, side: THREE.DoubleSide }))
      mesh.userData.a = (i / all.length) * Math.PI * 2
      this.panels.push(mesh); this.scene.add(mesh)
    })
  }

  /** Recorrido de cámara: un solo plano continuo desde la pantalla hasta volver a entrar en ella. */
  private path(): Key[] {
    const sx = this.subjectX, H = this.subjectH, sy = H - this.screenH / 2 - 0.3, sz = SUBJECT_W * 0.42
    const fill = (this.screenH / 2 / Math.tan((40 * Math.PI) / 360)) * 0.8
    const v = !this.wide, R = this.rowHalf
    const first = this.at('price') ?? this.at('market') ?? this.at('compare') ?? this.at('gallery')!
    const rush = this.at('rush')!
    const k: Key[] = [
      { t: first.start, p: [sx, sy, sz + fill], to: [sx, sy, 0], fov: 40 },
      { t: first.start + 0.5, p: [sx + 1.2, sy - 0.3, sz + fill + 7], to: [sx, sy, 0], fov: 42, roll: 0.05 },
      { t: first.start + 2, p: [sx + (v ? 5 : 8), Math.max(2.4, H * 0.45), v ? 19 : 17], to: [sx - (v ? 0 : 4.2), H * (v ? 0.62 : 0.6), 0], fov: v ? 50 : 42 },
    ]
    const market = this.at('market'), cmp = this.at('compare'), num = this.at('number'), stats = this.at('stats')
    if (market && first.id !== 'market') k.push({ t: market.end, p: [sx - (v ? 9 : 10), H * 0.95, v ? 20 : 18], to: [sx - (v ? 0 : 3.5), H * 0.6, 0], fov: v ? 52 : 46, roll: -0.03 })
    if (cmp) {
      const mid = cmp.start + (cmp.end - cmp.start) * 0.32, over = cmp.start + (cmp.end - cmp.start) * 0.66
      k.push({ t: mid, p: [-R - 3, 1.5, v ? 10 : 9], to: [-R * 0.25, this.maxH * 0.36, 0], fov: v ? 62 : 54, roll: 0.03 })
      k.push({ t: over, p: [v ? -R * 0.7 : -6, this.maxH * 0.75, v ? 42 : 21], to: [v ? -0.3 : 0, this.maxH * 0.47, 0], fov: v ? 52 : 46 })
      k.push({ t: cmp.end, p: [v ? -R * 0.3 : -2, this.maxH * 0.6, v ? 47 : 22], to: [v ? 0 : 0, this.maxH * 0.49, 0], fov: v ? 50 : 45 })
    }
    if (num) k.push({ t: num.start + 1, p: [sx + (v ? 4.4 : 1), H * 0.75, v ? 17.5 : 16], to: [sx - (v ? 0 : 4.6), H * (v ? 0.98 : 0.8), 0], fov: v ? 50 : 42, roll: 0.02 }, { t: num.end, p: [sx + (v ? 6.5 : 4), H * 0.62, v ? 16 : 15], to: [sx - (v ? 0 : 4.6), H * (v ? 0.98 : 0.8), 0], fov: v ? 50 : 42 })
    if (stats) k.push({ t: stats.start + 1, p: [sx - (v ? 6 : 7), 1.6, v ? 17 : 13], to: [sx - (v ? 0 : 5), H * (v ? 0.86 : 0.72), 0], fov: v ? 58 : 50, roll: 0.06 }, { t: stats.end, p: [sx - (v ? 9 : 11), H * 1.3, v ? 14 : 12], to: [sx - (v ? 0 : 4.4), H * (v ? 0.86 : 0.75), 0], fov: v ? 54 : 46, roll: -0.04 })
    const gal = this.at('gallery')
    if (gal) k.push({ t: (gal.start + gal.end) / 2, p: [sx + 10, H * 0.7, 15], to: [sx, H * 0.55, 0], fov: v ? 58 : 46 }, { t: gal.end, p: [sx - 6, H * 0.9, 16], to: [sx, H * 0.6, 0], fov: v ? 56 : 46 })
    k.push({ t: rush.end - 0.7, p: [sx + 0.7, sy + 0.4, sz + fill + 5.5], to: [sx, sy, 0], fov: 40 }, { t: rush.end, p: [sx, sy, sz + fill * 0.62], to: [sx, sy, 0], fov: 40 })
    return k
  }

  /** Apertura sin fotos: la cámara vuela por la ciudad hasta la propiedad. */
  private flyIn(t: number, end: number) {
    const k = clamp01(t / end), sx = this.subjectX, H = this.subjectH
    const shot = Math.floor(t / 2), u = (t % 2) / 2
    const from: Key[] = [
      { t: 0, p: [sx + lerp(-46, -30, u), lerp(16, 12, u), 40], to: [sx, H * 0.6, 0], fov: 46 },
      { t: 0, p: [sx + lerp(16, 9, u), 1.2, lerp(28, 22, u)], to: [sx, H * 0.65, 0], fov: 60, roll: 0.05 },
      { t: 0, p: [sx + lerp(-13, -8, u), lerp(H * 1.7, H * 1.3, u), 15], to: [sx, H * 0.6, 0], fov: 50, roll: -0.05 },
      { t: 0, p: [sx + lerp(6, 2, u), H * 0.7, lerp(20, 11, u)], to: [sx, H * 0.7, 0], fov: 46 },
    ]
    return { ...from[Math.min(3, shot)], k }
  }

  private pose(t: number): Key {
    const k = this.keys
    if (t <= k[0].t) return t < k[0].t - 1e-4 ? this.flyIn(t, k[0].t) : k[0]
    let i = 0
    while (i < k.length - 2 && t > k[i + 1].t) i++
    const a = k[i], b = k[i + 1], h = b.t - a.t, u = clamp01((t - a.t) / h)
    const flat = (q: Key) => [...q.p, ...q.to, q.fov, q.roll ?? 0]
    const slope = (j: number, c: number) => {
      if (j === 0 || j === k.length - 1) return (flat(k[j === 0 ? 1 : j])[c] - flat(k[j === 0 ? 0 : j - 1])[c]) / (k[j === 0 ? 1 : j].t - k[j === 0 ? 0 : j - 1].t)
      const l = (flat(k[j])[c] - flat(k[j - 1])[c]) / (k[j].t - k[j - 1].t), r = (flat(k[j + 1])[c] - flat(k[j])[c]) / (k[j + 1].t - k[j].t)
      // Sin pasarse de largo en los extremos (media armónica).
      return l * r <= 0 ? 0 : (2 * l * r) / (l + r)
    }
    const A = flat(a), B = flat(b)
    const val = A.map((va, c) => {
      const m0 = slope(i, c) * h, m1 = slope(i + 1, c) * h, u2 = u * u, u3 = u2 * u
      return (2 * u3 - 3 * u2 + 1) * va + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * B[c] + (u3 - u2) * m1
    })
    return { t, p: [val[0], val[1], val[2]], to: [val[3], val[4], val[5]], fov: val[6], roll: val[7] }
  }

  draw(t: number, camera: THREE.PerspectiveCamera, beat: number, shake: number): CityFrame {
    const q = this.pose(t)
    camera.near = 0.3; camera.far = 700; camera.fov = q.fov
    const s = shake * 0.12
    camera.position.set(q.p[0] + Math.sin(t * 71) * s, Math.max(0.5, q.p[1] + Math.sin(t * 83 + 1) * s), q.p[2])
    camera.lookAt(q.to[0], q.to[1], q.to[2])
    camera.rotateZ(q.roll ?? 0)
    camera.updateProjectionMatrix(); camera.updateMatrixWorld()

    const m = new THREE.Matrix4(), o = new THREE.Object3D()
    const cmp = this.at('compare'), market = this.at('market'), rush = this.at('rush')!
    const grow = this.rows.map(r => (r.subject ? 1 : cmp ? expoOut((t - r.at) / 0.7) : 0))
    this.rows.forEach((r, i) => {
      const g = grow[i]
      m.makeScale(r.w, r.h, r.subject ? SUBJECT_W * 0.8 : TOWER_W).setPosition(r.x, g > 0 ? r.h * (g - 1) : -r.h - 1, 0)
      this.solid.setMatrixAt(r.index, m)
      const flash = r.subject ? 0.35 * beat : 0
      this.look.setZ(r.index, 0.85 + flash + (r.subject ? 0 : 1.6 * hit(t, r.at, 3.5)))
      const since = r.subject ? (t % 4) : t - r.at
      this.look.setW(r.index, since > 0 && since < 2 ? since * r.h * (r.subject ? 0.6 : 1.1) : 0)
    })
    this.solid.instanceMatrix.needsUpdate = true; this.look.needsUpdate = true

    // Placas: salen de la propiedad como una explosión, giran, y las parecidas caen y levantan su torre.
    const born = market?.start ?? 1e9
    this.cards.visible = t >= born && !!cmp && t < cmp.start + 3.6
    if (this.cards.visible) this.cardSeed.forEach((c, i) => {
      const out = expoOut((t - born - i * 0.0025) / 1.1), a = c.a + (t - born) * (2.6 / (1 + c.r * 0.35)) + (1 - out) * 1.8
      const x = this.subjectX + Math.sin(a) * c.r * out, z = Math.cos(a) * c.r * out * 0.9 + 0.5, y = Math.max(0.7, this.subjectH * 0.62 + c.y * out)
      o.position.set(x, y, z); o.rotation.set(Math.sin(t * 1.3 + i) * 0.15, a + Math.PI * (z < -40 ? 1 : 0), 0)
      let scale = c.s * out
      if (c.tower >= 0) {
        const r = this.rows[c.tower], fall = smooth((t - r.at + 0.75) / 0.75)
        o.position.lerp(new THREE.Vector3(r.x, 0.2, 0), fall * fall); o.position.y += Math.sin(fall * Math.PI) * 2.4
        o.rotation.y *= 1 - fall
        scale = lerp(scale, 1.7, smooth((t - born - 1) / 0.5)) * (t > r.at ? 0 : 1)
      } else scale *= 1 - smooth((t - born - 1.15 - (i % 9) * 0.03) / 0.45)
      o.scale.setScalar(Math.max(0.0001, scale)); o.updateMatrix(); this.cards.setMatrixAt(i, o.matrix)
    })
    this.cards.instanceMatrix.needsUpdate = true

    this.cars.forEach((c, i) => {
      const span = 150, s0 = ((c.x + c.dir * c.v * t + span * 10) % span) - span / 2, len = c.v * 0.13
      o.rotation.set(0, c.along ? 0 : Math.PI / 2, 0); o.scale.set(len, 1, 1)
      if (c.along) o.position.set(s0, 0.16, c.z); else o.position.set(c.z, 0.16, s0 - 40)
      if (!c.along && Math.abs(c.z) < this.rowHalf + 3 && o.position.z > -7 && o.position.z < 6) o.scale.setScalar(0.0001)
      o.updateMatrix(); this.traffic.setMatrixAt(i, o.matrix)
    })
    this.traffic.instanceMatrix.needsUpdate = true

    const gal = this.at('gallery')
    this.panels.forEach((p, i) => {
      const k = gal ? expoOut((t - gal.start - i * BEAT * 0.5) / 0.8) : 0
      const a = p.userData.a + (t - (gal?.start ?? 0)) * 0.55, r = (this.wide ? 6.4 : 5.2) * k
      p.visible = k > 0 && t < rush.end - 0.9
      p.position.set(this.subjectX + Math.sin(a) * r, this.subjectH * 0.5 + Math.sin(a * 2 + i) * 0.7, Math.cos(a) * r + 1)
      p.lookAt(camera.position); p.scale.setScalar(k * (0.6 + 0.4 * smooth((Math.cos(a) + 1) / 2)))
    })

    if (cmp && this.band && this.medianLine) {
      const from = cmp.start + (cmp.end - cmp.start) * 0.6
      const k = expoOut((t - from) / 0.9), gone = 1 - smooth((t - rush.start) / 0.5)
      this.medianLine.visible = k > 0.001 && gone > 0
      this.medianLine.scale.set(Math.max(0.001, k), gone, gone)
      ;(this.band.material as THREE.MeshBasicMaterial).opacity = 0.085 * smooth((t - from - 0.4) / 0.6) * gone
    }
    const first = this.keys[0].t
    ;(this.beam.material as THREE.ShaderMaterial).uniforms.k.value = smooth((t - first - 0.2) / 0.8) * (0.8 + 0.5 * beat) * (1 - smooth((t - rush.end + 1) / 0.6))
    ;(this.screen.material as THREE.MeshBasicMaterial).color.setScalar(1 - 0.12 * beat)
    const f = (this.floor.material as THREE.ShaderMaterial).uniforms
    f.pulse.value = beat; f.center.value.set(this.subjectX, 0)
    const from = [first, market?.start ?? -9, this.at('number')?.start ?? -9].filter(x => x <= t).pop()
    f.ring.value = from === undefined ? 0 : (t - from) * 26

    const project = (x: number, y: number, z: number): Projected => {
      const p = new THREE.Vector3(x, y, z), dist = p.distanceTo(camera.position)
      p.project(camera)
      return { x: (p.x * 0.5 + 0.5) * this.width, y: (0.5 - p.y * 0.5) * this.height, scale: 1 / (dist * Math.tan((q.fov * Math.PI) / 360)), visible: p.z < 1 && Math.abs(p.x) < 1.1 }
    }
    return {
      towers: this.rows.map((r, i) => ({ ...project(r.x, r.h * grow[i] + 0.25, 0), grow: easeOut(grow[i]), at: r.at })),
      median: this.medianLine ? project(-this.rowHalf - 0.6, this.medianLine.position.y, 1.35) : null,
      subjectTop: project(this.subjectX, this.subjectH, 0),
    }
  }

  dispose() {
    this.scene.traverse(x => { const y = x as THREE.Mesh; y.geometry?.dispose(); for (const mat of [y.material ?? []].flat()) (mat as THREE.Material).dispose() })
    this.floor.dispose()
  }
}
