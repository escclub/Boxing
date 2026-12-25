'use client'

import { useTranslations } from 'next-intl'
import { Link, usePathname } from '@/i18n/navigation'
import { cn } from '@/lib/utils'

const sections = [
  { href: '/admin', label: 'registrations' },
  { href: '/admin/users', label: 'users' },
  { href: '/admin/schools', label: 'schools' },
  { href: '/admin/settings', label: 'settings' },
  { href: '/admin/audit', label: 'audit' },
] as const

export function AdminNav() {
  const t = useTranslations('admin')
  const pathname = usePathname()
  return (
    <nav aria-label={t('nav')} className="-mx-4 mt-3 overflow-x-auto px-4">
      <ul className="flex w-max gap-2 border-b border-border">
        {sections.map(({ href, label }) => {
          const active =
            href === '/admin' ? pathname === '/admin' || pathname.startsWith('/admin/teams') : pathname.startsWith(href)
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-11 items-center border-b-2 px-3 font-medium',
                  active ? 'border-accent' : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
              >
                {t(label)}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
