'use client'

import { Select } from '@base-ui/react/select'
import { Check, ChevronsUpDown } from 'lucide-react'
import { useId } from 'react'
import { popupClass, popupItemClass } from '@/components/admin/ui'
import { cn } from '@/lib/utils'

export interface SelectOption {
  value: string
  label: string
  /** A short explanation under the label, only shown in the open list. */
  hint?: string
}

/** The admin panel's dropdown. Arrow keys, typing a letter, Escape and touch all work. */
export function AdminSelect({
  label,
  labelHidden,
  options,
  value,
  onValueChange,
  name,
  error,
  disabled,
  className,
}: {
  label: string
  labelHidden?: boolean
  options: SelectOption[]
  value: string
  onValueChange: (value: string) => void
  name?: string
  error?: string
  disabled?: boolean
  className?: string
}) {
  const id = useId()
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      <Select.Root
        items={options}
        value={value}
        onValueChange={(next) => next !== null && onValueChange(next)}
        name={name}
        disabled={disabled}
      >
        {!labelHidden && <Select.Label className="text-sm font-semibold">{label}</Select.Label>}
        <Select.Trigger
          aria-label={labelHidden ? label : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(
            'flex w-full items-center justify-between gap-2 rounded-lg border border-input bg-card pe-3 ps-4 text-start transition-colors hover:border-accent data-popup-open:border-accent data-disabled:cursor-not-allowed data-disabled:border-border data-disabled:text-muted-foreground aria-[invalid=true]:border-destructive',
            labelHidden ? 'h-11 text-sm font-medium' : 'h-12',
          )}
        >
          <Select.Value className="truncate" />
          <Select.Icon className="text-muted-foreground">
            <ChevronsUpDown className="size-4" />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner
            alignItemWithTrigger={false}
            align="start"
            sideOffset={6}
            collisionPadding={12}
            className="admin z-[70] outline-none"
          >
            <Select.Popup
              className={cn(
                popupClass,
                'max-h-[min(22rem,var(--available-height))] min-w-[var(--anchor-width)] max-w-[min(20rem,var(--available-width))] overflow-y-auto',
              )}
            >
              <Select.List>
                {options.map((option) => (
                  <Select.Item
                    key={option.value}
                    value={option.value}
                    className={cn(popupItemClass, 'justify-between data-selected:font-semibold')}
                  >
                    <span className="min-w-0">
                      <Select.ItemText>{option.label}</Select.ItemText>
                      {option.hint && (
                        <span className="mt-0.5 block text-xs font-normal text-muted-foreground">{option.hint}</span>
                      )}
                    </span>
                    <Select.ItemIndicator>
                      <Check className="size-4 text-accent" />
                    </Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
      {error && (
        <p id={`${id}-error`} className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
