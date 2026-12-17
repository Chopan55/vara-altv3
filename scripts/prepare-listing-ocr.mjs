import { copyFileSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

const require = createRequire(import.meta.url)
const tesseractDir = dirname(require.resolve('tesseract.js/package.json'))
const coreDir = dirname(require.resolve('tesseract.js-core/package.json', { paths: [tesseractDir] }))
const languageDir = dirname(require.resolve('@tesseract.js-data/spa/package.json'))
const destination = new URL('../public/ocr-assets/v7/', import.meta.url)
mkdirSync(destination, { recursive: true })

for (const [source, fileName] of [
  [join(tesseractDir, 'dist/worker.min.js'), 'worker.min.js'],
  [join(tesseractDir, 'dist/worker.min.js.LICENSE.txt'), 'worker.min.js.LICENSE.txt'],
  [join(languageDir, '4.0.0_best_int/spa.traineddata.gz'), 'spa.traineddata.gz'],
  [join(coreDir, 'LICENSE'), 'LICENSE'],
  ...['lstm', 'simd-lstm', 'relaxedsimd-lstm'].map(variant => {
    const fileName = `tesseract-core-${variant}.wasm.js`
    return [join(coreDir, fileName), fileName]
  }),
]) copyFileSync(source, new URL(fileName, destination))
