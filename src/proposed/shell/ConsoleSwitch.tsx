import { useNavigate } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { setStoredConsole, useConsoleVersion, type ConsoleVersion } from '@/lib/consoleVersion'
import { proposedStartPage } from '@/proposed/appearance/appearance'

const OPTIONS: { value: ConsoleVersion; label: string; to: () => string }[] = [
  { value: 'today', label: 'Today', to: () => '/' },
  { value: 'proposed', label: 'Proposed', to: proposedStartPage },
]

/** Today · Proposed. Each goes to that console's start page and is remembered for the next visit to "/". */
export function ConsoleSwitch() {
  const current = useConsoleVersion()
  const navigate = useNavigate()
  return (
    <div role="radiogroup" aria-label="Console" className="flex shrink-0 rounded-lg border bg-background p-0.5">
      {OPTIONS.map((o) => {
        const on = o.value === current
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => {
              if (on) return
              setStoredConsole(o.value)
              navigate(o.to())
            }}
            className={cn(
              'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
              on ? 'bg-brand/10 text-brand' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
