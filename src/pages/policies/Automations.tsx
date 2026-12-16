// UEM revamp → Policies → Automations: rules that act on events, and the
// rollout rings that changes travel through. Each rule reads as one sentence.
import { Link } from 'react-router-dom'
import { Plus, Workflow } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { AuditStamp, EmptyState, PageHeader, StatusDot } from '@/components/common'
import { useEmptyTenant } from '@/lib/designVariant'
import { formatDateTime } from '@/lib/format'
import {
  actionLabel, actions, rings, rollingOut, setAutomationEnabled, triggerLabel, useAutomations, useLastAutomationChange,
} from '@/data/automations'

const risky = new Set<string>(actions.filter((a) => a.risky).map((a) => a.id))

function RolloutRings() {
  return (
    <Card className="gap-0 p-0">
      <div className="border-b px-5 py-4">
        <h2 className="text-base font-semibold">Rollout rings</h2>
        <p className="text-sm text-muted-foreground">Changes reach Pilot first and widen only if nothing fails.</p>
      </div>
      <ol className="divide-y">
        {rings.map((r, i) => {
          const state = i < rollingOut.ring ? 'Done' : i === rollingOut.ring ? 'In progress' : 'Waiting'
          const dot = state === 'Done' ? 'bg-emerald-500' : state === 'In progress' ? 'bg-brand' : 'bg-slate-400'
          return (
            <li key={r.name} className="flex items-center gap-4 px-5 py-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold text-muted-foreground">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{r.name} <span className="font-normal text-muted-foreground">· {r.group}</span></p>
                <p className="text-xs text-muted-foreground">
                  <span className="tabular-nums">{r.devices}</span> devices{r.waitDays ? ` · starts ${r.waitDays} days after the ring before` : ' · starts right away'}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium"><StatusDot className={dot} />{state}</span>
            </li>
          )
        })}
      </ol>
      <p className="border-t px-5 py-3 text-xs text-muted-foreground">
        Rolling out now: <span className="font-medium text-foreground">{rollingOut.policy}</span> · started {formatDateTime(rollingOut.startedAt)} · {rollingOut.failed} failed
      </p>
    </Card>
  )
}

export function Automations() {
  const newTenant = useEmptyTenant()
  const stored = useAutomations()
  const list = newTenant ? [] : stored
  const last = useLastAutomationChange()

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[{ label: 'Policies', to: '/policies' }, { label: 'Automations' }]}
        title="Automations"
        description="Rules that act when something happens, so routine fixes don't wait for you."
        actions={list.length ? <Button asChild><Link to="/policies/automations/new"><Plus className="size-4" />Create automation</Link></Button> : undefined}
      />

      {last && (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-4 py-3 text-sm">
          <span>{last.text}</span>
          <AuditStamp at={last.at} by={last.by} />
        </div>
      )}

      <div className="grid items-start gap-6 2xl:grid-cols-[1fr_24rem]">
        {list.length ? (
          <Card className="overflow-hidden p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Automation</TableHead>
                  <TableHead>Runs (7 days)</TableHead>
                  <TableHead>Last run</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead className="w-20 text-center">On</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="whitespace-normal">
                      <p className="font-medium text-foreground">{a.name}</p>
                      {/* The rule as one sentence: when … if … then … */}
                      <p className="text-xs text-muted-foreground">
                        When {triggerLabel(a.trigger).toLowerCase()}{a.condition ? `, if ${a.condition.charAt(0).toLowerCase()}${a.condition.slice(1)}` : ''}, then{' '}
                        {a.actions.map((x, i) => (
                          <span key={x} className={risky.has(x) ? 'font-medium text-foreground' : undefined}>
                            {i ? ' and ' : ''}{actionLabel(x).toLowerCase()}
                          </span>
                        ))}.
                      </p>
                    </TableCell>
                    <TableCell className="tabular-nums">{a.runs7d}</TableCell>
                    <TableCell className="text-muted-foreground">{a.lastRun ? formatDateTime(a.lastRun) : 'Never'}</TableCell>
                    <TableCell className="text-muted-foreground">{a.by}</TableCell>
                    <TableCell className="text-center">
                      <Switch checked={a.enabled} onCheckedChange={(v) => setAutomationEnabled(a.id, v)} aria-label={`Turn ${a.name} ${a.enabled ? 'off' : 'on'}`} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        ) : (
          <EmptyState icon={Workflow} title="No automations yet"
            description="An automation acts when something happens, for example notifying the owner when a laptop falls out of compliance."
            action={<Button asChild><Link to="/policies/automations/new"><Plus className="size-4" />Create automation</Link></Button>} />
        )}
        {!newTenant && <RolloutRings />}
      </div>
    </div>
  )
}
