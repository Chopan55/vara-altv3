/**
 * Director del video (three.js). Determinístico: `draw(t)` dibuja el instante t y nada más, así el reproductor
 * y la exportación cuadro por cuadro dan exactamente la misma imagen.
 */
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { City, type CityFrame } from './city'
import { BEAT, planScenes, type Scene, type ShowcaseData } from './data'
import { hit, smooth } from './math'
import { PhotoShot, PhotoWorld, type ShowcasePhoto } from './photo'

/** Terminación de cámara: zoom borroso en los cortes, destello, aberración, viñeta, grano y curva suave. */
const FINISH = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, zoom: { value: 0 }, flash: { value: 0 }, split: { value: 0 }, fade: { value: 0 }, blur: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float time, zoom, flash, split, fade, blur; varying vec2 vUv;
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
  vec3 take(vec2 uv){ vec2 o = (uv-.5)*split; return vec3(texture2D(tDiffuse, uv+o).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv-o).b); }
  void main(){
    vec3 c = vec3(0.);
    if (zoom > .002 || blur > .002) {
      float j = h(vUv*917.);
      for (int i=0;i<12;i++){ float k = (float(i)+j)/12.; float a = 6.2831*k*3.; c += take((vUv-.5)*(1.-zoom*k)+.5 + vec2(cos(a),sin(a))*blur*k); }
      c /= 12.;
    } else c = take(vUv);
    float d = distance(vUv, vec2(.5));
    c *= 1. - .5*smoothstep(.38,.88,d);
    // Destello con centro: ilumina, no lava el cuadro.
    c += c*flash*2.2 + vec3(.55,1.,.82)*flash*flash*exp(-d*d*9.);
    c = mix(c, .8 + .2*tanh((c-.8)/.35), step(.8, c));
    c = pow(max(c - .0042, 0.), vec3(1./2.2));
    c += (h(vUv*713. + fract(time*7.13)) - .5) * .028;
    gl_FragColor = vec4(mix(c, vec3(.012,.022,.09), fade), 1.);
  }`,
}

export class ShowcaseScene {
  readonly canvas: HTMLCanvasElement
  private renderer: THREE.WebGLRenderer
  private composer: EffectComposer
  private pass: RenderPass
  private bloom: UnrealBloomPass
  private finish: ShaderPass
  private camera: THREE.PerspectiveCamera
  private scenes: Scene[]
  private worlds: PhotoWorld[]
  private shots = new Map<Scene, PhotoShot>()
  private city: City
  readonly hasPhotos: boolean

  constructor(data: ShowcaseData, width: number, height: number, photos: ShowcasePhoto[], font: string) {
    this.scenes = planScenes(data).scenes
    this.renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(1)
    this.renderer.setSize(width, height, false)
    this.canvas = this.renderer.domElement
    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 700)
    const aspect = width / height

    this.worlds = photos.map(p => new PhotoWorld(p))
    this.hasPhotos = photos.length > 0
    // La foto más abierta (balcón, patio, frente) abre y cierra; las demás recorren el interior.
    const ranked = [...this.worlds].sort((a, b) => b.open - a.open)
    const hero = ranked[0]
    const isOpen = (w: PhotoWorld) => w.open > 0.18
    const inside = this.worlds.filter(w => w !== hero), outside = this.worlds.filter(w => w !== hero && isOpen(w))
    const opening = this.scenes.filter(s => s.id === 'shot' || s.id === 'verdict')
    let ins = 0, outs = 0, last: PhotoWorld | null = null
    if (hero) opening.forEach((s, index) => {
      let w = hero
      if (index > 0 && s.id !== 'verdict' && inside.length) {
        const wantsOut = s.open && (isOpen(hero) || outside.length > 0)
        if (wantsOut) { const pool = [hero, ...outside]; w = pool[outs++ % pool.length]; if (w === last) w = pool.length > 1 ? pool[outs++ % pool.length] : inside[ins++ % inside.length] }
        else w = inside[ins++ % inside.length]
      }
      last = w
      this.shots.set(s, new PhotoShot(w, { start: s.start, length: s.end - s.start + (s.id === 'verdict' ? 3 : 0), index, scan: index === 0, big: s.big, sub: s.sub, font }, aspect, height))
    })
    const cityPhotos = hero ? [hero, ...inside] : []
    this.city = new City(data, width, height, cityPhotos)

    const target = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, samples: 4 })
    this.composer = new EffectComposer(this.renderer, target)
    this.pass = new RenderPass(this.city.scene, this.camera)
    this.bloom = new UnrealBloomPass(new THREE.Vector2(width / 2, height / 2), 0.5, 0.6, 0.8)
    this.finish = new ShaderPass(FINISH)
    this.composer.addPass(this.pass); this.composer.addPass(this.bloom); this.composer.addPass(this.finish)
  }

  /** Devuelve los puntos de anclaje de la ciudad, o null en los planos de foto. */
  draw(t: number): CityFrame | null {
    const i = Math.max(0, this.scenes.findIndex(s => t < s.end))
    const now = this.scenes[i], next = this.scenes[i + 1]
    const drop = this.scenes.find(s => s.id !== 'shot')!.start, rush = this.scenes.find(s => s.id === 'rush')!, outro = this.scenes[this.scenes.length - 1], verdict = this.scenes[this.scenes.length - 2]
    const loud = (t >= drop && t < rush.start) || t >= verdict.start
    const beat = Math.exp(-((t % BEAT) / BEAT) * 5) * (loud && t < outro.start + 2 ? 1 : 0.25)
    const big = hit(t, drop, 3) * (t < drop + 2 ? 1 : 0) + hit(t, verdict.start, 3) * (t < verdict.start + 2 ? 1 : 0)

    const shot = this.shots.get(now)
    let frame: CityFrame | null = null
    if (shot) { shot.draw(t, this.camera, beat); this.pass.scene = shot.scene; this.bloom.strength = 0.12 + big * 0.25; this.bloom.threshold = 0.97 }
    else { frame = this.city.draw(now === verdict ? rush.end - 1.2 : t, this.camera, beat, big); this.pass.scene = this.city.scene; this.bloom.strength = 0.34 + beat * 0.08 + big * 0.3; this.bloom.threshold = 0.85 }

    const u = this.finish.uniforms
    // Cada corte entra y sale con un golpe de zoom. En la ciudad el plano es continuo: solo al principio y al final.
    const cuts = this.shots.size > 0 || t >= drop - 0.3
    const entering = now.id === 'shot' || now === verdict || now === outro || t < drop + 0.5 ? hit(t, now.start, 9) * (now.start > 0 ? 1 : 0) : 0
    const leaving = next && (next.id === 'shot' || next === verdict || next === outro || next.start === drop) ? smooth((t - next.start + 0.16) / 0.16) : 0
    u.zoom.value = cuts ? 0.2 * entering + 0.3 * leaving + 0.12 * smooth((t - rush.end + 0.8) / 0.8) * (t < rush.end ? 1 : 0) : 0
    u.split.value = 0.0022 + 0.010 * entering + 0.012 * big + 0.0015 * beat
    u.flash.value = hit(t, drop, 9) * 0.55 + hit(t, verdict.start, 9) * 0.5 + hit(t, outro.start, 9) * 0.35 + (now.id === 'shot' && now.start > 0 ? hit(t, now.start, 14) * 0.16 : 0)
    const end = smooth((t - outro.start) / 0.5)
    u.blur.value = 0
    u.fade.value = Math.max(end * 0.12, 1 - smooth(t / 0.18))
    u.time.value = t
    this.composer.render()
    return frame
  }

  dispose() {
    this.city.dispose(); this.worlds.forEach(w => w.dispose()); this.composer.dispose(); this.renderer.dispose()
  }
}
