import { cn } from '@/lib/utils'

/**
 * Empty square that reserves room for the football on phones. The ball is
 * drawn by the fixed canvas, which moves into this slot while it is on screen.
 * Hidden on desktop, where fixed keyframes position the ball instead.
 */
export function BallSlot({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      data-ball-slot
      className={cn('mx-auto aspect-square w-[min(62vw,32svh)] shrink-0 lg:hidden', className)}
    />
  )
}
