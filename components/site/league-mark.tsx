import { cn } from '@/lib/utils'

/** The league's logo, from ESCC's design files. It takes the colour of the text around it. */
export function LeagueMark({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="122 142.5 216.5 150.5"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('h-8 w-auto shrink-0', className)}
    >
      <path
        d="M109.84,225.34h139.61v28.4c0,1.65-1.34,2.98-2.98,2.98h-107.94c-15.83,0-28.68-12.85-28.68-28.68v-2.7h0Z"
        transform="translate(-120.15 218.79) rotate(-49.06)"
      />
      <path
        d="M206.8,233.46h117.66v28.43c0,1.63-1.33,2.96-2.96,2.96h-86.62c-15.5,0-28.08-12.58-28.08-28.08v-3.3h0Z"
        transform="translate(-96.64 286.53) rotate(-49.06)"
      />
      <path
        d="M227.64,156.02h59.92v31.94h-90.49v-1.37c0-16.87,13.7-30.57,30.57-30.57Z"
        transform="translate(171.98 -116.72) rotate(40.94)"
      />
      <circle cx="316.04" cy="270.29" r="22.31" />
    </svg>
  )
}
