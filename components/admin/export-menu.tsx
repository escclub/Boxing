'use client'

import { Menu } from '@base-ui/react/menu'
import { ChevronDown, Download, FileSpreadsheet, FileText, Mail } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { adminButton, popupClass, popupItemClass } from '@/components/admin/ui'
import { cn } from '@/lib/utils'

const files = [
  { kind: 'csv', icon: FileText, label: 'exportCsv', hint: 'exportCsvHint' },
  { kind: 'xlsx', icon: FileSpreadsheet, label: 'exportExcel', hint: 'exportExcelHint' },
  { kind: 'txt', icon: Mail, label: 'exportEmails', hint: 'exportEmailsHint' },
] as const

/** `query` holds the filters on screen, so a download always matches the list. */
export function ExportMenu({ query }: { query: string }) {
  const t = useTranslations('admin')
  return (
    <Menu.Root>
      <Menu.Trigger className={adminButton('outline')}>
        <Download className="size-4" aria-hidden="true" />
        {t('export')}
        <ChevronDown className="size-4 text-muted-foreground" aria-hidden="true" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={6} collisionPadding={12} className="admin z-[70] outline-none">
          <Menu.Popup className={cn(popupClass, 'w-[min(20rem,var(--available-width))]')}>
            {files.map(({ kind, icon: Icon, label, hint }) => (
              <Menu.LinkItem
                key={kind}
                href={`/api/admin/export/${kind}?${query}`}
                download
                closeOnClick
                className={cn(popupItemClass, 'items-start')}
              >
                <Icon className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden="true" />
                <span>
                  <span className="block font-semibold">{t(label)}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">{t(hint)}</span>
                </span>
              </Menu.LinkItem>
            ))}
            <p className="mt-1.5 border-t border-border px-3 pb-1.5 pt-2.5 text-xs text-muted-foreground">
              {t('exportNote')}
            </p>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
