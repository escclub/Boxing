'use client'

import { useEffect, useRef, useState } from 'react'
import { BALL_ASSETS, BALL_TUNING } from '@/lib/ball/config'

type Status = 'loading' | 'rendering' | 'ready' | 'texture-error' | 'unsupported'

/**
 * Fixed, transparent WebGL canvas that sits behind the page content.
 * Three.js is loaded lazily so it never blocks the first paint.
 */
export function FootballScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [status, setStatus] = useState<Status>('loading')

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const abort = new AbortController()
    let dispose: (() => void) | undefined

    async function start(target: HTMLCanvasElement) {
      const [{ createBallEngine, isLowEndDevice }, { buildBallTexture }] = await Promise.all([
        import('@/lib/ball/engine'),
        import('@/lib/ball/texture'),
      ])
      if (abort.signal.aborted) return

      let engine: ReturnType<typeof createBallEngine>
      try {
        engine = createBallEngine(target)
      } catch (error) {
        console.warn('[football] WebGL is unavailable, using the static ball.', error)
        setStatus('unsupported')
        return
      }
      dispose = engine.dispose
      if (abort.signal.aborted) {
        engine.dispose()
        return
      }
      setStatus('rendering')

      try {
        const baked = await buildBallTexture({
          ...BALL_ASSETS,
          width: isLowEndDevice() ? BALL_TUNING.textureWidthLowEnd : BALL_TUNING.textureWidth,
          signal: abort.signal,
        })
        if (abort.signal.aborted) return
        engine.setTexture(baked)
        setStatus('ready')
      } catch (error) {
        if ((error as Error).name === 'AbortError') return
        // The white sphere stays; the page is fully usable.
        console.warn('[football] Could not build the ball texture.', error)
        setStatus('texture-error')
      }
    }

    start(canvas)
    return () => {
      abort.abort()
      dispose?.()
    }
  }, [])

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        data-status={status}
        className="fixed inset-0 z-0 h-full w-full touch-pan-y"
        style={{ opacity: status === 'loading' || status === 'unsupported' ? 0 : 1 }}
      />
      {(status === 'loading' || status === 'unsupported') && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-0 h-svh overflow-hidden"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={BALL_ASSETS.frontUrl}
            alt=""
            width={1200}
            height={1200}
            className="absolute -end-[12vw] top-1/2 size-[min(80vw,40rem)] -translate-y-1/2 rounded-full max-lg:end-1/2 max-lg:top-24 max-lg:size-[60vw] max-lg:translate-x-1/2 max-lg:translate-y-0 max-lg:rtl:-translate-x-1/2"
          />
        </div>
      )}
    </>
  )
}
