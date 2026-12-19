import { cn } from '@/lib/utils'

/** A row of quiet tabs that filters a list (IDP page bar). The active tab is tinted and exposed as aria-pressed. */
export function FilterTabs<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}) {
  return (
    <div role="group" aria-label={label} className="flex gap-0.5">
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'h-(--ctl-sm) rounded-md px-3 text-sm text-text-tertiary hover:text-foreground',
              active && 'bg-brand-50 text-brand-700 font-medium',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
