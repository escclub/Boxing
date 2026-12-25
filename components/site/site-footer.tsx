import { getTranslations } from 'next-intl/server'
import { EsccMark } from '@/components/site/escc-mark'
import { LeagueMark } from '@/components/site/league-mark'
import { SocialLinks } from '@/components/site/social-links'
import { Link } from '@/i18n/navigation'
import { getSettings } from '@/lib/settings'
import { event } from '@/lib/site-config'

export async function SiteFooter() {
  const [t, { leagueName }] = await Promise.all([getTranslations(), getSettings()])
  const links = [
    { href: '/#about', label: t('footer.about') },
    { href: '/#clubs', label: t('header.clubs') },
    { href: '/#how-it-works', label: t('header.how') },
    { href: '/#road', label: t('header.road') },
    { href: '/register', label: t('header.register') },
  ]
  return (
    <footer
      data-ball-section="footer"
      data-ball-dock="off"
      className="relative z-10 border-t border-border bg-background px-4"
    >
      <div className="mx-auto grid max-w-6xl gap-10 pb-8 pt-12 md:grid-cols-[minmax(0,1fr)_auto_auto] md:gap-16">
        <div className="flex max-w-xs flex-col gap-3">
          <Link
            href="/"
            aria-label={t('footer.homeLabel', { league: leagueName })}
            className="flex items-center gap-3 self-start"
          >
            <LeagueMark />
            <span className="font-display text-xl font-bold uppercase leading-none tracking-wide">{leagueName}</span>
          </Link>
          <p lang="en" dir="ltr" className="self-start font-display font-semibold">
            {event.slogan}
          </p>
          <div className="flex items-center gap-3 text-sm leading-relaxed text-muted-foreground">
            <EsccMark className="h-9" />
            <p>
              {t('common.organiser')} (ESCC)
              <br />
              {t('common.season')}
            </p>
          </div>
        </div>

        <nav aria-label={t('footer.league')}>
          <p className="font-display text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            {t('footer.league')}
          </p>
          <ul className="mt-3 grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-foreground/80 transition-colors hover:text-accent">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <p className="font-display text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            {t('footer.follow')}
          </p>
          <SocialLinks className="mt-3" />
        </div>
      </div>

      <div className="mx-auto flex max-w-6xl flex-col gap-2 border-t border-border py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <span>
          &copy; {new Date().getFullYear()} {t('common.organiser')}. {t('footer.rights')}
        </span>
        <span>{t('footer.credits')}</span>
      </div>
    </footer>
  )
}
