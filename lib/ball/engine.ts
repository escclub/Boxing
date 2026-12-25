import * as THREE from 'three'
import {
  BALL_TUNING as T,
  BALL_DOCK_MOBILE,
  HEADER_HEIGHT,
  KEYS_DESKTOP,
  SLOT_MIN_VISIBLE,
  type BallKey,
} from './config'

interface Anchor {
  y: number
  key: BallKey
}

export interface BallEngine {
  /** Applies the baked 2:1 canvas as the ball's surface. Call once. */
  setTexture(source: HTMLCanvasElement): void
  dispose(): void
}

const FOV = 36
const CAMERA_Z = 4.3

export function isLowEndDevice(): boolean {
  const nav = navigator as Navigator & { deviceMemory?: number }
  return (
    (nav.hardwareConcurrency ?? 8) <= 4 ||
    (nav.deviceMemory ?? 8) <= 4 ||
    (matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 500)
  )
}

/**
 * Creates the single WebGL scene. Throws if WebGL is unavailable so the
 * caller can fall back to a static image.
 */
export function createBallEngine(canvas: HTMLCanvasElement): BallEngine {
  const lowEnd = isLowEndDevice()
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !lowEnd,
    alpha: true,
    powerPreference: 'high-performance',
  })
  renderer.setPixelRatio(
    Math.min(devicePixelRatio, lowEnd ? T.maxPixelRatioLowEnd : T.maxPixelRatio),
  )
  renderer.outputColorSpace = THREE.SRGBColorSpace

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100)
  camera.position.z = CAMERA_Z

  // The photos already contain shading, so the lights are gentle.
  // Intensities are scaled by PI for three's physically based lighting.
  scene.add(new THREE.AmbientLight(0xffffff, 0.7 * Math.PI))
  const key = new THREE.DirectionalLight(0xfff1de, 0.3 * Math.PI)
  key.position.set(2, 3, 4)
  scene.add(key)
  const rim = new THREE.DirectionalLight(0x4da6ff, 0.9 * Math.PI)
  rim.position.set(-3, 1.5, -3)
  scene.add(rim)

  // A plain white sphere until the texture is ready.
  const material = new THREE.MeshStandardMaterial({
    color: 0xf2f4f6,
    roughness: 0.4,
    metalness: 0.03,
  })
  const geometry = new THREE.SphereGeometry(1, lowEnd ? 64 : 96, lowEnd ? 64 : 96)
  const ball = new THREE.Mesh(geometry, material)
  scene.add(ball)
  let texture: THREE.CanvasTexture | null = null

  // ---- Scroll -> target position -----------------------------------------
  const desktopQuery = matchMedia(T.desktopQuery)
  const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)')
  let anchors: Anchor[] = []

  let slots: HTMLElement[] = []

  // In Arabic the text sits on the other side, so the ball swaps sides too.
  const side = document.documentElement.dir === 'rtl' ? -1 : 1
  const mirrored = (k: BallKey): BallKey => [k[0] * side, k[1], k[2]]

  function measure() {
    slots = Array.from(document.querySelectorAll<HTMLElement>('[data-ball-slot]'))
    if (!desktopQuery.matches) {
      anchors = []
      return
    }
    const table = KEYS_DESKTOP
    const vh = innerHeight
    const next: Anchor[] = []
    document.querySelectorAll<HTMLElement>('[data-ball-section]').forEach((el) => {
      const keys = table[el.dataset.ballSection ?? '']?.map(mirrored)
      if (!keys?.length) return
      const rect = el.getBoundingClientRect()
      const top = rect.top + scrollY
      if (keys.length === 1) {
        next.push({ y: top + rect.height / 2, key: keys[0] })
        return
      }
      // Multi-keyframe sections are pinned: the viewport centre travels from
      // top + vh/2 to bottom - vh/2 while the section is stuck.
      const travel = Math.max(0, rect.height - vh)
      keys.forEach((k, j) => {
        next.push({ y: top + vh / 2 + travel * (j / (keys.length - 1)), key: k })
      })
    })
    anchors = next.sort((a, b) => a.y - b.y)
  }

  /**
   * Phones: the ball fills the slot of the section on screen, so its size and
   * position come straight from the layout. With no slot in view it docks.
   */
  function slotTarget(): { x: number; y: number; s: number } {
    const vw = innerWidth
    const vh = innerHeight
    const halfH = Math.tan((FOV / 2) * (Math.PI / 180)) * CAMERA_Z
    let best: DOMRect | null = null
    let bestScore = Infinity
    for (const el of slots) {
      const r = el.getBoundingClientRect()
      if (r.width === 0) continue
      const visible = Math.min(r.bottom, vh) - Math.max(r.top, HEADER_HEIGHT)
      if (visible < r.height * SLOT_MIN_VISIBLE) continue
      const score = Math.abs(r.top + r.height / 2 - vh * 0.45)
      if (score < bestScore) {
        best = r
        bestScore = score
      }
    }
    if (!best) {
      // Closing copy and footer: lift the ball out of view instead of docking over the text.
      const leave = Array.from(document.querySelectorAll<HTMLElement>('[data-ball-dock="off"]')).some((el) => {
        const r = el.getBoundingClientRect()
        return r.top < vh * 0.6 && r.bottom > vh * 0.4
      })
      const dock = mirrored(BALL_DOCK_MOBILE)
      return leave ? { x: dock[0], y: 1.5, s: dock[2] } : toTarget(dock)
    }
    const radius = Math.min(best.width, best.height) / 2
    return {
      x: (best.left + best.width / 2 - vw / 2) / (vw / 2),
      y: (vh / 2 - (best.top + best.height / 2)) / (vh / 2),
      // pixels -> world units at the ball's distance (1.03 allows for perspective)
      s: (radius * 2 * halfH) / vh / 1.03,
    }
  }

  function target(): { x: number; y: number; s: number } {
    if (!desktopQuery.matches) return slotTarget()
    if (!anchors.length) return { x: 0, y: 0, s: 1 }
    const y = scrollY + innerHeight / 2
    if (y <= anchors[0].y) return toTarget(anchors[0].key)
    const last = anchors[anchors.length - 1]
    if (y >= last.y) return toTarget(last.key)
    let i = 0
    while (i < anchors.length - 2 && y > anchors[i + 1].y) i++
    const a = anchors[i]
    const b = anchors[i + 1]
    const k = Math.min(1, Math.max(0, (y - a.y) / (b.y - a.y || 1)))
    const e = k * k * (3 - 2 * k)
    return {
      x: a.key[0] + (b.key[0] - a.key[0]) * e,
      y: a.key[1] + (b.key[1] - a.key[1]) * e,
      s: a.key[2] + (b.key[2] - a.key[2]) * e,
    }
  }
  const toTarget = (k: BallKey) => ({ x: k[0], y: k[1], s: k[2] })

  // ---- Drag to spin (with momentum) --------------------------------------
  let dragging = false
  let last = { x: 0, y: 0 }
  const spin = { x: T.idleSpin.x, y: T.idleSpin.y }
  const qStep = new THREE.Quaternion()
  const AX = new THREE.Vector3(1, 0, 0)
  const AY = new THREE.Vector3(0, 1, 0)

  // Ball position and size on screen, in CSS pixels. Updated every frame.
  const screen = { x: 0, y: 0, r: 0 }
  const centre = new THREE.Vector3()
  const edge = new THREE.Vector3()

  function updateScreenCircle() {
    centre.copy(ball.position).project(camera)
    edge.set(ball.position.x + ball.scale.x, ball.position.y, ball.position.z).project(camera)
    screen.x = (centre.x * 0.5 + 0.5) * innerWidth
    screen.y = (-centre.y * 0.5 + 0.5) * innerHeight
    screen.r = Math.hypot((edge.x - centre.x) * 0.5 * innerWidth, (edge.y - centre.y) * 0.5 * innerHeight)
  }

  /** True only when the pointer is directly over the ball (not over text or controls). */
  const overBall = (e: PointerEvent) =>
    e.target === canvas &&
    Math.hypot(e.clientX - screen.x, e.clientY - screen.y) <= Math.max(screen.r * 1.04, 28)

  const onPointerDown = (e: PointerEvent) => {
    if (!overBall(e)) return
    dragging = true
    last = { x: e.clientX, y: e.clientY }
    canvas.style.cursor = 'grabbing'
    canvas.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: PointerEvent) => {
    if (!dragging) {
      if (e.pointerType === 'mouse') canvas.style.cursor = overBall(e) ? 'grab' : ''
      return
    }
    spin.y = (e.clientX - last.x) * T.dragSensitivity
    spin.x = (e.clientY - last.y) * T.dragSensitivity
    last = { x: e.clientX, y: e.clientY }
    invalidate()
  }
  const onPointerUp = (e: PointerEvent) => {
    if (!dragging) return
    dragging = false
    canvas.style.cursor = e.pointerType === 'mouse' && overBall(e) ? 'grab' : ''
  }

  // ---- Animation loop ----------------------------------------------------
  const cur = { x: 0, y: 0, s: 1 }
  const t0 = performance.now()
  let lastTime = t0
  let raf = 0
  let disposed = false

  function frame(now: number) {
    raf = 0
    if (disposed) return
    const reduced = reducedQuery.matches
    const dt = Math.min(0.1, Math.max(0.001, (now - lastTime) / 1000))
    lastTime = now
    const f = dt * 60 // 1 at 60fps, so motion is identical on 120Hz screens

    // Chase the scroll target (smooth following instead of a jump)
    const tgt = target()
    const chase = reduced ? 1 : 1 - Math.pow(1 - T.chase, f)
    cur.x += (tgt.x - cur.x) * chase
    cur.y += (tgt.y - cur.y) * chase
    cur.s += (tgt.s - cur.s) * chase

    // Screen fractions (-1..1) to world units at the ball's distance
    const halfH = Math.tan((FOV / 2) * (Math.PI / 180)) * camera.position.z
    const halfW = halfH * camera.aspect

    // Intro: the ball flies in from far away, growing and spinning fast
    const k = reduced ? 1 : Math.min(1, (now - t0) / T.introMs)
    const e = 1 - Math.pow(1 - k, 3)
    const floatY = reduced ? 0 : Math.sin(now / 550) * T.floatAmplitude
    ball.position.set(cur.x * halfW, cur.y * halfH + floatY, (1 - e) * -7)
    ball.scale.setScalar(cur.s * (0.35 + 0.65 * e))
    updateScreenCircle()

    // Compose small rotations around the screen's X and Y axes
    const boost = 1 + (1 - e) * 9
    qStep.setFromAxisAngle(AY, spin.y * boost * f)
    ball.quaternion.premultiply(qStep)
    qStep.setFromAxisAngle(AX, spin.x * boost * f)
    ball.quaternion.premultiply(qStep)
    ball.quaternion.normalize()

    if (reduced) {
      // No momentum or idle spin: rotate only while the visitor drags.
      spin.x = 0
      spin.y = 0
    } else if (!dragging) {
      const friction = Math.pow(T.friction, f)
      spin.x *= friction
      spin.y = spin.y * friction + T.idleSpinFloor * (1 - friction)
    }

    renderer.render(scene, camera)
    if (!reduced && !document.hidden) raf = requestAnimationFrame(frame)
  }

  function invalidate() {
    if (!raf && !disposed && !document.hidden) {
      lastTime = performance.now()
      raf = requestAnimationFrame(frame)
    }
  }

  function resize() {
    renderer.setSize(innerWidth, innerHeight, false)
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    measure()
    invalidate()
  }

  const onVisibility = () => {
    if (document.hidden) {
      if (raf) cancelAnimationFrame(raf)
      raf = 0
    } else invalidate()
  }
  const onContextLost = (e: Event) => e.preventDefault()

  canvas.addEventListener('pointerdown', onPointerDown)
  addEventListener('pointermove', onPointerMove)
  addEventListener('pointerup', onPointerUp)
  addEventListener('pointercancel', onPointerUp)
  addEventListener('scroll', invalidate, { passive: true })
  addEventListener('resize', resize)
  addEventListener('load', resize)
  document.addEventListener('visibilitychange', onVisibility)
  canvas.addEventListener('webglcontextlost', onContextLost)
  canvas.addEventListener('webglcontextrestored', invalidate)
  reducedQuery.addEventListener('change', invalidate)
  desktopQuery.addEventListener('change', resize)

  // Section heights change as fonts and images settle.
  const observer = new ResizeObserver(() => {
    measure()
    invalidate()
  })
  observer.observe(document.body)

  resize()

  return {
    setTexture(source) {
      texture = new THREE.CanvasTexture(source)
      texture.colorSpace = THREE.SRGBColorSpace
      texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
      material.map = texture
      material.color.set(0xffffff)
      material.needsUpdate = true
      invalidate()
    },
    dispose() {
      disposed = true
      if (raf) cancelAnimationFrame(raf)
      observer.disconnect()
      canvas.removeEventListener('pointerdown', onPointerDown)
      removeEventListener('pointermove', onPointerMove)
      removeEventListener('pointerup', onPointerUp)
      removeEventListener('pointercancel', onPointerUp)
      removeEventListener('scroll', invalidate)
      removeEventListener('resize', resize)
      removeEventListener('load', resize)
      document.removeEventListener('visibilitychange', onVisibility)
      canvas.removeEventListener('webglcontextlost', onContextLost)
      canvas.removeEventListener('webglcontextrestored', invalidate)
      reducedQuery.removeEventListener('change', invalidate)
      desktopQuery.removeEventListener('change', resize)
      texture?.dispose()
      material.dispose()
      geometry.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
