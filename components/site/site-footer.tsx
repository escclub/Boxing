import Link from 'next/link'
import { EsccMark } from '@/components/site/escc-mark'
import { SocialLinks } from '@/components/site/social-links'
import { event } from '@/lib/site-config'

const footerLinks = [
  { href: '/#about', label: 'About the league' },
  { href: '/#clubs', label: 'Clubs' },
  { href: '/#how-it-works', label: 'How it works' },
  { href: '/#road', label: 'Road to kick-off' },
  { href: '/register', label: 'Register' },
]

export function SiteFooter() {
  const year = new Date().getFullYear()
  return (
    <footer
      data-ball-section="footer"
      data-ball-dock="off"
      className="relative z-10 border-t border-border bg-background px-4"
    >
      <div className="mx-auto grid max-w-6xl gap-10 pb-8 pt-12 md:grid-cols-[minmax(0,1fr)_auto_auto] md:gap-16">
        <div className="flex max-w-xs flex-col gap-3">
          <Link href="/" aria-label={`${event.title} home`} className="flex items-center gap-3 self-start">
            <EsccMark className="h-9" />
            <span className="font-display text-xl font-bold uppercase leading-none tracking-wide">
              {event.title}
            </span>
          </Link>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {event.titleIsProvisional && 'Working title · '}
            {event.organiserFull} ({event.organiser})
            <br />
            {event.seasonLabel}
          </p>
        </div>

        <nav aria-label="Footer">
          <p className="font-display text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            The league
          </p>
          <ul className="mt-3 grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
            {footerLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-foreground/80 transition-colors hover:text-accent"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <p className="font-display text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            Follow ESCC
          </p>
          <SocialLinks className="mt-3" />
        </div>
      </div>

      <div className="mx-auto flex max-w-6xl flex-col gap-2 border-t border-border py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <span>&copy; {year} {event.organiserFull}. All rights reserved.</span>
        <span>Website developed by Djahara Aisha and Mohammed Abdullah Hamadi</span>
      </div>
    </footer>
  )
}
