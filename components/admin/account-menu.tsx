'use client'

import { Menu } from '@base-ui/react/menu'
import { Check, ChevronsUpDown, ExternalLink, LogOut } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { popupClass, popupItemClass } from '@/components/admin/ui'
import { useChangeLanguage } from '@/components/site/language-switch'
import { getPathname } from '@/i18n/navigation'
import { localeNames, routing, type Locale } from '@/i18n/routing'
import { authClient } from '@/lib/auth-client'
import { cn } from '@/lib/utils'

/** The signed-in admin, with the language, the way back to the site and signing out. */
export function AccountMenu({ name, email, compact = false }: { name: string; email: string; compact?: boolean }) {
  const t = useTranslations()
  const locale = useLocale()
  const changeLanguage = useChangeLanguage()

  const signOut = async () => {
    await authClient.signOut()
    window.location.assign(getPathname({ href: '/', locale }))
  }
  const initial = (
    <span
      aria-hidden="true"
      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent/15 font-semibold uppercase text-accent"
    >
      {[...name][0]}
    </span>
  )

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={compact ? t('admin.account') : undefined}
        className={cn(
          'flex items-center rounded-lg text-start hover:bg-muted data-popup-open:bg-muted',
          compact ? 'size-11 justify-center' : 'w-full gap-3 p-2',
        )}
      >
        {initial}
        {!compact && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">{name}</span>
              <span className="block truncate text-xs text-muted-foreground">
                <bdi dir="ltr">{email}</bdi>
              </span>
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </>
        )}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner
          align={compact ? 'end' : 'start'}
          side={compact ? 'bottom' : 'top'}
          sideOffset={8}
          collisionPadding={12}
          className="admin z-[70] outline-none"
        >
          <Menu.Popup className={cn(popupClass, 'w-60')}>
            {compact && (
              <p className="px-3 py-2 text-sm">
                <span className="block truncate font-semibold">{name}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  <bdi dir="ltr">{email}</bdi>
                </span>
              </p>
            )}
            <Menu.RadioGroup value={locale} onValueChange={(next: Locale) => changeLanguage(next)}>
              <Menu.GroupLabel className="px-3 pb-1 pt-2 text-xs text-muted-foreground">
                {t('common.language')}
              </Menu.GroupLabel>
              {routing.locales.map((code) => (
                <Menu.RadioItem key={code} value={code} lang={code} className={cn(popupItemClass, 'justify-between')}>
                  {localeNames[code]}
                  <Menu.RadioItemIndicator>
                    <Check className="size-4 text-accent" />
                  </Menu.RadioItemIndicator>
                </Menu.RadioItem>
              ))}
            </Menu.RadioGroup>
            <Menu.Separator className="mx-3 my-1.5 h-px bg-border" />
            <Menu.LinkItem href={getPathname({ href: '/', locale })} className={popupItemClass}>
              <ExternalLink className="size-4 text-muted-foreground" aria-hidden="true" />
              {t('admin.viewSite')}
            </Menu.LinkItem>
            <Menu.Item onClick={signOut} className={popupItemClass}>
              <LogOut className="size-4 text-muted-foreground rtl:rotate-180" aria-hidden="true" />
              {t('header.signOut')}
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
