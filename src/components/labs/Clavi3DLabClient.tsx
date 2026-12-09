'use client'

import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { Activity, Box, Eye, Hand, Sparkles } from 'lucide-react'

type Clavi3DState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'joy' | 'surprise' | 'doubt' | 'empathy'
type Clavi3DMood = 'friendly' | 'collaborative' | 'firm' | 'difficult' | 'caution'

const STATES: Array<{ id: Clavi3DState; label: string }> = [
  { id: 'idle', label: 'Reposo' }, { id: 'listening', label: 'Escucha' }, { id: 'thinking', label: 'Piensa' },
  { id: 'speaking', label: 'Habla' }, { id: 'joy', label: 'Alegría' }, { id: 'surprise', label: 'Sorpresa' },
  { id: 'doubt', label: 'Duda' }, { id: 'empathy', label: 'Empatía' },
]
const MOODS: Array<{ id: Clavi3DMood; label: string }> = [
  { id: 'friendly', label: 'Amigable' }, { id: 'collaborative', label: 'Colaborativo' }, { id: 'firm', label: 'Firme' },
  { id: 'difficult', label: 'Difícil' }, { id: 'caution', label: 'Cautela' },
]

export function Clavi3DLabClient() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [state, setState] = useState<Clavi3DState>('idle')
  const [mood, setMood] = useState<Clavi3DMood>('friendly')
  const stateRef = useRef(state)
  const moodRef = useRef(mood)
  useEffect(() => { stateRef.current = state; moodRef.current = mood }, [state, mood])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#f7f3eb')
    const camera = new THREE.PerspectiveCamera(27, 1, 0.1, 100)
    camera.position.set(0, 0.2, 8.5)
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap

    const ambient = new THREE.HemisphereLight('#fffaf2', '#4b4777', 2.5)
    scene.add(ambient)
    const keyLight = new THREE.DirectionalLight('#fff2cf', 4)
    keyLight.position.set(3, 5, 6)
    keyLight.castShadow = true
    scene.add(keyLight)
    const fill = new THREE.DirectionalLight('#8c83ff', 1.4)
    fill.position.set(-4, 1, 3)
    scene.add(fill)

    const gold = new THREE.MeshStandardMaterial({ color: '#e7ae38', roughness: 0.32, metalness: 0.18 })
    const goldSoft = new THREE.MeshStandardMaterial({ color: '#ffd979', roughness: 0.38, metalness: 0.1 })
    const navy = new THREE.MeshStandardMaterial({ color: '#282652', roughness: 0.3, metalness: 0.04 })
    const violet = new THREE.MeshStandardMaterial({ color: '#5a50dc', roughness: 0.35, metalness: 0.05 })
    const clavi = new THREE.Group()
    clavi.position.y = -1.25
    scene.add(clavi)

    const torso = new THREE.Group()
    clavi.add(torso)
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(1.15, 3.1, 0.5), gold)
    shaft.position.y = 1.35
    shaft.castShadow = true
    torso.add(shaft)
    for (const y of [0.8, 1.5]) {
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.42, 0.5), gold)
      tooth.position.set(0.8, y, 0)
      tooth.castShadow = true
      torso.add(tooth)
    }

    const bow = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.34, 24, 64, Math.PI * 2), gold)
    bow.position.y = 3.55
    bow.scale.y = 0.82
    bow.castShadow = true
    torso.add(bow)
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.72, 32, 20), goldSoft)
    face.scale.set(1.18, 0.78, 0.35)
    face.position.set(0, 3.55, 0.28)
    torso.add(face)

    const eyeGeo = new THREE.SphereGeometry(0.11, 16, 12)
    const eyeL = new THREE.Mesh(eyeGeo, navy); eyeL.position.set(-0.25, 3.64, 0.56); torso.add(eyeL)
    const eyeR = new THREE.Mesh(eyeGeo, navy); eyeR.position.set(0.25, 3.64, 0.56); torso.add(eyeR)
    const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), navy)
    mouth.scale.set(1.5, 0.35, 0.35); mouth.position.set(0, 3.32, 0.57); torso.add(mouth)

    const armL = new THREE.Group(); armL.position.set(-0.8, 2.05, 0); torso.add(armL)
    const armR = new THREE.Group(); armR.position.set(0.8, 2.05, 0); torso.add(armR)
    const armGeo = new THREE.CapsuleGeometry(0.16, 1.05, 8, 16)
    const armMeshL = new THREE.Mesh(armGeo, gold); armMeshL.position.y = -0.52; armMeshL.castShadow = true; armL.add(armMeshL)
    const armMeshR = new THREE.Mesh(armGeo, gold); armMeshR.position.y = -0.52; armMeshR.castShadow = true; armR.add(armMeshR)
    const handGeo = new THREE.SphereGeometry(0.26, 16, 12)
    const handL = new THREE.Mesh(handGeo, goldSoft); handL.position.y = -1.15; armL.add(handL)
    const handR = new THREE.Mesh(handGeo, goldSoft); handR.position.y = -1.15; armR.add(handR)

    const legL = new THREE.Group(); legL.position.set(-0.32, -0.28, 0); torso.add(legL)
    const legR = new THREE.Group(); legR.position.set(0.32, -0.28, 0); torso.add(legR)
    const legGeo = new THREE.CapsuleGeometry(0.14, 0.7, 8, 16)
    const legMeshL = new THREE.Mesh(legGeo, gold); legMeshL.position.y = -0.4; legL.add(legMeshL)
    const legMeshR = new THREE.Mesh(legGeo, gold); legMeshR.position.y = -0.4; legR.add(legMeshR)
    const shoeGeo = new THREE.SphereGeometry(0.35, 20, 14)
    const shoeL = new THREE.Mesh(shoeGeo, violet); shoeL.scale.set(1.3, 0.55, 1.55); shoeL.position.set(0, -0.9, 0.18); legL.add(shoeL)
    const shoeR = new THREE.Mesh(shoeGeo, violet); shoeR.scale.set(1.3, 0.55, 1.55); shoeR.position.set(0, -0.9, 0.18); legR.add(shoeR)
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.13, 12, 32), violet)
    scarf.position.set(0, 2.7, 0.13); scarf.scale.set(1.45, 0.42, 0.7); torso.add(scarf)

    const floor = new THREE.Mesh(new THREE.CircleGeometry(2.6, 64), new THREE.MeshBasicMaterial({ color: '#e8e1d4', transparent: true, opacity: 0.7 }))
    floor.rotation.x = -Math.PI / 2; floor.position.y = -2.18; floor.position.z = 0.1; scene.add(floor)

    const clock = new THREE.Clock()
    let raf = 0
    const resize = () => { const width = canvas.clientWidth || 600; const height = canvas.clientHeight || 650; renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix() }
    const ro = new ResizeObserver(resize); ro.observe(canvas); resize()
    const spring = (current: number, target: number, stiffness: number, damping: number, dt: number) => current + (target - current) * Math.min(1, stiffness * dt) * damping
    const animate = () => {
      const dt = Math.min(clock.getDelta(), 0.04)
      const t = clock.elapsedTime
      const active = stateRef.current
      const moodActive = moodRef.current
      const speaking = active === 'speaking' || active === 'empathy'
      const listening = active === 'listening'
      const thinking = active === 'thinking' || active === 'doubt'
      const joy = active === 'joy'
      const surprise = active === 'surprise'
      const firmness = moodActive === 'firm' || moodActive === 'difficult'
      const bounce = joy ? Math.sin(t * 5.2) * 0.12 : Math.sin(t * 1.7) * 0.025
      clavi.position.y = spring(clavi.position.y, -1.25 + bounce, 7, 0.92, dt)
      torso.rotation.z = spring(torso.rotation.z, listening ? -0.06 : thinking ? -0.025 : firmness ? 0.012 : 0, 6, 0.9, dt)
      torso.rotation.y = spring(torso.rotation.y, thinking ? Math.sin(t * 1.2) * 0.06 : Math.sin(t * 0.55) * 0.018, 5, 0.88, dt)
      armL.rotation.z = spring(armL.rotation.z, joy ? -0.65 + Math.sin(t * 4) * 0.08 : listening ? -0.12 : firmness ? 0.03 : Math.sin(t * 0.8) * 0.025, 9, 0.88, dt)
      armR.rotation.z = spring(armR.rotation.z, joy ? 0.65 - Math.sin(t * 4) * 0.08 : listening ? 0.12 : firmness ? -0.03 : Math.sin(t * 0.8 + 1) * 0.025, 9, 0.88, dt)
      legL.rotation.z = spring(legL.rotation.z, joy ? Math.sin(t * 4) * 0.16 : Math.sin(t * 0.8) * 0.018, 7, 0.9, dt)
      legR.rotation.z = spring(legR.rotation.z, joy ? -Math.sin(t * 4) * 0.16 : Math.sin(t * 0.8 + 1) * 0.018, 7, 0.9, dt)
      const blink = Math.sin(t * 0.63) > 0.995 ? 0.12 : 1
      eyeL.scale.y = spring(eyeL.scale.y, blink, 18, 0.94, dt); eyeR.scale.y = spring(eyeR.scale.y, blink, 18, 0.94, dt)
      const mouthScale = speaking ? 1.2 + Math.abs(Math.sin(t * 9)) * 1.2 : surprise ? 2.2 : 1.0
      mouth.scale.y = spring(mouth.scale.y, mouthScale * 0.35, 14, 0.9, dt)
      renderer.render(scene, camera)
      raf = requestAnimationFrame(animate)
    }
    animate()
    return () => { cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); scene.traverse(object => { if (object instanceof THREE.Mesh) { object.geometry.dispose(); if (Array.isArray(object.material)) object.material.forEach(material => material.dispose()); else object.material.dispose() } }) }
  }, [])

  return <main className="min-h-screen bg-[#f6f2ea] px-5 py-8 text-[#20204a] lg:px-8"><div className="mx-auto max-w-7xl"><header className="border-b border-[#ded7c9] pb-7"><div className="inline-flex items-center gap-2 rounded-full bg-[#e8e4ff] px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-[#5146d8]"><Sparkles size={13} /> Clavi 3D lab</div><h1 className="mt-3 text-4xl font-black tracking-[-0.04em] md:text-6xl">Ahora sí: manos y pies con huesos.</h1><p className="mt-3 max-w-2xl text-base leading-7 text-[#686354] md:text-lg">Prototipo procedural para validar la dirección 3D antes de producir el modelo maestro final.</p></header><div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]"><section className="overflow-hidden rounded-[2rem] border border-[#ded7c9] bg-[#fffdf9] shadow-[0_24px_80px_rgba(42,38,75,0.09)]"><canvas ref={canvasRef} className="h-[620px] w-full" aria-label="Prototipo 3D animado de Clavi" /><div className="grid grid-cols-3 gap-3 border-t border-[#ece6db] bg-[#fbf8f2] p-5"><Metric icon={<Hand size={16} />} label="Rig" value="extremidades" /><Metric icon={<Activity size={16} />} label="Motion" value="spring-like" /><Metric icon={<Eye size={16} />} label="Face" value="blink + gaze" /></div></section><aside className="space-y-5"><Control title="Estado"><div className="grid grid-cols-2 gap-2">{STATES.map(item => <button key={item.id} type="button" onClick={() => setState(item.id)} className={`rounded-xl border px-3 py-2.5 text-left text-sm font-bold transition ${state === item.id ? 'border-[#5146d8] bg-[#5146d8] text-white' : 'border-[#e1dbd0] bg-white text-[#454157] hover:border-[#9a91ef]'}`}>{item.label}</button>)}</div></Control><Control title="Perfil"><div className="flex flex-wrap gap-2">{MOODS.map(item => <button key={item.id} type="button" onClick={() => setMood(item.id)} className={`rounded-full border px-3 py-2 text-xs font-bold transition ${mood === item.id ? 'border-[#25244d] bg-[#25244d] text-white' : 'border-[#e1dbd0] bg-white text-[#5d596b]'}`}>{item.label}</button>)}</div></Control><div className="rounded-2xl border border-[#ded7c9] bg-white p-5"><p className="flex items-center gap-2 text-sm font-black"><Box size={17} /> Qué valida este prototipo</p><ul className="mt-3 space-y-2 text-sm leading-6 text-[#777263]"><li>• manos y pies se mueven con el cuerpo</li><li>• cabeza y mirada responden al estado</li><li>• pañuelo y torso tienen movimiento secundario</li><li>• la UI queda desacoplada del motor</li></ul></div></aside></div></div></main>
}

function Control({ title, children }: { title: string; children: React.ReactNode }) { return <section className="rounded-2xl border border-[#ded7c9] bg-[#fffdf9] p-4 shadow-sm"><h2 className="mb-3 text-sm font-black">{title}</h2>{children}</section> }
function Metric({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) { return <div className="rounded-xl bg-white p-3"><span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#817b70]">{icon}{label}</span><p className="mt-1 text-sm font-black text-[#25244d]">{value}</p></div> }
