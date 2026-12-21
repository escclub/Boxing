export interface BakeOptions {
  /** Ready-made 2:1 wrap of the whole ball. */
  wrapUrl: string
  /** Width of the texture. Height is half of this. */
  width: number
  signal?: AbortSignal
}

/** Loads the wrap and draws it at the size this device should use. */
export function buildBallTexture({ wrapUrl, width, signal }: BakeOptions): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const abort = () => reject(new DOMException('Aborted', 'AbortError'))
    if (signal?.aborted) return abort()
    signal?.addEventListener('abort', abort, { once: true })
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = width / 2
      const g = canvas.getContext('2d')
      if (!g) return reject(new Error('2D canvas unavailable'))
      g.drawImage(img, 0, 0, canvas.width, canvas.height)
      resolve(canvas)
    }
    img.onerror = () => reject(new Error(`Could not load ball wrap: ${wrapUrl}`))
    img.src = wrapUrl
  })
}
