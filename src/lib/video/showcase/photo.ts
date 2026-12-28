/**
 * Una foto del aviso convertida en escena: cada punto se aleja según su profundidad y la cámara entra en ella.
 * El texto vive adentro, a la distancia más lejana en la que todavía se lee, así los muebles pasan por delante.
 */
import * as THREE from 'three'
import { easeOut, expoOut, hit, lerp, seeded } from './math'

/** Profundidad relativa: 1 = cerca, 0 = lejos. */
export interface DepthMap { width: number; height: number; data: Float32Array }
export interface ShowcasePhoto { image: CanvasImageSource & { width: number; height: number }; depth: DepthMap }

const HALF = Math.tan((55 / 2) * (Math.PI / 180))
const NEAR = 1, FAR = 7
const zOf = (d: number) => 1 / (d * (1 / NEAR - 1 / FAR) + 1 / FAR)

export function sample(m: DepthMap, u: number, v: number) {
  const x = Math.max(0, Math.min(m.width - 1.001, u * (m.width - 1))), y = Math.max(0, Math.min(m.height - 1.001, v * (m.height - 1)))
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0
  const at = (i: number, j: number) => m.data[j * m.width + i]
  return (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy
}

/** Cuánta foto queda bien lejos: las de balcón, patio o frente dan alto; las de interior, bajo. */
export function openness(m: DepthMap) {
  let far = 0
  for (const d of m.data) if (d < 0.04) far++
  return far / m.data.length
}

/** Sin mapa real: un ambiente típico, con fondo al centro y piso, techo y paredes que vienen hacia la cámara. */
export function roomDepth(width = 96, height = 72): DepthMap {
  const data = new Float32Array(width * height)
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const u = (x / (width - 1)) * 2 - 1, v = (y / (height - 1)) * 2 - 1.1
    const edge = Math.pow(Math.pow(Math.abs(u), 3) + Math.pow(Math.abs(v), 3), 1 / 3)
    data[y * width + x] = Math.min(1, Math.max(0, (edge - 0.25) * 0.75 + Math.max(0, v) * 0.15))
  }
  return { width, height, data }
}

const PHOTO = {
  vertexShader: `varying vec2 vUv; varying float vZ; void main(){ vUv = uv; vZ = -position.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D map; uniform float reveal, wave, dim; varying vec2 vUv; varying float vZ;
  void main(){
    vec3 c = texture2D(map, vUv).rgb;
    // Luminosa y con color: la foto es la protagonista.
    float l = dot(c, vec3(.2126,.7152,.0722));
    c = mix(vec3(l), c, 1.16); c = mix(c, c*c*(3.-2.*c), .28); c += .045*sqrt(max(c, 0.))*(1.-l);
    c *= mix(vec3(.90,.96,1.10), vec3(1.05,1.0,.94), smoothstep(.02,.5,l)) * dim;
    c = mix(c, .62 + .3*tanh((c-.62)/.45), step(.62, c));
    float d = (vZ - 1.) / 6.;
    // Barrido de VARA: primero se ven las curvas de profundidad, después aparece la foto.
    float w = fwidth(vZ) * 1.4;
    float line = 1. - smoothstep(0., w + .006, abs(fract(vZ*5. + .25) - .5) / 5.);
    vec3 scan = vec3(.004,.010,.045) + vec3(.13,.80,.47) * line * (.25 + .5*l) + c*.05;
    // Donde ya no hay relieve (cielo), una grilla fina.
    vec2 g = abs(fract(vUv*vec2(28.,21.)) - .5); scan += vec3(.04,.26,.20) * step(.93, d) * smoothstep(.47,.5, max(g.x,g.y));
    float front = smoothstep(reveal, reveal - .07, d);
    c = mix(scan, c, front);
    c += vec3(.25,1.3,.8) * exp(-pow((d - reveal)/.018, 2.)) * step(reveal, 1.2) * (1. - smoothstep(.75,.95,d));
    c += vec3(.20,.9,.6) * exp(-pow((d - wave)/.022, 2.)) * .10 * (1. - smoothstep(.75,.95,d));
    gl_FragColor = vec4(c, 1.);
  }`,
}

export class PhotoWorld {
  readonly texture: THREE.Texture
  readonly open: number
  private geometry: THREE.BufferGeometry
  readonly aspect: number

  constructor(private photo: ShowcasePhoto) {
    this.aspect = photo.image.width / photo.image.height
    this.texture = new THREE.CanvasTexture(photo.image as HTMLCanvasElement)
    this.texture.colorSpace = THREE.SRGBColorSpace
    this.texture.anisotropy = 4
    this.open = openness(photo.depth)
    const nx = 360, ny = Math.round(nx / this.aspect)
    const pos = new Float32Array((nx + 1) * (ny + 1) * 3), uv = new Float32Array((nx + 1) * (ny + 1) * 2)
    const index = new Uint32Array(nx * ny * 6)
    let k = 0
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const u = i / nx, v = j / ny, z = zOf(sample(photo.depth, u, v)), n = j * (nx + 1) + i
      // El borde se estira hacia afuera para que nunca se vea dónde termina la foto.
      const out = i === 0 || j === 0 || i === nx || j === ny ? 1.7 : 1
      pos.set([(u * 2 - 1) * HALF * this.aspect * z * out, (1 - v * 2) * HALF * z * out, -z], n * 3)
      uv.set([Math.min(0.998, Math.max(0.002, u)), 1 - Math.min(0.998, Math.max(0.002, v))], n * 2)
      if (i < nx && j < ny) { index.set([n, n + nx + 1, n + 1, n + 1, n + nx + 1, n + nx + 2], k); k += 6 }
    }
    this.geometry = new THREE.BufferGeometry()
    this.geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    this.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    this.geometry.setIndex(new THREE.BufferAttribute(index, 1))
  }

  mesh() {
    const material = new THREE.ShaderMaterial({ ...PHOTO, uniforms: { map: { value: this.texture }, reveal: { value: 2 }, wave: { value: -1 }, dim: { value: 1 } }, side: THREE.DoubleSide })
    return new THREE.Mesh(this.geometry, material)
  }

  /** Parte de un rectángulo (en ángulos de la cámara original) que queda a la vista a la distancia `z`. */
  visible(cx: number, cy: number, hw: number, hh: number, z: number) {
    let ok = 0, n = 0
    for (let j = 0; j < 9; j++) for (let i = 0; i < 17; i++) {
      const x = cx + ((i / 16) * 2 - 1) * hw, y = cy + ((j / 8) * 2 - 1) * hh
      n++
      if (zOf(sample(this.photo.depth, (x / (HALF * this.aspect) + 1) / 2, (1 - y / HALF) / 2)) > z * 0.99) ok++
    }
    return ok / n
  }

  dispose() { this.texture.dispose(); this.geometry.dispose() }
}

/** Texto grande dibujado una sola vez, con sombra para que se lea sobre cualquier foto. */
export function textTexture(big: string, sub: string | undefined, font: string, wide: boolean) {
  const c = document.createElement('canvas'); c.width = 2048
  const g = c.getContext('2d')!
  const words = big.split(' ')
  // Dos renglones si las palabras son largas y el formato es angosto.
  const split = !wide && words.length > 1 && big.length > 8
  const at = words.length > 2 ? Math.ceil(words.length / 2) : 1
  const lines = split ? [words.slice(0, at).join(' '), words.slice(at).join(' ')] : [big]
  const measure = (s: number) => { g.font = `900 ${s}px ${font}`; g.letterSpacing = `${-s * 0.045}px`; return Math.max(...lines.map(l => g.measureText(l).width)) }
  const size = Math.min(wide ? 430 : 640, (400 * 1840) / measure(400))
  const step = size * 0.9, subSize = sub ? Math.min(150, Math.max(104, size * 0.24)) : 0
  c.height = Math.ceil(size * 0.95 + step * (lines.length - 1) + (sub ? subSize * 1.75 : 0) + 130)
  measure(size)
  g.textAlign = 'center'; g.fillStyle = '#fff'
  const paint = (blur: number, color: string) => {
    g.shadowBlur = blur; g.shadowColor = color
    g.font = `900 ${size}px ${font}`; g.letterSpacing = `${-size * 0.045}px`
    lines.forEach((l, i) => g.fillText(l, 1024, 40 + size * 0.8 + i * step))
    if (sub) { g.font = `800 ${subSize}px ${font}`; g.letterSpacing = '0px'; g.fillStyle = '#a7f3d0'; g.fillText(sub, 1024, 40 + size * 0.95 + (lines.length - 1) * step + subSize * 1.05); g.fillStyle = '#fff' }
  }
  paint(130, 'rgba(2,6,28,.9)'); paint(60, 'rgba(2,6,28,.7)'); paint(18, 'rgba(2,6,28,.5)'); paint(0, 'transparent')
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return { texture: t, aspect: c.width / c.height }
}

export interface ShotOptions { start: number; length: number; index: number; scan: boolean; big?: string; sub?: string; font: string }

/** Polvo en suspensión: flota entre la cámara y la foto y hace evidente la profundidad. */
function motes() {
  const rnd = seeded(11), n = 150, pos = new Float32Array(n * 3), size = new Float32Array(n)
  for (let i = 0; i < n; i++) { const z = 0.5 + rnd() * 3; pos.set([(rnd() - 0.5) * 2.4 * z, (rnd() - 0.5) * 1.8 * z, -z], i * 3); size[i] = 0.4 + rnd() * rnd() * 2.2 }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('size', new THREE.BufferAttribute(size, 1))
  return new THREE.Points(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { time: { value: 0 }, px: { value: 1 } },
    vertexShader: 'attribute float size; uniform float time, px; varying float a; void main(){ vec3 p = position; p.x += sin(time*.7 + position.y*9.)*.06; p.y += time*.03*size + cos(time*.5 + position.x*7.)*.04; vec4 v = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*v; gl_PointSize = px*size*7./max(.3,-v.z); a = .10 + .20*(.5 + .5*sin(time*2. + position.x*40.)); a /= .6 + size*.5; }',
    fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1.,.93,.80)*a*smoothstep(.5,.12,d), 1.); }',
  }))
}

/** Un plano: foto + texto + movimiento de cámara. */
export class PhotoShot {
  readonly scene = new THREE.Scene()
  private photo: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>
  private title: THREE.Mesh | null = null
  private dust = motes()
  private pan: [number, number]
  private side: number
  private at = { yaw: 0, z: 1, y: 0 }

  constructor(private world: PhotoWorld, private o: ShotOptions, private aspect: number, height: number) {
    this.photo = world.mesh()
    this.scene.add(this.photo)
    this.side = o.index % 2 ? -1 : 1
    this.dust.material.uniforms.px.value = height / 1080
    this.scene.add(this.dust)
    // Recorre a lo ancho lo que el formato vertical deja afuera.
    const view = this.half() * aspect
    const room = Math.max(0, Math.atan(HALF * world.aspect * 0.95) - Math.atan(view))
    this.pan = [this.side * room * 0.6, -this.side * room * (o.length < 1 ? 0.3 : 0.45)]
    if (o.big) {
      const wide = aspect > 1
      const { texture, aspect: ta } = textTexture(o.big, o.sub, o.font, wide)
      const yaw = lerp(this.pan[0], this.pan[1], 0.6)
      const hw = view * (wide ? 0.56 : 0.86), hh = hw / ta
      let best = { z: 1.15, y: 0.22, score: -1 }
      for (const y of [0.3, 0.12, 0.42, -0.05]) for (const z of [5.5, 4.4, 3.5, 2.8, 2.2, 1.8, 1.45, 1.2]) {
        const cy = this.half() * y
        const seen = world.visible(Math.tan(-yaw), cy, hw * 0.95, hh * 0.85, z)
        const score = (seen > 0.985 ? 1 + z * 0.12 : seen * seen * 0.9) - Math.abs(y - 0.25) * 0.5
        if (score > best.score) best = { z, y, score }
      }
      // Un poco más cerca de lo justo: al avanzar la cámara, lo de adelante crece y taparía letras.
      const z = Math.max(1.02, best.z * 0.8)
      this.title = new THREE.Mesh(new THREE.PlaneGeometry(2 * hw * z, 2 * hh * z), new THREE.MeshBasicMaterial({ map: texture, color: 0xe6e6e6, transparent: true, depthWrite: false, toneMapped: false }))
      this.at = { yaw, z, y: this.half() * best.y * z }
      this.scene.add(this.title)
    }
  }

  /** Mitad vertical del cuadro, para que la foto lo cubra con margen. */
  private half() {
    const pa = this.world.aspect
    return this.aspect < pa ? HALF * 0.86 : (HALF * pa / this.aspect) * 0.9
  }

  draw(t: number, camera: THREE.PerspectiveCamera, beat: number) {
    const { start, length, scan } = this.o
    const k = Math.max(0, t - start) / length
    const move = lerp(expoOut(k) * 0.55 + k * 0.45, k, 0.35)
    camera.fov = (Math.atan(this.half()) * 360) / Math.PI
    camera.near = 0.05; camera.far = 60
    camera.position.set(this.side * lerp(-0.1, 0.1, move), lerp(0.05, -0.02, move), lerp(0.16, -0.3, move))
    camera.rotation.set(0, lerp(this.pan[0], this.pan[1], move), this.side * lerp(0.035, -0.012, easeOut(k)))
    camera.updateProjectionMatrix()
    const u = this.photo.material.uniforms
    u.reveal.value = scan ? -0.05 + Math.pow(Math.max(0, (t - start - 0.1) / 1.05), 1.5) * 1.1 : 2
    u.wave.value = scan ? -1 : -0.1 + ((t - start) / 0.7) * 1.2
    this.dust.material.uniforms.time.value = t
    this.dust.visible = !scan || t - start > 1
    u.dim.value = 0.98 + 0.05 * beat
    if (this.title) {
      // Acompaña el paneo casi del todo: se mueve distinto que la foto, pero nunca se sale de cuadro.
      const { z, y } = this.at, yaw = lerp(this.at.yaw, camera.rotation.y, 0.86)
      this.title.position.set(Math.sin(-yaw) * z + camera.position.x * 0.8, y, -Math.cos(yaw) * z)
      this.title.rotation.y = yaw
      const appear = expoOut((t - start - (scan ? 0.95 : 0.04)) / 0.42)
      const s = 1.32 - 0.32 * appear + 0.03 * k + 0.025 * beat + 0.02 * hit(t, start, 8)
      this.title.scale.set(s, s, 1)
      ;(this.title.material as THREE.MeshBasicMaterial).opacity = Math.min(1, appear * 1.4)
    }
  }
}
