import { useId } from 'react'

export function Switch({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string
  hint?: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  const id = useId()
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-4 py-2">
      {/* The real control lies invisibly over the drawn one, so pointers and screen readers find it there. */}
      <span className="relative h-6 w-11 shrink-0">
        <input
          type="checkbox"
          role="switch"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className="peer absolute inset-0 z-10 size-full cursor-pointer opacity-0"
        />
        <span
          aria-hidden="true"
          className="relative block size-full rounded-full border border-input bg-background transition-colors after:absolute after:start-[3px] after:top-[3px] after:size-4 after:rounded-full after:bg-muted-foreground after:transition-all peer-checked:border-accent peer-checked:bg-accent peer-checked:after:start-[23px] peer-checked:after:bg-accent-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-accent motion-reduce:after:transition-none"
        />
      </span>
      <span>
        <span className="font-medium">{label}</span>
        {hint && (
          <span id={`${id}-hint`} className="mt-1 block text-sm leading-relaxed text-muted-foreground">
            {hint}
          </span>
        )}
      </span>
    </label>
  )
}
