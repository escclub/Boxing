import { BallSlot } from '@/components/ball/ball-slot'
import { Marquee } from '@/components/site/marquee'
import { Reveal } from '@/components/site/reveal'
import { StatTile } from '@/components/site/stat-tile'
import { WordReveal } from '@/components/site/word-reveal'

const stats = [
  { value: 3, label: 'Weeks of football' },
  { value: 6, label: 'Student teams' },
  { value: 6, label: 'Club identities' },
  { value: 1, label: 'Trophy' },
] as const

export function Intro() {
  return (
    <section
      id="about"
      data-ball-section="about"
      aria-labelledby="about-title"
      className="relative flex flex-col justify-between gap-10 overflow-hidden pb-10 pt-10 lg:min-h-svh lg:gap-16 lg:py-24"
    >
      <BallSlot />
      <div className="mx-auto flex w-full max-w-7xl px-5 lg:justify-end lg:px-8">
        <div className="max-w-xl">
          <h2
            id="about-title"
            className="scroll-shadow font-display text-[clamp(2.8rem,7vw,6rem)] font-extrabold uppercase leading-[0.9]"
          >
            <WordReveal text="A new tradition" />
            <WordReveal text="begins." className="text-accent" delay={0.3} />
          </h2>
          <Reveal delay={0.2}>
            <p className="scroll-shadow mt-6 text-lg leading-relaxed text-muted-foreground">
              Three weeks. Six teams. Six club identities. A new competition bringing ENSIA
              students together through football.
            </p>
          </Reveal>

          <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map((s, i) => (
              <StatTile key={s.label} value={s.value} label={s.label} index={i} />
            ))}
          </ul>
        </div>
      </div>

      <Marquee />
    </section>
  )
}
