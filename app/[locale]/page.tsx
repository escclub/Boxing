import { getLocale, getTranslations } from 'next-intl/server'
import { FootballScene } from '@/components/ball/football-scene'
import { ClientMessages } from '@/components/client-messages'
import { BigSix } from '@/components/site/big-six'
import { FinalCta } from '@/components/site/final-cta'
import { Hero } from '@/components/site/hero'
import { Intro } from '@/components/site/intro'
import { Involved } from '@/components/site/involved'
import { PitchBackdrop } from '@/components/site/pitch-backdrop'
import { SiteFooter } from '@/components/site/site-footer'
import { Timeline } from '@/components/site/timeline'
import { registrationState } from '@/lib/registration-window'
import { getSettings, type Settings } from '@/lib/settings'
import { milestoneIds, type Milestone } from '@/lib/site-config'
import { formatDate } from '@/lib/time'

/** The two registration steps follow the dates set by an admin. */
function currentMilestones(settings: Settings, locale: string, kickoffLabel: string): Milestone[] {
  const state = registrationState(settings)
  const known: Partial<Record<Milestone['id'], Omit<Milestone, 'id'>>> = {
    'registration-opens': {
      status: state === 'open' ? 'current' : state === 'closed' ? 'completed' : 'upcoming',
      dateLabel: settings.registrationOpensAt ? formatDate(settings.registrationOpensAt, locale) : undefined,
    },
    'registration-deadline': {
      status: state === 'closed' ? 'completed' : 'upcoming',
      dateLabel: settings.registrationClosesAt ? formatDate(settings.registrationClosesAt, locale) : undefined,
    },
    kickoff: { status: 'upcoming', dateLabel: kickoffLabel },
  }
  return milestoneIds.map((id) => ({ id, status: 'upcoming', ...known[id] }))
}

export default async function HomePage() {
  const [locale, t, settings] = await Promise.all([getLocale(), getTranslations('milestones'), getSettings()])
  return (
    <div className="ball-page relative">
      <PitchBackdrop />
      <FootballScene />
      {/* Ignores the pointer so drags reach the canvas; controls opt back in. */}
      <main className="pointer-events-none relative z-10">
        <ClientMessages only={['home', 'clubs', 'milestones']}>
          <Hero />
          <Intro />
          <BigSix />
          <Involved />
          <Timeline milestones={currentMilestones(settings, locale, t('kickoff.date'))} />
          <FinalCta />
        </ClientMessages>
      </main>
      <SiteFooter />
    </div>
  )
}
