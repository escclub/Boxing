'use client'

import { ClipboardList, GraduationCap, History, SlidersHorizontal, Users } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Link, usePathname } from '@/i18n/navigation'
import { cn } from '@/lib/utils'

/** `short` is for the bar at the bottom of a phone, where five names share one row. */
const sections = [
  { href: '/admin', label: 'registrations', short: 'teams', icon: ClipboardList },
  { href: '/admin/users', label: 'users', short: 'users', icon: Users },
  { href: '/admin/schools', label: 'schools', short: 'schools', icon: GraduationCap },
  { href: '/admin/settings', label: 'settings', short: 'settings', icon: SlidersHorizontal },
  { href: '/admin/audit', label: 'audit', short: 'auditShort', icon: History },
] as const

export function AdminNav({ bar = false }: { bar?: boolean }) {
  const t = useTranslations('admin')
  const pathname = usePathname()
  return (
    <nav
      aria-label={t('nav')}
      className={cn(
        bar &&
          'fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden',
      )}
    >
      <ul className={bar ? 'mx-auto grid max-w-xl grid-cols-5' : 'flex flex-col gap-1'}>
        {sections.map(({ href, label, short, icon: Icon }) => {
          const active =
            href === '/admin' ? pathname === '/admin' || pathname.startsWith('/admin/teams') : pathname.startsWith(href)
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center font-medium transition-colors',
                  bar
                    ? 'h-16 flex-col justify-center gap-1 px-0.5 text-center text-[0.6875rem] leading-tight focus-visible:-outline-offset-2'
                    : 'h-11 gap-3 rounded-lg px-3 text-[0.9375rem]',
                  active
                    ? cn('text-foreground', !bar && 'bg-muted')
                    : cn('text-muted-foreground hover:text-foreground', !bar && 'hover:bg-muted/50'),
                )}
              >
                <Icon className={cn('size-5 shrink-0', active && 'text-accent')} aria-hidden="true" />
                {t(bar ? short : label)}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
