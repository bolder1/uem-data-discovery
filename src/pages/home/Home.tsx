// UEM revamp → Home (docs/revamp/03-revamp-plan.md, journeys J1 and J5).
// Replaces today's DLP-only Dashboard and the download-only Getting Started:
// posture across devices, data and cloud apps, what needs the admin now,
// and how far setup has come.
import { Link } from 'react-router-dom'
import { ArrowRight, Check, CircleCheck, Cloud, FileWarning, History, MonitorSmartphone, ShieldAlert } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { EmptyState, PageHeader, StatusDot, SummaryCard } from '@/components/common'
import { useEmptyTenant } from '@/lib/designVariant'
import { cn } from '@/lib/utils'
import { attentionItems, posture, rankAttention, recentActivity, setupSteps, type Severity } from '@/data/home'

const SEVERITY: Record<Severity, { label: string; dot: string }> = {
  critical: { label: 'Critical', dot: 'bg-red-500' },
  high: { label: 'High', dot: 'bg-orange-500' },
  medium: { label: 'Medium', dot: 'bg-amber-500' },
  low: { label: 'Low', dot: 'bg-slate-400' },
}

const brandIcon = 'bg-brand/10 text-brand'

function SectionTitle({ title, meta }: { title: string; meta?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b px-5 py-4">
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
      {meta && <span className="text-sm text-muted-foreground">{meta}</span>}
    </div>
  )
}

/** What Home says when nothing needs the admin. Two different situations, so two messages. */
const quiet = {
  // A brand-new tenant: nothing is wrong, but only because nothing is watched yet.
  newTenant: {
    title: 'Nothing to review yet',
    description: 'Items appear here once devices are enrolled and policies are on. Setup shows what to do first.',
  },
  // A working tenant with everything handled.
  // TODO(human): write the all-clear message (title + one-line description).
  allClear: {
    title: 'Nothing needs you right now',
    description: 'Open incidents, silent devices and unreviewed apps show up here.',
  },
}

function NeedsAttention({ newTenant }: { newTenant: boolean }) {
  const items = newTenant ? [] : rankAttention(attentionItems)
  const msg = newTenant ? quiet.newTenant : quiet.allClear
  return (
    <Card className="gap-0 py-0">
      <SectionTitle title="Needs attention" meta={items.length ? `${items.length} items` : undefined} />
      {!items.length && <EmptyState icon={CircleCheck} title={msg.title} description={msg.description} className="m-4 py-10" />}
      <ul className="divide-y">
        {items.map((item) => {
          const sev = SEVERITY[item.severity]
          return (
            <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
              <span className="inline-flex w-20 shrink-0 items-center gap-1.5 text-xs font-medium text-foreground">
                <StatusDot className={sev.dot} />
                {sev.label}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-foreground">{item.title}</p>
                <p className="text-sm text-muted-foreground">
                  {item.source} · {item.detail}
                  {item.blocking && item.ageHours >= 24 && (
                    <span className="font-medium text-foreground"> · Waiting {Math.floor(item.ageHours / 24)}d</span>
                  )}
                </p>
              </div>
              {item.to ? (
                <Button asChild variant="outline" size="sm">
                  <Link to={item.to}>{item.cta}</Link>
                </Button>
              ) : (
                <Button variant="outline" size="sm" disabled>
                  {item.cta}
                </Button>
              )}
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

function SetupChecklist({ newTenant }: { newTenant: boolean }) {
  const steps = newTenant ? setupSteps.map((s) => ({ ...s, done: false })) : setupSteps
  const done = steps.filter((s) => s.done).length
  if (done === steps.length) return null // setup finished: the checklist steps aside
  const next = steps.find((s) => !s.done)
  return (
    <Card className="gap-0 py-0">
      <SectionTitle title="Setup" meta={`${done} of ${steps.length} done`} />
      <div className="px-5 pt-4">
        <Progress value={(done / steps.length) * 100} aria-label="Setup progress" />
      </div>
      <ol className="space-y-1 px-3 py-3">
        {steps.map((s, i) => {
          const isNext = s === next
          return (
            <li
              key={s.id}
              className={cn('flex items-start gap-3 rounded-lg px-2 py-2', isNext && 'border border-brand/40 bg-brand/5')}
            >
              <span
                className={cn(
                  'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold',
                  s.done ? 'border-transparent bg-brand text-brand-foreground' : 'bg-card text-muted-foreground',
                )}
                aria-hidden
              >
                {s.done ? <Check className="size-3" /> : i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className={cn('text-sm', s.done ? 'text-muted-foreground' : 'font-medium text-foreground')}>
                  {s.label}
                  <span className="sr-only">{s.done ? ' (done)' : ''}</span>
                </p>
                <p className="text-xs text-muted-foreground">{s.done ? s.detail : s.todo}</p>
                {isNext && (s.to ? (
                  <Button asChild size="sm" className="mt-2"><Link to={s.to}>Start</Link></Button>
                ) : (
                  <Button size="sm" className="mt-2" disabled>Start</Button>
                ))}
              </div>
            </li>
          )
        })}
      </ol>
    </Card>
  )
}

function RecentActivity({ newTenant }: { newTenant: boolean }) {
  const events = newTenant ? [] : recentActivity
  return (
    <Card className="gap-0 py-0">
      <SectionTitle title="Recent activity" />
      {!events.length && (
        <EmptyState icon={History} title="No activity yet" description="Admin changes, enrollments and policy updates are listed here as they happen." className="m-4 py-10" />
      )}
      <ul className="divide-y">
        {events.map((e) => (
          <li key={e.id} className="flex items-start justify-between gap-4 px-5 py-3">
            <div className="min-w-0">
              <p className="text-sm text-foreground">{e.text}</p>
              <p className="text-xs text-muted-foreground">
                {e.source} · {e.who}
              </p>
            </div>
            <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{e.when}</span>
          </li>
        ))}
      </ul>
      <div className={cn('border-t px-5 py-3', !events.length && 'hidden')}>
        <Link to="/devices/activity" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
          View all activity <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </Card>
  )
}

export function Home() {
  const newTenant = useEmptyTenant()
  const p = posture
  // No devices means no percentage: show a dash, never "NaN%" or a misleading 0%.
  const compliantPct = !newTenant && p.devicesTotal ? `${Math.round((p.devicesCompliant / p.devicesTotal) * 100)}%` : '—'
  return (
    <div className="space-y-6">
      <PageHeader title="Home" description="Posture across your devices, data and cloud apps, and what needs you now." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Devices compliant"
          value={compliantPct}
          hint={newTenant ? 'No devices enrolled yet' : `${p.devicesCompliant} of ${p.devicesTotal} · ${p.devicesNotCompliant} not compliant`}
          icon={MonitorSmartphone}
          iconClass={brandIcon}
        />
        <SummaryCard
          label="Open incidents"
          value={newTenant ? '—' : p.openIncidents}
          hint={newTenant ? 'Needs a policy and an enrolled device' : `${p.criticalIncidents} critical · last 7 days`}
          icon={ShieldAlert}
          iconClass={brandIcon}
        />
        <SummaryCard
          label="Files with sensitive data"
          value={newTenant ? '—' : p.sensitiveFiles}
          hint={newTenant ? 'No data source connected yet' : `${p.publicSensitiveFiles} publicly accessible`}
          icon={FileWarning}
          iconClass={brandIcon}
        />
        <SummaryCard
          label="Cloud apps in use"
          value={newTenant ? '—' : p.cloudAppsDiscovered}
          hint={newTenant ? 'Seen once devices send traffic' : `${p.cloudAppsUnreviewed} not reviewed yet`}
          icon={Cloud}
          iconClass={brandIcon}
        />
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <NeedsAttention newTenant={newTenant} />
          <RecentActivity newTenant={newTenant} />
        </div>
        <SetupChecklist newTenant={newTenant} />
      </div>
    </div>
  )
}
