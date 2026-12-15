import type { Worker } from 'tesseract.js'

const ASSETS = '/ocr-assets/v7'

export async function readListingImage(file: File, signal: AbortSignal, onProgress: (value: number) => void) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || !file.size) {
    throw new Error('Elige una captura JPG, PNG o WebP.')
  }
  if (file.size > 12 * 1024 * 1024) throw new Error('Elige una captura de hasta 12 MB.')

  let worker: Worker | undefined
  const deadline = AbortSignal.any([signal, AbortSignal.timeout(25_000)])
  let onAbort: (() => void) | undefined
  try {
    return await Promise.race([
      new Promise<never>((_, reject) => {
        onAbort = () => reject(deadline.reason)
        if (deadline.aborted) onAbort()
        else deadline.addEventListener('abort', onAbort, { once: true })
      }),
      (async () => {
        const { createWorker, OEM } = await import('tesseract.js')
        deadline.throwIfAborted()
        let failWorker: ((reason: unknown) => void) | undefined
        const failed = new Promise<never>((_, reject) => { failWorker = reject })
        const recognize = async () => {
          const activeWorker = await createWorker('spa', OEM.LSTM_ONLY, {
            workerPath: `${ASSETS}/worker.min.js`,
            corePath: ASSETS,
            langPath: ASSETS,
            workerBlobURL: false,
            logger: info => {
              if (!deadline.aborted && info.status === 'recognizing text') onProgress(info.progress)
            },
            errorHandler: err => failWorker?.(err),
          })
          if (deadline.aborted) {
            await activeWorker.terminate()
            deadline.throwIfAborted()
          }
          worker = activeWorker
          const { data } = await worker.recognize(file)
          return data.text.trim().slice(0, 20_000)
        }
        return Promise.race([failed, recognize()])
      })(),
    ])
  } finally {
    if (onAbort) deadline.removeEventListener('abort', onAbort)
    await worker?.terminate()
  }
}
