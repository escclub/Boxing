import { CalendarDays, Users } from 'lucide-react'
import { BallSlot } from '@/components/ball/ball-slot'
import { CtaLink } from '@/components/site/cta-link'
import { event } from '@/lib/site-config'

export function Hero() {
  return (
    <section
      id="top"
      data-ball-section="hero"
      aria-labelledby="hero-title"
      className="flex flex-col px-5 pb-10 pt-20 lg:min-h-svh lg:flex-row lg:items-center lg:px-8 lg:pt-28"
    >
      <BallSlot className="mb-6" />
      <div className="mx-auto w-full max-w-7xl">
        <div className="max-w-2xl">
          <p className="scroll-shadow font-display text-base font-semibold uppercase tracking-[0.22em] text-accent sm:text-lg">
            ENSIA Sports &amp; Culture Club presents
          </p>
          <h1
            id="hero-title"
            className="scroll-shadow mt-4 font-display text-[clamp(3.4rem,10.5vw,8.5rem)] font-extrabold uppercase leading-[0.86] tracking-tight text-balance"
          >
            Six teams.
            <br />
            Six clubs.
            <br />
            <span className="text-primary">One trophy.</span>
          </h1>
          <p className="scroll-shadow mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
            A new student football competition is coming to ENSIA. Six teams will represent six
            iconic clubs and compete across three weeks for the title.
          </p>

          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-base font-medium">
            <li className="flex items-center gap-2">
              <CalendarDays className="size-5 text-accent" aria-hidden="true" />
              {event.seasonLabel}
            </li>
            <li className="flex items-center gap-2">
              <Users className="size-5 text-accent" aria-hidden="true" />
              Organized by {event.organiser}
            </li>
          </ul>

          <div className="mt-8 flex flex-wrap gap-3">
            <CtaLink href="/register">Register your team</CtaLink>
            <CtaLink href="#clubs" variant="outline">
              Explore the clubs
            </CtaLink>
          </div>
        </div>
      </div>
    </section>
  )
}
