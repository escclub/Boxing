'use client'

import { Menu, X } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'
import { LanguageSwitch } from '@/components/site/language-switch'
import { LeagueMark } from '@/components/site/league-mark'
import { Link, getPathname, usePathname } from '@/i18n/navigation'
import { authClient } from '@/lib/auth-client'
import { cn } from '@/lib/utils'

const navLinks = [
  { label: 'home', href: '/#top' },
  { label: 'clubs', href: '/#clubs' },
  { label: 'how', href: '/#how-it-works' },
  { label: 'road', href: '/#road' },
] as const

const linkClass = 'text-sm font-medium text-muted-foreground transition-colors hover:text-foreground'
const bigLinkClass =
  'flex min-h-12 w-full items-center text-start font-display text-2xl font-bold uppercase tracking-wide'

export function SiteHeader({ leagueName, user }: { leagueName: string; user: { isAdmin: boolean } | null }) {
  const t = useTranslations('header')
  const locale = useLocale()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const close = () => setOpen(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  // The admin panel has its own menu. Anyone else sees "page not found" there, with this one.
  if (user?.isAdmin && /^\/admin(\/|$)/.test(pathname)) return null

  const signOut = async () => {
    await authClient.signOut()
    window.location.assign(getPathname({ href: '/', locale }))
  }

  const accountLinks = user
    ? [...(user.isAdmin ? [{ label: 'admin', href: '/admin' } as const] : [])]
    : [{ label: 'signIn', href: '/sign-in' } as const]
  const cta = user ? ({ label: 'myTeam', href: '/team' } as const) : ({ label: 'register', href: '/register' } as const)

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-colors duration-300',
        scrolled || open
          ? 'border-b border-border bg-background/85 backdrop-blur-md'
          : 'border-b border-transparent',
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 lg:px-8">
        <Link href="/" className="flex min-w-0 items-center gap-3" onClick={close}>
          <LeagueMark />
          <span className="truncate font-display text-xl font-bold uppercase leading-none tracking-wide">
            {leagueName}
          </span>
        </Link>

        <nav aria-label={t('primary')} className="hidden items-center gap-5 lg:flex xl:gap-7">
          {[...navLinks, ...accountLinks].map((link) => (
            <Link key={link.href} href={link.href} className={linkClass}>
              {t(link.label)}
            </Link>
          ))}
          {user && (
            <button type="button" onClick={signOut} className={linkClass}>
              {t('signOut')}
            </button>
          )}
          <LanguageSwitch />
          <Link
            href={cta.href}
            className="inline-flex h-10 items-center whitespace-nowrap rounded-full bg-primary px-5 font-display text-base font-bold uppercase tracking-wider text-primary-foreground transition-colors hover:bg-primary/85"
          >
            {t(cta.label)}
          </Link>
        </nav>

        <button
          type="button"
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-border lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? t('closeMenu') : t('openMenu')}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {open && (
        <nav
          id="mobile-menu"
          aria-label={t('mobile')}
          className="max-h-[calc(100svh-4rem)] overflow-y-auto border-t border-border lg:hidden"
        >
          <ul className="mx-auto flex max-w-7xl flex-col gap-1 px-5 py-4">
            {[...navLinks, ...accountLinks].map((link) => (
              <li key={link.href}>
                <Link href={link.href} onClick={close} className={bigLinkClass}>
                  {t(link.label)}
                </Link>
              </li>
            ))}
            {user && (
              <li>
                <button type="button" onClick={signOut} className={bigLinkClass}>
                  {t('signOut')}
                </button>
              </li>
            )}
            <li className="py-2">
              <LanguageSwitch />
            </li>
            <li>
              <Link
                href={cta.href}
                onClick={close}
                className="flex min-h-12 items-center justify-center rounded-full bg-primary font-display text-xl font-bold uppercase tracking-wider text-primary-foreground"
              >
                {user ? t('myTeam') : t('registerLong')}
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </header>
  )
}
