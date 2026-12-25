import { getTranslations } from 'next-intl/server'
import { PitchBackdrop } from '@/components/site/pitch-backdrop'
import { SiteFooter } from '@/components/site/site-footer'
import { getSettings } from '@/lib/settings'
import { cn } from '@/lib/utils'

export async function PageShell({
  title,
  accent,
  text,
  narrow,
  children,
}: {
  title: string
  accent: string
  text?: React.ReactNode
  narrow?: boolean
  children?: React.ReactNode
}) {
  const [t, { leagueName }] = await Promise.all([getTranslations('common'), getSettings()])
  return (
    <>
      <PitchBackdrop />
      <main className={cn('mx-auto min-h-[70svh] px-5 pb-24 pt-32 lg:px-8', narrow ? 'max-w-xl' : 'max-w-3xl')}>
        <p className="font-display text-base font-semibold uppercase tracking-[0.22em] text-accent">
          {leagueName} &middot; {t('season')}
        </p>
        <h1 className="mt-3 font-display text-[clamp(2.75rem,8vw,5rem)] font-extrabold uppercase leading-[0.95] text-balance">
          {title} <span className="text-primary">{accent}</span>
        </h1>
        {text && <p className="mt-5 text-lg leading-relaxed text-muted-foreground">{text}</p>}
        <div className="mt-10">{children}</div>
      </main>
      <SiteFooter />
    </>
  )
}
