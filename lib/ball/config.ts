/**
 * All tunable values for the moving football live here.
 * Keyframes are [x, y, scale]:
 *   x: -1 = left edge of the screen, 0 = centre, 1 = right edge
 *   y: -1 = bottom, 1 = top
 * A section with several keyframes moves the ball through them as you scroll
 * through that section; a section with one keyframe holds the ball there.
 */

export type BallKey = readonly [x: number, y: number, scale: number]
export type BallKeyTable = Record<string, readonly BallKey[]>

export const BALL_ASSETS = {
  /** The Premier League ball, unwrapped to cover the whole sphere. */
  wrapUrl: '/ball/wrap.jpg?v=5',
  /** Still photo shown while loading or without WebGL. */
  frontUrl: '/ball/front.jpg?v=5',
}

export const BALL_TUNING = {
  textureWidth: 2048,
  textureWidthLowEnd: 1024,
  /** Share of the remaining distance covered per 60fps frame. */
  chase: 0.08,
  /** Spin speed kept per 60fps frame after letting go. */
  friction: 0.95,
  dragSensitivity: 0.0065,
  idleSpin: { x: 0.0025, y: 0.006 },
  idleSpinFloor: 0.003,
  introMs: 1700,
  floatAmplitude: 0.03,
  maxPixelRatio: 1.75,
  maxPixelRatioLowEnd: 1.25,
  /** Layout switch. Matches Tailwind's `lg` breakpoint. */
  desktopQuery: '(min-width: 1024px)',
}

export const KEYS_DESKTOP: BallKeyTable = {
  hero: [[0.5, 0.02, 0.92]],
  about: [[-0.52, 0, 0.85]],
  clubs: [[-0.6, 0, 0.7]],
  how: [[0.62, 0, 0.8]],
  // Rolls left to right above the timeline track as it scrolls.
  road: [
    [-0.74, 0.3, 0.34],
    [0, 0.3, 0.34],
    [0.74, 0.3, 0.34],
  ],
  register: [[0, 0.26, 0.72]],
  // The ball lifts out of view as the footer rises, so it never sits behind the closing copy.
  footer: [[0, 1.5, 0.72]],
}

/**
 * Phones and small tablets do not use keyframes. The ball sits inside the
 * `[data-ball-slot]` element of whichever section is on screen, so it always
 * matches that layout. When no slot is mostly visible (tall text sections such
 * as the timeline) it docks small beside the content: [x, y, scale] as above.
 */
export const BALL_DOCK_MOBILE: BallKey = [0.8, 0.68, 0.12]

/** A slot counts as on screen once this share of it is visible. */
export const SLOT_MIN_VISIBLE = 0.45
/** Height of the fixed header, which slots must clear. */
export const HEADER_HEIGHT = 64
