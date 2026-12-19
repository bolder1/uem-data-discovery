// A list filter as a dropdown: "Any <label>" first, then the options (IDP page bar).
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export const FILTER_ANY = 'any'

export function FilterSelect({ label, value, options, onChange, className = 'h-9 w-44' }: {
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (v: string) => void
  className?: string
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={className} aria-label={label}><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectItem value={FILTER_ANY}>{`Any ${label.toLowerCase()}`}</SelectItem>
        {options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
      </SelectContent>
    </Select>
  )
}
