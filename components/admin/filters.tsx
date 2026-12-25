'use client'

import { Download, LoaderCircle } from 'lucide-react'
import { useEffect, useRef, useState, useTransition } from 'react'
import { SelectField, TextField } from '@/components/register/form-controls'
import { buttonClass } from '@/components/ui/form'
import { usePathname, useRouter } from '@/i18n/navigation'

/** Long enough to finish a word, short enough to feel immediate. */
const TYPING_PAUSE = 250

interface Select {
  name: string
  label: string
  value: string
  options: { value: string; label: string }[]
}

/** Filters the list below while the admin types. The filters live in the address, so they can be bookmarked. */
export function Filters({
  search,
  selects,
  clear,
  downloads = [],
}: {
  search: { label: string; value: string }
  selects: Select[]
  clear: string
  downloads?: { label: string; href: string }[]
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [pending, startTransition] = useTransition()
  const applied: Record<string, string> = {
    q: search.value,
    ...Object.fromEntries(selects.map(({ name, value }) => [name, value])),
  }
  const [values, setValues] = useState(applied)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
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

  const query = new URLSearchParams(Object.entries(values).filter(([, value]) => value.trim()))
  return (
    <div className="flex flex-col gap-6">
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault()
          change({})
        }}
        className="relative flex flex-wrap items-end gap-3"
      >
        <TextField
          label={search.label}
          name="q"
          type="search"
          autoComplete="off"
          maxLength={100}
          value={values.q}
          onChange={(event) => change({ q: event.target.value }, TYPING_PAUSE)}
          className="min-w-60 flex-1"
        />
        {selects.map(({ name, label, options }) => (
          <SelectField
            key={name}
            name={name}
            label={label}
            value={values[name]}
            onChange={(event) => change({ [name]: event.target.value })}
            options={options}
            className="min-w-40"
          />
        ))}
        {/* Always there, so the fields do not move while typing. */}
        <button
          type="button"
          disabled={query.size === 0}
          onClick={() => change(Object.fromEntries(Object.keys(values).map((name) => [name, ''])))}
          className={buttonClass('outline')}
        >
          {clear}
        </button>
        {pending && (
          <LoaderCircle
            className="absolute end-0 top-0 size-5 text-accent motion-safe:animate-spin"
            aria-hidden="true"
          />
        )}
      </form>
      {downloads.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          {/* Built from the fields, so a download matches what is typed even before the list has caught up. */}
          {downloads.map(({ label, href }, index) => (
            <a
              key={href}
              href={`${href}?${query}`}
              download
              className={buttonClass(index === 0 ? 'primary' : 'outline', 'small')}
            >
              <Download className="size-4" aria-hidden="true" />
              {label}
            </a>
          ))}
        </div>
      )}
    </div>
  )
}
