'use client'

import { LoaderCircle, Search, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState, useTransition } from 'react'
import { ExportMenu } from '@/components/admin/export-menu'
import { AdminSelect, type SelectOption } from '@/components/admin/select'
import { StatusIcon } from '@/components/admin/status-pill'
import { adminButton } from '@/components/admin/ui'
import { usePathname, useRouter } from '@/i18n/navigation'
import type { TeamStatus } from '@/lib/teams/service'
import { cn } from '@/lib/utils'

/** Long enough to finish a word, short enough to feel immediate. */
const TYPING_PAUSE = 250

interface Choice {
  name: string
  label: string
  value: string
  options: (SelectOption & { count?: number; status?: TeamStatus })[]
}

/** Filters the list below while the admin types. The filters live in the address, so they can be bookmarked. */
export function Filters({
  search,
  tabs,
  selects = [],
  results,
  exports = false,
}: {
  search: { label: string; value: string }
  /** Every option is visible and one click away. */
  tabs: Choice
  selects?: Choice[]
  /** How many rows the list has. */
  results: number
  exports?: boolean
}) {
  const t = useTranslations('admin')
  const router = useRouter()
  const pathname = usePathname()
  const [pending, startTransition] = useTransition()
  const applied: Record<string, string> = {
    q: search.value,
    ...Object.fromEntries([tabs, ...selects].map(({ name, value }) => [name, value])),
  }
  const [values, setValues] = useState(applied)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const searchRef = useRef<HTMLInputElement>(null)
  /** True while the list is still catching up with what was typed here. */
  const catchingUp = useRef(false)

  const appliedKey = JSON.stringify(applied)
  useEffect(() => {
    // The filters changed without this form, for example through the menu or the back button.
    if (!catchingUp.current) setValues(JSON.parse(appliedKey))
  }, [appliedKey])
  useEffect(() => {
    if (!pending) catchingUp.current = false
  }, [pending])
  useEffect(() => () => clearTimeout(timer.current), [])

  const change = (patch: Record<string, string>, wait = 0) => {
    const next = { ...values, ...patch }
    setValues(next)
    catchingUp.current = true
    clearTimeout(timer.current)
    timer.current = setTimeout(
      () =>
        startTransition(() => {
          const query = Object.fromEntries(Object.entries(next).filter(([, value]) => value.trim()))
          router.replace({ pathname, query }, { scroll: false })
        }),
      wait,
    )
  }
  const clearAll = () => {
    change(Object.fromEntries(Object.keys(values).map((name) => [name, ''])))
    searchRef.current?.focus()
  }

  const query = new URLSearchParams(Object.entries(values).filter(([, value]) => value.trim()))
  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault()
        change({})
      }}
      className="flex flex-col gap-4"
    >
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-full flex-1 sm:min-w-64">
          <span className="pointer-events-none absolute inset-y-0 start-3.5 flex items-center text-muted-foreground">
            {pending ? (
              <LoaderCircle className="size-[1.125rem] text-accent motion-safe:animate-spin" aria-hidden="true" />
            ) : (
              <Search className="size-[1.125rem]" aria-hidden="true" />
            )}
          </span>
          {/* The name keeps Enter working even before the page's script has loaded. */}
          <input
            ref={searchRef}
            name="q"
            type="search"
            aria-label={search.label}
            placeholder={search.label}
            autoComplete="off"
            maxLength={100}
            value={values.q}
            onChange={(event) => change({ q: event.target.value }, TYPING_PAUSE)}
            className="h-11 w-full rounded-lg border border-input bg-card pe-3 ps-11 text-base text-ellipsis transition-colors placeholder:text-muted-foreground hover:border-accent focus-visible:border-accent lg:text-sm"
          />
        </div>
        {selects.map(({ name, label, options }) => (
          <AdminSelect
            key={name}
            name={name}
            label={label}
            labelHidden
            value={values[name]}
            onValueChange={(value) => change({ [name]: value })}
            options={options}
            className="flex-1 sm:w-52 sm:flex-none"
          />
        ))}
        {/* Built from the fields, so a download matches what is typed even before the list has caught up. */}
        {exports && <ExportMenu query={query.toString()} />}
      </div>

      {/* On a phone the row scrolls sideways, up to the edge of the screen. */}
      <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:-mx-1 sm:px-1">
        <div role="group" aria-label={tabs.label} className="flex w-max gap-2 py-0.5">
          {tabs.options.map((option) => {
            const active = values[tabs.name] === option.value
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => change({ [tabs.name]: option.value })}
                className={cn(
                  'inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-lg border px-3.5 text-sm font-medium transition-colors lg:h-9',
                  active
                    ? 'border-accent bg-accent/12 text-foreground'
                    : 'border-border text-muted-foreground hover:border-input hover:bg-muted/60 hover:text-foreground',
                )}
              >
                {option.status && <StatusIcon status={option.status} />}
                {option.label}
                {option.count !== undefined && (
                  <span className={cn('tabular-nums', active ? 'text-foreground' : 'text-muted-foreground/80')}>
                    {option.count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      <div className="-mb-3 -mt-1 flex min-h-9 items-center justify-between gap-4 text-sm">
        <p role="status" className="text-muted-foreground">
          {t('results', { count: results })}
        </p>
        {query.size > 0 && (
          <button type="button" onClick={clearAll} className={cn(adminButton('ghost', 'small'), 'h-9')}>
            <X className="size-4" aria-hidden="true" />
            {t('clear')}
          </button>
        )}
      </div>
    </form>
  )
}
