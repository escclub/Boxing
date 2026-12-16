/**
 * Fixed atmosphere behind everything (including the ball): mown-pitch
 * stripes, faint centre-circle markings and two stadium floodlights.
 */
export function PitchBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div
        className="absolute inset-0 opacity-100"
        style={{
          backgroundImage:
            'repeating-linear-gradient(90deg, rgb(255 255 255 / 0.022) 0 7rem, transparent 7rem 14rem)',
        }}
      />
      <svg
        className="absolute left-1/2 top-1/2 w-[140vmax] max-w-none -translate-x-1/2 -translate-y-1/2 text-foreground/[0.05]"
        viewBox="0 0 1000 1000"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
      >
        <circle cx="500" cy="500" r="190" />
        <circle cx="500" cy="500" r="6" fill="currentColor" />
        <line x1="0" y1="500" x2="1000" y2="500" />
      </svg>
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(60rem 38rem at 8% -6%, rgb(255 244 214 / 0.13), transparent 70%), radial-gradient(60rem 38rem at 92% -6%, rgb(255 244 214 / 0.1), transparent 70%), radial-gradient(90rem 30rem at 50% 118%, rgb(0 0 0 / 0.55), transparent 70%)',
        }}
      />
    </div>
  )
}
