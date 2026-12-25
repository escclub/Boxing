import { CalendarDays, Users } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { BallSlot } from '@/components/ball/ball-slot'
import { CtaLink } from '@/components/site/cta-link'
import { event } from '@/lib/site-config'

export function Hero() {
  const t = useTranslations()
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
            {t('home.presents')}
          </p>
          <h1
            id="hero-title"
            className="scroll-shadow mt-4 font-display text-[clamp(3.1rem,9vw,7.25rem)] font-bold uppercase leading-[0.98] text-balance"
          >
            {t('home.heroTeams')}
            <br />
            {t('home.heroClubs')}
            <br />
            <span className="text-primary">{t('home.heroTrophy')}</span>
          </h1>
          <p className="scroll-shadow mt-6 font-display text-2xl font-semibold text-accent sm:text-3xl">
            <bdi lang="en">{event.slogan}</bdi>
          </p>
          <p className="scroll-shadow mt-3 max-w-xl text-lg leading-relaxed text-muted-foreground">
            {t('home.heroText')}
          </p>

          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-base font-medium">
            <li className="flex items-center gap-2">
              <CalendarDays className="size-5 text-accent" aria-hidden="true" />
              {t('common.season')}
            </li>
            <li className="flex items-center gap-2">
              <Users className="size-5 text-accent" aria-hidden="true" />
              {t('home.organisedBy')}
            </li>
          </ul>

          <div className="mt-8 flex flex-wrap gap-3">
            <CtaLink href="/register">{t('header.registerLong')}</CtaLink>
            <CtaLink href="#clubs" variant="outline">
              {t('home.exploreClubs')}
            </CtaLink>
          </div>
        </div>
      </div>
    </section>
  )
}
