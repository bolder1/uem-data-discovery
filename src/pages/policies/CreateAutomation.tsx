// UEM revamp → Policies → Create automation. Three steps: when, then, review.
// The review reads the rule back as one sentence; actions that lock or cut off
// a device are called out before it can be turned on.
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Switch } from '@/components/ui/switch'
import { PageHeader, Stepper } from '@/components/common'
import { PageFooter } from '@/components/layout/PageFooter'
import { cn } from '@/lib/utils'
import { actionLabel, actions, addAutomation, triggerLabel, triggers, type ActionId, type TriggerId } from '@/data/automations'

const steps = [
  { key: 'when', label: 'When' },
  { key: 'then', label: 'Then' },
  { key: 'review', label: 'Review' },
]

export function CreateAutomation() {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [trigger, setTrigger] = useState<TriggerId>()
  const [condition, setCondition] = useState('')
  const [chosen, setChosen] = useState<ActionId[]>([])
  const [name, setName] = useState('')
  const [enabled, setEnabled] = useState(false)

  const risky = chosen.filter((a) => actions.find((x) => x.id === a)?.risky)
  const ready = [!!trigger, chosen.length > 0, name.trim().length > 0][step]
  const toggle = (id: ActionId) => setChosen((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]))

  const create = () => {
    if (!trigger) return
    addAutomation({ name: name.trim(), trigger, condition: condition.trim() || undefined, actions: chosen, enabled })
    navigate('/policies/automations')
  }

  return (
    <div className="space-y-6 pb-4">
      <PageHeader
        breadcrumb={[{ label: 'Policies', to: '/policies' }, { label: 'Automations', to: '/policies/automations' }, { label: 'Create automation' }]}
        title="Create automation"
        description="Pick what starts it and what it does."
      />
      <Card className="px-6 py-4"><Stepper steps={steps} current={step} onStepClick={setStep} /></Card>

      {step === 0 && (
        <Card className="max-w-3xl space-y-6 p-6">
          <fieldset className="space-y-2">
            <legend className="pb-1 text-sm font-medium">When</legend>
            <div className="grid gap-2">
              {triggers.map((t) => (
                <button key={t.id} type="button" aria-pressed={trigger === t.id} onClick={() => setTrigger(t.id)}
                  className={cn('rounded-lg border px-4 py-3 text-left text-sm transition-colors', trigger === t.id ? 'border-brand/40 bg-brand/5 font-medium' : 'hover:border-foreground/20')}>
                  {t.label}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="space-y-2">
            <Label htmlFor="a-if">Only if <span className="font-normal text-muted-foreground">(optional)</span></Label>
            <Input id="a-if" value={condition} onChange={(e) => setCondition(e.target.value)} placeholder="e.g. Platform is Windows" />
          </div>
        </Card>
      )}

      {step === 1 && (
        <Card className="max-w-3xl space-y-3 p-6">
          <p className="text-sm font-medium">Then</p>
          {actions.map((a) => (
            <label key={a.id} className={cn('flex items-center gap-3 rounded-lg border px-4 py-3 text-sm', chosen.includes(a.id) && 'border-brand/40 bg-brand/5')}>
              <Checkbox checked={chosen.includes(a.id)} onCheckedChange={() => toggle(a.id)} />
              <span className="flex-1">{a.label}</span>
              {a.risky && <span className="text-xs text-muted-foreground">Affects the user</span>}
            </label>
          ))}
        </Card>
      )}

      {step === 2 && trigger && (
        <Card className="max-w-3xl space-y-6 p-6">
          <div className="space-y-2">
            <Label htmlFor="a-name">Name</Label>
            <Input id="a-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="e.g. Fix non-compliant laptops" />
          </div>
          <p className="rounded-lg bg-muted/60 px-4 py-3 text-sm">
            When {triggerLabel(trigger).toLowerCase()}{condition.trim() ? `, if ${condition.trim()}` : ''}, then {chosen.map((c) => actionLabel(c).toLowerCase()).join(' and ')}.
          </p>
          {risky.length > 0 && (
            <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
              {risky.map((r) => actionLabel(r)).join(' and ')} affects people directly. Consider leaving it off until you've watched it run on a pilot group.
            </p>
          )}
          <div className="flex items-center justify-between gap-4 rounded-lg border px-4 py-3">
            <Label htmlFor="a-on" className="font-normal">Turn on now</Label>
            <Switch id="a-on" checked={enabled} onCheckedChange={setEnabled} />
          </div>
        </Card>
      )}

      <PageFooter>
        <Button variant="ghost" asChild><Link to="/policies/automations">Cancel</Link></Button>
        <div className="ml-auto flex items-center gap-2">
          {step > 0 && <Button variant="outline" onClick={() => setStep(step - 1)}>Back</Button>}
          {step < steps.length - 1 ? (
            <Button disabled={!ready} onClick={() => setStep(step + 1)}>Continue<ArrowRight className="size-4" /></Button>
          ) : (
            <Button disabled={!ready} onClick={create}>Create automation</Button>
          )}
        </div>
      </PageFooter>
    </div>
  )
}
