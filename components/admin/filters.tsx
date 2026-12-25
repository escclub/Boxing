import { SelectField, TextField } from '@/components/register/form-controls'
import { buttonClass } from '@/components/ui/form'

/** A plain GET form, so filters work without JavaScript and can be bookmarked. */
export function Filters({
  action,
  search,
  selects,
  apply,
  clear,
}: {
  action: string
  search: { label: string; value: string }
  selects: { name: string; label: string; value: string; options: { value: string; label: string }[] }[]
  apply: string
  clear: string
}) {
  const filtered = Boolean(search.value) || selects.some((select) => select.value)
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <TextField
        label={search.label}
        name="q"
        type="search"
        defaultValue={search.value}
        className="min-w-60 flex-1"
        key={`q-${search.value}`}
      />
      {selects.map(({ name, label, value, options }) => (
        <SelectField
          key={`${name}-${value}`}
          label={label}
          name={name}
          defaultValue={value}
          options={options}
          className="min-w-40"
        />
      ))}
      <button type="submit" className={buttonClass()}>
        {apply}
      </button>
      {filtered && (
        <a href={action} className={buttonClass('outline')}>
          {clear}
        </a>
      )}
    </form>
  )
}
