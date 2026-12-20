// Getting Started: ask which platforms, then a checklist that leads to a first enrolled device.
// Spec: docs/superpowers/specs/2026-12-16-getting-started-design.md
import { useState } from 'react'
import { PageHeader } from '@/components/common'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { PlatformQuestion } from '@/components/gettingStarted/PlatformQuestion'
import { StepRow } from '@/components/gettingStarted/StepRow'
import { SetupSheet } from '@/components/gettingStarted/SetupSheet'
import { GROUP_LABEL, PLATFORMS, progress, statusOf, stepsFor, type GroupId, type StepDef } from '@/lib/gettingStarted'
import { useGettingStarted } from '@/lib/useGettingStarted'

const listJoin = (xs: string[]) =>
  xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`

export function GettingStarted() {
  const { state, setPlatforms, markDone } = useGettingStarted()
  const [asking, setAsking] = useState(false)
  const [open, setOpen] = useState<StepDef | null>(null)

  if (state.platforms.length === 0 || asking) {
    return (
      <PlatformQuestion
        initial={state.platforms}
        onContinue={(p) => { setPlatforms(p); setAsking(false) }}
        onCancel={state.platforms.length > 0 ? () => setAsking(false) : undefined}
      />
    )
  }

  const steps = stepsFor(state.platforms)
  const { done, total } = progress(steps, state)
  const groups = [...new Set(steps.map((s) => s.group))] as GroupId[]
  // Under IDP only the first required step that opens the setup panel gets a solid button.
  const firstSetup = steps.find((s) => !s.to && statusOf(s, state) === 'attention')?.id
  const names = PLATFORMS.filter((p) => state.platforms.includes(p.id)).map((p) => p.label)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Getting started"
        description={`Set up ${listJoin(names)} · ${done} of ${total} done`}
        actions={<Button variant="outline" onClick={() => setAsking(true)}>Change platforms</Button>}
      />
      <Progress value={total ? (done / total) * 100 : 0} aria-label={`${done} of ${total} steps done`} />

      {groups.map((g) => (
        <section key={g} className="space-y-2" aria-labelledby={`gs-${g}`}>
          <h2 id={`gs-${g}`} className="text-sm font-semibold text-foreground">{GROUP_LABEL[g]}</h2>
          <Card className="gap-0 divide-y p-0 idp:divide-border-subtle idp:shadow-none">
            {steps.filter((s) => s.group === g).map((s) => (
              <StepRow key={s.id} step={s} status={statusOf(s, state)} onOpen={() => setOpen(s)} primary={s.id === firstSetup} />
            ))}
          </Card>
        </section>
      ))}

      <SetupSheet step={open} onClose={() => setOpen(null)} onDone={markDone} />
    </div>
  )
}
