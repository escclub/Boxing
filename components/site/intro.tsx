import { useTranslations } from 'next-intl'
import { BallSlot } from '@/components/ball/ball-slot'
import { Marquee } from '@/components/site/marquee'
import { Reveal } from '@/components/site/reveal'
import { StatTile } from '@/components/site/stat-tile'
import { WordReveal } from '@/components/site/word-reveal'

const stats = [
  { value: 3, label: 'statWeeks' },
  { value: 6, label: 'statTeams' },
  { value: 6, label: 'statClubs' },
  { value: 1, label: 'statTrophy' },
] as const

export function Intro() {
  const t = useTranslations('home')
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
            <WordReveal text={t('introLine1')} />
            <WordReveal text={t('introLine2')} className="text-accent" delay={0.3} />
          </h2>
          <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map((s, i) => (
              <StatTile key={s.label} value={s.value} label={t(s.label)} index={i} />
            ))}
          </ul>
        </div>
      </div>

      <Marquee />
    </section>
  )
}
