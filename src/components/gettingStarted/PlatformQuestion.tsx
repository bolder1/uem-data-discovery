// First-visit question: which platforms will this admin manage?
import { useState } from 'react'
import { Apple, Check, Monitor, Smartphone, Terminal, TabletSmartphone, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { IDP_CHOICE_OFF, IDP_CHOICE_ON, IDP_FOCUS } from '@/components/ui/look'
import { PLATFORMS, type Platform } from '@/lib/gettingStarted'

const ICON: Record<Platform, LucideIcon> = {
  windows: Monitor,
  macos: Apple,
  ios: TabletSmartphone,
  android: Smartphone,
  linux: Terminal,
}

export function PlatformQuestion({
  initial,
  onContinue,
  onCancel,
}: {
  initial: Platform[]
  onContinue: (p: Platform[]) => void
  onCancel?: () => void
}) {
  const [picked, setPicked] = useState<Platform[]>(initial)
  const toggle = (id: Platform) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))

  return (
    <div className="mx-auto max-w-2xl space-y-6 py-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground idp:text-xl idp:font-bold">Which devices will you manage?</h1>
        <p className="text-sm text-muted-foreground">Pick all that apply. You can change this later.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {PLATFORMS.map(({ id, label }) => {
          const on = picked.includes(id)
          const Icon = ICON[id]
          return (
            <button
              key={id}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(id)}
              className={cn(
                'flex items-center gap-3 rounded-lg border p-3 text-left transition-colors',
                IDP_FOCUS,
                on ? `border-brand/40 bg-brand/5 ${IDP_CHOICE_ON}` : `border-border hover:bg-secondary/60 ${IDP_CHOICE_OFF}`,
              )}
            >
              <span
                className={cn(
                  'flex size-9 items-center justify-center rounded-md',
                  on ? 'bg-brand/10 text-brand' : 'bg-secondary text-muted-foreground',
                )}
              >
                <Icon className="size-4" />
              </span>
              <span className="flex-1 text-sm font-medium text-foreground">{label}</span>
              {on && <Check className="size-4 text-brand" aria-hidden />}
            </button>
          )
        })}
      </div>

      <div className="flex items-center gap-2">
        <Button disabled={picked.length === 0} onClick={() => onContinue(picked)}>Continue</Button>
        {onCancel && <Button variant="ghost" onClick={onCancel}>Cancel</Button>}
      </div>
    </div>
  )
}
