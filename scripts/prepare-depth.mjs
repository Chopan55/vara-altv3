// Copia el motor que calcula la profundidad de las fotos (video 3D) para servirlo desde el propio sitio.
import { copyFileSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

const dist = dirname(createRequire(import.meta.url).resolve('onnxruntime-web'))
const destination = new URL('../public/video/ort/', import.meta.url)
mkdirSync(destination, { recursive: true })
for (const file of ['ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm']) copyFileSync(join(dist, file), new URL(file, destination))
