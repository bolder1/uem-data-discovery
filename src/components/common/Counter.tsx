import { Minus, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'

/** − n + control for a small whole number between `min` and `max` (same look as the Apple Profile counters). */
export function Counter({
  value,
  onChange,
  min = 0,
  max = Infinity,
  label,
  id,
  className,
}: {
  value: number
  onChange: (n: number) => void
  min?: number
  max?: number
  /** Accessible name, e.g. "Priority". */
  label: string
  /** Put on the number box, so a <Label htmlFor> can point at it. */
  id?: string
  className?: string
}) {
  const clamp = (n: number) => Math.min(max, Math.max(min, n))
  const btn =
    'flex h-full items-center px-3 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:pointer-events-none disabled:opacity-40'
  return (
    <div className={cn('inline-flex h-9 items-center overflow-hidden rounded-md border bg-card shadow-xs', className)} role="group" aria-label={label}>
      <button type="button" className={btn} onClick={() => onChange(clamp(value - 1))} disabled={value <= min} aria-label={`Decrease ${label.toLowerCase()}`}>
        <Minus className="size-3.5" />
      </button>
      <input
        id={id}
        value={value}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, '')
          if (digits) onChange(clamp(Number(digits)))
        }}
        inputMode="numeric"
        aria-label={label}
        className="h-full w-12 border-x bg-transparent text-center text-sm font-medium tabular-nums outline-none focus:bg-secondary/60"
      />
      <button type="button" className={btn} onClick={() => onChange(clamp(value + 1))} disabled={value >= max} aria-label={`Increase ${label.toLowerCase()}`}>
        <Plus className="size-3.5" />
      </button>
    </div>
  )
}
