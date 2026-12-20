// One checklist row: status (icon + label), title, why, and its action.
import { Link } from 'react-router-dom'
import { AlertCircle, ArrowRight, CheckCircle2, Circle, Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useIsIdp } from '@/lib/look'
import type { StepDef, StepStatus } from '@/lib/gettingStarted'

function StatusMark({ status, optional }: { status: StepStatus; optional?: boolean }) {
  const map = {
    done: { Icon: CheckCircle2, label: 'Done', cls: 'text-success-600 idp:text-brand' },
    attention: { Icon: AlertCircle, label: 'Required', cls: 'text-danger-600 idp:text-foreground' },
    todo: { Icon: Circle, label: optional ? 'Optional' : 'To do', cls: 'text-muted-foreground' },
    locked: { Icon: Lock, label: 'Set up a platform first', cls: 'text-muted-foreground' },
  }[status]
  return (
    <span className={cn('flex items-center gap-1.5 text-xs font-medium', map.cls)}>
      <map.Icon className="size-4 shrink-0" aria-hidden />
      {map.label}
    </span>
  )
}

/** `primary`: under IDP, the one step whose button is solid (the first required step to set up). */
export function StepRow({ step, status, onOpen, primary = false }: { step: StepDef; status: StepStatus; onOpen: () => void; primary?: boolean }) {
  const idp = useIsIdp()
  const finished = status === 'done'
  const solid = idp ? primary : status === 'attention'
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
      <div className="w-44 shrink-0">
        <StatusMark status={status} optional={step.optional} />
      </div>
      <div className="min-w-0 flex-1">
        <p className={cn('text-sm font-medium', finished ? 'text-muted-foreground' : 'text-foreground')}>{step.title}</p>
        <p className="text-sm text-muted-foreground">{step.why}</p>
      </div>
      {!finished && status !== 'locked' && (
        step.to ? (
          <Button variant="outline" size="sm" asChild>
            <Link to={step.to}>Open<ArrowRight className="size-4" /></Link>
          </Button>
        ) : (
          <Button variant={solid ? 'default' : 'outline'} size="sm" onClick={onOpen}>Set up</Button>
        )
      )}
    </div>
  )
}
