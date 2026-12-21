'use client'

import { useEffect, useRef } from 'react'

/** Fixed night stadium behind everything, fading as you scroll, with blue and pitch-green glows. */
export function PitchBackdrop() {
  const stadium = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const fade = () => {
      if (stadium.current) {
        stadium.current.style.opacity = String(Math.max(0.16, 1 - scrollY / (innerHeight * 0.9)))
      }
    }
    fade()
    addEventListener('scroll', fade, { passive: true })
    return () => removeEventListener('scroll', fade)
  }, [])

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10">
      <div
        ref={stadium}
        className="absolute inset-0 bg-cover bg-[center_40%]"
        style={{
          backgroundImage:
            'linear-gradient(to bottom, rgb(4 10 24 / 0.3), rgb(4 10 24 / 0.05) 40%, rgb(4 10 24 / 0.82)), url(https://i.pinimg.com/736x/c0/c5/dd/c0c5dd769be66c2bc31842ec015a628c.jpg)',
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(ellipse at 50% 115%, rgb(30 110 70 / 0.28), transparent 55%), radial-gradient(ellipse at 50% -10%, rgb(60 140 255 / 0.22), transparent 55%)',
        }}
      />
    </div>
  )
}
