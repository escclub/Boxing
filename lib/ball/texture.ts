import { MAP_END, MAP_LIMIT, MAP_START, type BallCircle } from './config'

export interface BakeOptions {
  frontUrl: string
  backUrl: string
  frontCircle: BallCircle
  backCircle: BallCircle
  /** Width of the equirectangular texture. Height is half of this. */
  width: number
  signal?: AbortSignal
}

function loadPixels(url: string, signal?: AbortSignal): Promise<ImageData> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.decoding = 'async'
    const abort = () => reject(new DOMException('Aborted', 'AbortError'))
    if (signal?.aborted) return abort()
    signal?.addEventListener('abort', abort, { once: true })
    img.onload = () => {
      const c = document.createElement('canvas')
      c.width = img.naturalWidth
      c.height = img.naturalHeight
      const g = c.getContext('2d', { willReadFrequently: true })
      if (!g) return reject(new Error('2D canvas unavailable'))
      g.drawImage(img, 0, 0)
      try {
        resolve(g.getImageData(0, 0, c.width, c.height))
      } catch (error) {
        reject(error)
      }
    }
    img.onerror = () => reject(new Error(`Could not load ball photo: ${url}`))
    img.src = url
  })
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Bilinear lookup of a smooth colour at a fractional pixel position. */
function sample(im: ImageData, px: number, py: number, out: number[]) {
  const w = im.width
  const h = im.height
  const d = im.data
  px = Math.min(w - 1.01, Math.max(0, px))
  py = Math.min(h - 1.01, Math.max(0, py))
  const x0 = px | 0
  const y0 = py | 0
  const fx = px - x0
  const fy = py - y0
  const i = (y0 * w + x0) * 4
  for (let k = 0; k < 3; k++) {
    out[k] =
      (d[i + k] * (1 - fx) + d[i + 4 + k] * fx) * (1 - fy) +
      (d[i + w * 4 + k] * (1 - fx) + d[i + w * 4 + 4 + k] * fx) * fy
  }
}

/**
 * Colour of one photo for a direction on the ball.
 * `th` is the angle between that direction and the way the photo faces.
 * Orthographic photo: a point at angle th lands at radius R*sin(th).
 * Near the rim the photo is almost edge-on, so its outer ring is stretched
 * smoothly over the rest of the hemisphere (see MAP_START in the config).
 */
function view(
  photo: ImageData,
  [cx, cy, R]: BallCircle,
  flipX: number,
  dx: number,
  dy: number,
  th: number,
  out: number[],
) {
  const len = Math.hypot(dx, dy) || 1
  const t =
    th <= MAP_START
      ? th
      : MAP_START + ((Math.min(th, MAP_LIMIT) - MAP_START) * (MAP_END - MAP_START)) / (MAP_LIMIT - MAP_START)
  const r = Math.sin(t) * 0.93 * R
  sample(photo, cx + ((flipX * dx) / len) * r, cy - (dy / len) * r, out)
}

const yieldToMain = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

/**
 * Builds the 2:1 wrap-around texture from the front and back photos.
 * Runs in row chunks so the page stays responsive while it works.
 */
export async function buildBallTexture(opts: BakeOptions): Promise<HTMLCanvasElement> {
  const [front, back] = await Promise.all([
    loadPixels(opts.frontUrl, opts.signal),
    loadPixels(opts.backUrl, opts.signal),
  ])

  const W = opts.width
  const H = W / 2
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const g = canvas.getContext('2d')
  if (!g) throw new Error('2D canvas unavailable')
  const image = g.createImageData(W, H)
  const o = image.data
  const p = [0, 0, 0]
  const q = [0, 0, 0]
  const ROWS_PER_CHUNK = 48

  let i = 0
  for (let y = 0; y < H; y++) {
    const lat = (0.5 - (y + 0.5) / H) * Math.PI
    const cl = Math.cos(lat)
    const sl = Math.sin(lat)
    for (let x = 0; x < W; x++, i++) {
      const lon = ((x + 0.5) / W) * 2 * Math.PI
      // 3D direction of this texture pixel (matches three.js SphereGeometry UVs)
      const dx = -Math.cos(lon) * cl
      const dz = Math.sin(lon) * cl
      const th = Math.acos(Math.max(-1, Math.min(1, dz)))

      // Front wins near +z, back wins near -z. The blend band is kept narrow
      // (about 17 degrees) so features from the two photos never ghost over each other.
      let wf = 1 - smooth(1.42, 1.72, th)
      let wb = 1 - smooth(1.42, 1.72, Math.PI - th)
      const sum = wf + wb
      wf /= sum
      wb /= sum

      if (wf > 0.001) view(front, opts.frontCircle, 1, dx, sl, th, p)
      else p[0] = p[1] = p[2] = 0
      if (wb > 0.001) view(back, opts.backCircle, -1, dx, sl, Math.PI - th, q)
      else q[0] = q[1] = q[2] = 0

      const j = i * 4
      o[j] = p[0] * wf + q[0] * wb
      o[j + 1] = p[1] * wf + q[1] * wb
      o[j + 2] = p[2] * wf + q[2] * wb
      o[j + 3] = 255
    }
    if (y % ROWS_PER_CHUNK === ROWS_PER_CHUNK - 1) {
      await yieldToMain()
      if (opts.signal?.aborted) throw new DOMException('Aborted', 'AbortError')
    }
  }

  g.putImageData(image, 0, 0)
  return canvas
}
