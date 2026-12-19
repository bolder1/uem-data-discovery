// Workflows: the concept only. Shows how the IdP policy builder maps onto UEM, with examples.
// Nothing here acts: there are no buttons that pretend to work.
import type { ReactNode } from 'react'
import { ArrowDown, ArrowRight, Bell, Clock, Filter, Lock, Smartphone, Users, Zap } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { PageHeader } from '@/components/common'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

const MAPPING: [string, string][] = [
  ['Trigger: a sign-in to an app by an audience', 'Trigger: a device event (enrolled, checked in, became non-compliant, OS out of date, app request sent, not seen for N days) or a schedule'],
  ['Who: groups and people, minus exceptions', 'Scope: device groups, platforms and ownership, minus exceptions'],
  ['If: condition cards', 'Conditions: device facts such as OS version, encryption, compliance state, location and installed apps'],
  ['Then: allow, deny, step up, block device', 'Actions: notify, apply a policy or profile, install or remove an app, lock, restrict network, wipe (with approval), open a ticket, wait, require approval'],
  ['Rules in order, first match wins, with a fallback', 'Branches in order, first match wins, with an Otherwise branch'],
  ['Check access: simulate a sign-in', 'Test run: pick a device and see which branch it takes and what would happen'],
]

const EXAMPLES: { title: string; trigger: string; steps: string[] }[] = [
  { title: 'Lock non-compliant devices', trigger: 'A device becomes non-compliant', steps: ['Notify the user', 'Wait 24 hours', 'Still non-compliant: lock the device', 'Otherwise: close'] },
  { title: 'Baseline for new Macs', trigger: 'A Mac enrolls', steps: ['Scope: company-owned Macs', 'Apply the Corporate baseline profile', 'Install the standard apps'] },
  { title: 'App requests', trigger: 'Someone requests an app in the portal', steps: ['App is in the catalog: approve', 'Otherwise: ask the device owner’s manager', 'Approved: install the app'] },
  { title: 'Retire quiet devices', trigger: 'A device is not seen for 30 days', steps: ['Notify the owner and the helpdesk', 'Wait 14 days', 'Still not seen: retire the device'] },
]

export function AutomationPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title={<span className="flex items-center gap-3">Workflows <Badge variant="secondary">Coming soon</Badge></span>}
        description="Run actions on devices when something happens. Built the same way as the IdP policy builder."
      />

      <section className="space-y-3">
        <h2 className="text-base font-semibold">How a workflow reads</h2>
        <Card className="p-6">
          <div className="flex flex-col items-stretch gap-3 lg:flex-row lg:items-center">
            <Step icon={Zap} label="Trigger" detail="Device becomes non-compliant" />
            <Arrow />
            <Step icon={Users} label="Scope" detail="Company laptops, minus Executives" />
            <Arrow />
            <Step icon={Filter} label="Conditions" detail="Encryption off and OS older than 14.0" />
            <Arrow />
            <div className="flex flex-1 flex-col gap-2">
              <Branch tone="match" label="Matches" icon={Lock} detail="Notify, wait 24 h, then lock" />
              <Branch tone="else" label="Otherwise" icon={Bell} detail="Notify the user only" />
            </div>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">Branches run in order and the first match wins, like rules on an IdP policy.</p>
        </Card>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold">From IdP policies to UEM workflows</h2>
        <Card className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-2/5 pl-6">IdP policy builder</TableHead>
                <TableHead className="pr-6">UEM workflow</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {MAPPING.map(([idp, uem]) => (
                <TableRow key={idp}>
                  <TableCell className="whitespace-normal pl-6 align-top text-muted-foreground">{idp}</TableCell>
                  <TableCell className="whitespace-normal pr-6 align-top">{uem}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
        <p className="text-sm text-muted-foreground">
          A policy can also be read as a workflow: its assignment is the scope, its settings are “apply” actions, and its compliance rules become branches.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold">Examples</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {EXAMPLES.map((e) => (
            <Card key={e.title} className="gap-3 p-5">
              <h3 className="text-sm font-semibold">{e.title}</h3>
              <p className="flex items-center gap-2 text-sm">
                <Zap className="size-4 text-muted-foreground" />
                {e.trigger}
              </p>
              <ol className="space-y-1.5 border-l pl-4">
                {e.steps.map((s) => (
                  <li key={s} className="flex items-center gap-2 text-sm text-muted-foreground">
                    {s.startsWith('Wait') ? <Clock className="size-3.5" /> : <Smartphone className="size-3.5" />}
                    {s}
                  </li>
                ))}
              </ol>
            </Card>
          ))}
        </div>
      </section>
    </div>
  )
}

function Step({ icon: Icon, label, detail }: { icon: LucideIcon; label: string; detail: string }) {
  return (
    <div className="flex-1 rounded-lg border bg-card p-3">
      <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        <Icon className="size-3.5" />
        {label}
      </p>
      <p className="mt-1 text-sm">{detail}</p>
    </div>
  )
}

function Branch({ tone, label, icon: Icon, detail }: { tone: 'match' | 'else'; label: string; icon: LucideIcon; detail: ReactNode }) {
  return (
    <div className={tone === 'match' ? 'rounded-lg border border-brand/40 bg-brand/5 p-3' : 'rounded-lg border border-dashed p-3'}>
      <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        <Icon className="size-3.5" />
        {label}
      </p>
      <p className="mt-1 text-sm">{detail}</p>
    </div>
  )
}

function Arrow() {
  return (
    <div className="flex justify-center text-muted-foreground" aria-hidden>
      <ArrowRight className="hidden size-4 lg:block" />
      <ArrowDown className="size-4 lg:hidden" />
    </div>
  )
}
