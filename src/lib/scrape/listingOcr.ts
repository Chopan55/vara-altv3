import type { Worker } from 'tesseract.js'
import { CAPTURE_BREAK, listingCaptureFacts } from '@/lib/scrape/listingCaptureFacts'
import { MAX_TAB_SHOTS } from '@/lib/scrape/tabCapture'

const ASSETS = '/ocr-assets/v7'

export async function readListingImages(files: File[], signal: AbortSignal, onProgress: (value: number) => void, automatic = false) {
  if (!files.length || files.some(file => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || !file.size)) {
    throw new Error('Elige capturas JPG, PNG o WebP.')
  }
  if (files.length > (automatic ? MAX_TAB_SHOTS : 3) || files.some(file => file.size > 12 * 1024 * 1024)) {
    throw new Error('Elige hasta tres capturas de hasta 12 MB cada una.')
  }

  let worker: Worker | undefined
  const deadline = AbortSignal.any([signal, AbortSignal.timeout(Math.max(25_000, files.length * 12_000))])
  let onAbort: (() => void) | undefined
  try {
    return await Promise.race([
      new Promise<never>((_, reject) => {
        onAbort = () => reject(deadline.reason)
        if (deadline.aborted) onAbort()
        else deadline.addEventListener('abort', onAbort, { once: true })
      }),
      (async () => {
        const { createWorker, OEM, PSM } = await import('tesseract.js')
        deadline.throwIfAborted()
        let failWorker: ((reason: unknown) => void) | undefined
        const failed = new Promise<never>((_, reject) => { failWorker = reject })
        const recognize = async () => {
          let imageIndex = 0
          const activeWorker = await createWorker('spa', OEM.LSTM_ONLY, {
            workerPath: `${ASSETS}/worker.min.js`,
            corePath: ASSETS,
            langPath: ASSETS,
            workerBlobURL: false,
            logger: info => {
              if (!deadline.aborted && info.status === 'recognizing text') onProgress((imageIndex + info.progress) / files.length)
            },
            errorHandler: err => failWorker?.(err),
          })
          if (deadline.aborted) {
            await activeWorker.terminate()
            deadline.throwIfAborted()
          }
          worker = activeWorker
          const texts: string[] = []
          for (const file of files) {
            deadline.throwIfAborted()
            const { data } = await worker.recognize(file)
            texts.push(data.text.trim())
            // Con una foto grande al lado, la lectura normal toma el precio por parte de la imagen y lo saltea.
            // La lectura dispersa sí lo encuentra; se usa solo si todavía falta, en las primeras vistas del aviso.
            if (imageIndex < 3 && listingCaptureFacts(texts.join(CAPTURE_BREAK)).price === undefined) {
              await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT })
              const sparse = (await worker.recognize(file)).data.text.trim()
              await worker.setParameters({ tessedit_pageseg_mode: PSM.AUTO })
              if (listingCaptureFacts(sparse).price !== undefined) texts.push(sparse)
            }
            imageIndex++
          }
          return texts.filter(Boolean).join(CAPTURE_BREAK).slice(0, 20_000)
        }
        return Promise.race([failed, recognize()])
      })(),
    ])
  } finally {
    if (onAbort) deadline.removeEventListener('abort', onAbort)
    await worker?.terminate()
  }
}
