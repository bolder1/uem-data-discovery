// UEM revamp → Home (docs/revamp/03-revamp-plan.md, journeys J1 and J5).
// Replaces today's DLP-only Dashboard and the download-only Getting Started:
// posture across devices, data and cloud apps, what needs the admin now,
// and how far setup has come.
import { Link } from 'react-router-dom'
import { ArrowRight, CircleCheck, Cloud, FileWarning, History, MonitorSmartphone, ShieldAlert } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { EmptyState, PageHeader, StatusDot, SummaryCard } from '@/components/common'
import { useEmptyTenant, useOnboardingVariant } from '@/lib/designVariant'
import { useOnboarding } from '@/lib/useOnboarding'
import { approvedDevices, hasFirstDevice, nextTask, pendingRequests, stage } from '@/lib/onboarding'
import { cn } from '@/lib/utils'
import { useIsIdp } from '@/lib/look'
import { attentionItems, policyDelivery, posture, rankAttention, recentActivity, type Severity } from '@/data/home'
import { progress, statusOf, stepsFor } from '@/lib/gettingStarted'
import { useGettingStarted } from '@/lib/useGettingStarted'

const SEVERITY: Record<Severity, { label: string; dot: string }> = {
  critical: { label: 'Critical', dot: 'bg-danger-500' },
  high: { label: 'High', dot: 'bg-severity-high' },
  medium: { label: 'Medium', dot: 'bg-warning-500' },
  low: { label: 'Low', dot: 'bg-gray-400' },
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
  // Wording still open for review (Surajit).
  allClear: {
    title: 'Nothing needs you right now',
    description: 'Open incidents, silent devices and unreviewed apps show up here.',
  },
}

function NeedsAttention({ newTenant }: { newTenant: boolean }) {
  // On a new tenant the only thing that can need the admin is a PC waiting for approval.
  const waiting = pendingRequests(useOnboarding()).length
  const requestItem: (typeof attentionItems)[number] = {
    id: 'onboarding-requests', severity: 'medium', source: 'Enrollment', blocking: true, ageHours: 0, count: waiting,
    title: `${waiting} PC${waiting === 1 ? ' is' : 's are'} waiting for approval`,
    detail: 'Asked to enroll with your token key. It reaches Devices once you approve it.',
    cta: 'Review requests', to: '/devices',
  }
  const items = newTenant ? (waiting ? [requestItem] : []) : rankAttention(attentionItems)
  const msg = newTenant ? quiet.newTenant : quiet.allClear
  const idp = useIsIdp()
  return (
    <Card className="gap-0 py-0">
      <SectionTitle title="Needs attention" meta={items.length ? `${items.length} items` : undefined} />
      {!items.length && <EmptyState icon={CircleCheck} title={msg.title} description={msg.description} compact={idp} className={cn('m-4', !idp && 'py-10')} />}
      <ul className="divide-y idp:divide-border-subtle">
        {items.map((item) => {
          const sev = SEVERITY[item.severity]
          return (
            <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 idp:min-h-13 idp:flex-nowrap idp:py-1.5">
              <span className="inline-flex w-20 shrink-0 items-center gap-1.5 text-xs font-medium text-foreground">
                <StatusDot className={sev.dot} />
                {sev.label}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-foreground idp:truncate">{item.title}</p>
                <p className="text-sm text-muted-foreground idp:truncate idp:text-[13px] idp:leading-[18px]">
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

/** Home's view of Getting Started: one checklist, stored once, so Home, the page and the
 *  sidebar count never disagree. Shows how far along it is and the next few steps. */
const SHOWN_STEPS = 3

function SetupChecklist() {
  const { state } = useGettingStarted()
  const steps = stepsFor(state.platforms)
  const { done, total } = progress(steps, state)
  const quiet = useIsIdp() ? 'outline' : undefined

  if (!steps.length) {
    // Nothing chosen yet: one question gets the admin a checklist for their devices.
    return (
      <Card className="gap-0 py-0">
        <SectionTitle title="Setup" />
        <div className="space-y-3 px-5 py-4">
          <p className="text-sm text-muted-foreground">Tell us which devices you manage and get a short checklist to your first enrolled device.</p>
          <Button asChild size="sm" variant={quiet}><Link to="/getting-started">Get started</Link></Button>
        </div>
      </Card>
    )
  }
  if (done === total) return null // setup finished: the card steps aside

  // Required steps first, then the rest, in checklist order; locked ones wait.
  const rank = { attention: 0, todo: 1, locked: 2, done: 3 } as const
  const next = steps
    .map((s, i) => ({ s, i, status: statusOf(s, state) }))
    .filter((x) => x.status !== 'done')
    .sort((a, b) => rank[a.status] - rank[b.status] || a.i - b.i)
    .slice(0, SHOWN_STEPS)

  return (
    <Card className="gap-0 py-0">
      <SectionTitle title="Setup" meta={`${done} of ${total} done`} />
      <div className="px-5 pt-4">
        <Progress value={(done / total) * 100} aria-label="Setup progress" />
      </div>
      <ol className="space-y-1 px-3 py-3">
        {next.map(({ s, status }, n) => (
          <li key={s.id} className={cn('flex items-start gap-3 rounded-lg px-2 py-2', n === 0 && 'border border-brand/40 bg-brand/5')}>
            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border bg-card text-2xs font-semibold text-muted-foreground" aria-hidden>
              {n + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground">{s.title}</p>
              <p className="text-xs text-muted-foreground">{status === 'locked' ? 'Finish one platform first' : s.why}</p>
              {n === 0 && status !== 'locked' && (
                <Button asChild size="sm" variant={quiet} className="mt-2"><Link to={s.to ?? '/getting-started'}>Start</Link></Button>
              )}
            </div>
          </li>
        ))}
      </ol>
      <div className="border-t px-5 py-3">
        <Link to="/getting-started" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
          See all steps <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </Card>
  )
}

function PolicyDelivery() {
  return (
    <Card className="gap-0 py-0">
      <SectionTitle title="Policy delivery" meta="Last 24 hours" />
      <ul className="divide-y idp:divide-border-subtle">
        {policyDelivery.map((p) => {
          const total = p.applied + p.pending + p.failed
          const pct = (n: number) => `${(n / total) * 100}%`
          return (
            <li key={p.name} className="space-y-2 px-5 py-3 idp:min-h-13">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <Link to={`/policies?q=${encodeURIComponent(p.name)}`} className="text-sm font-medium hover:text-brand hover:underline">{p.name}</Link>
                <span className="text-xs tabular-nums text-muted-foreground">
                  {p.applied} applied · {p.pending} pending · <span className={p.failed ? 'font-medium text-danger-700' : undefined}>{p.failed} failed</span>
                </span>
              </div>
              <div className="flex h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
                <span className="bg-success-500" style={{ width: pct(p.applied) }} />
                <span className="bg-warning-400" style={{ width: pct(p.pending) }} />
                <span className="bg-danger-500" style={{ width: pct(p.failed) }} />
              </div>
              {p.failReason && <p className="text-xs text-muted-foreground">Why it failed: {p.failReason}</p>}
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

function RecentActivity({ newTenant }: { newTenant: boolean }) {
  const events = newTenant ? [] : recentActivity
  const idp = useIsIdp()
  return (
    <Card className="gap-0 py-0">
      <SectionTitle title="Recent activity" />
      {!events.length && (
        <EmptyState icon={History} title="No activity yet" description="Admin changes, enrollments and policy updates are listed here as they happen." compact={idp} className={cn('m-4', !idp && 'py-10')} />
      )}
      <ul className="divide-y idp:divide-border-subtle">
        {events.map((e) => (
          <li key={e.id} className="flex items-start justify-between gap-4 px-5 py-3 idp:min-h-13 idp:items-center idp:py-1.5">
            <div className="min-w-0">
              <p className="text-sm text-foreground idp:truncate">{e.text}</p>
              <p className="text-xs text-muted-foreground idp:truncate">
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

/** The new tenant's one next step: resume the guided setup (option A) or the next task (both). */
function OnboardingNext() {
  const s = useOnboarding()
  const [variant] = useOnboardingVariant()
  const resumeA = variant === 'a' && s.welcome === 'answered' && !s.finished && !hasFirstDevice(s)
  const task = resumeA
    ? {
        title: 'Finish setting up your first PC',
        detail: { agent: 'Next: get the agent.', token: 'Next: connect the PC with your token key.', approve: 'A PC is waiting for your approval.', done: '' }[stage(s)],
        cta: 'Resume setup', to: '/welcome/setup',
      }
    : nextTask(s)
  if (!task) return null
  return (
    <Card className="flex-row flex-wrap items-center gap-4 border-brand/30 bg-brand/5 px-5 py-4">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-brand">Next step</p>
        <p className="text-sm font-medium text-foreground">{task.title}</p>
        {task.detail && <p className="text-sm text-muted-foreground">{task.detail}</p>}
      </div>
      <Button asChild><Link to={task.to}>{task.cta}<ArrowRight className="size-4" /></Link></Button>
    </Card>
  )
}

export function Home() {
  const newTenant = useEmptyTenant()
  const p = posture
  // No devices means no percentage: show a dash, never "NaN%" or a misleading 0%.
  const enrolled = approvedDevices(useOnboarding()).length
  const compliantPct = !newTenant && p.devicesTotal ? `${Math.round((p.devicesCompliant / p.devicesTotal) * 100)}%` : '—'
  return (
    <div className="space-y-6">
      <PageHeader title="Home" description="Posture across your devices, data and cloud apps, and what needs you now." />

      {newTenant && <OnboardingNext />}

      {/* Each tile opens the list behind its number (research: Hexnode tiles open filtered reports). */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { to: '/devices', label: 'Devices compliant', value: compliantPct, icon: MonitorSmartphone,
            hint: newTenant ? (enrolled ? `${enrolled} enrolled · first check still running` : 'No devices enrolled yet') : `${p.devicesCompliant} of ${p.devicesTotal} · ${p.devicesNotCompliant} not compliant` },
          { to: '/incidents', label: 'Open incidents', value: newTenant ? '—' : p.openIncidents, icon: ShieldAlert,
            hint: newTenant ? 'Needs a policy and an enrolled device' : `${p.criticalIncidents} critical · last 7 days` },
          { to: '/data-discovery/results', label: 'Files with sensitive data', value: newTenant ? '—' : p.sensitiveFiles, icon: FileWarning,
            hint: newTenant ? 'No data source connected yet' : `${p.publicSensitiveFiles} publicly accessible` },
          { to: '/cloud-apps', label: 'Cloud apps in use', value: newTenant ? '—' : p.cloudAppsDiscovered, icon: Cloud,
            hint: newTenant ? 'Seen once devices send traffic' : `${p.cloudAppsUnreviewed} not reviewed yet` },
        ].map((t) => (
          <Link key={t.to} to={t.to} className="group block rounded-xl focus-visible:outline-2 focus-visible:outline-brand">
            <SummaryCard label={t.label} value={t.value} hint={t.hint} icon={t.icon} iconClass={brandIcon}
              className="h-full transition-colors group-hover:border-foreground/20 idp:group-hover:border-foreground/20" />
          </Link>
        ))}
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <NeedsAttention newTenant={newTenant} />
          {!newTenant && <PolicyDelivery />}
          <RecentActivity newTenant={newTenant} />
        </div>
        <SetupChecklist />
      </div>
    </div>
  )
}
