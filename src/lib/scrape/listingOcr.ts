import type { Worker } from 'tesseract.js'

const ASSETS = '/ocr-assets/v7'

export async function readListingImages(files: File[], signal: AbortSignal, onProgress: (value: number) => void) {
  if (!files.length || files.some(file => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || !file.size)) {
    throw new Error('Elige capturas JPG, PNG o WebP.')
  }
  if (files.length > 3 || files.some(file => file.size > 12 * 1024 * 1024)) {
    throw new Error('Elige hasta tres capturas de hasta 12 MB cada una.')
  }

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
            imageIndex++
          }
          return texts.filter(Boolean).join('\n\n').slice(0, 20_000)
        }
        return Promise.race([failed, recognize()])
      })(),
    ])
  } finally {
    if (onAbort) deadline.removeEventListener('abort', onAbort)
    await worker?.terminate()
  }
}
