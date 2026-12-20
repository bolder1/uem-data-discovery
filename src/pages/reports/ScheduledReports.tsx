// UEM revamp → Reports → Scheduled reports. What gets sent, to whom and when,
// and whether the last delivery worked. Pause, resume and run-now sit in the row
// menu; every change shows the audit stamp. New schedules come from the stepper
// at /reports/scheduled/new and land back here with ?created=<id>.
import { Link, useSearchParams } from 'react-router-dom'
import { CalendarClock, MoreHorizontal, Pause, Play, Plus, Search, Send } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { AuditStamp, EmptyState, NoMatches, PageBar, PageHeader, Pager as ListPager, PagerStack, RowMenu, StatusDot } from '@/components/common'
import { cn } from '@/lib/utils'
import { useEmptyTenant } from '@/lib/designVariant'
import { useIsIdp } from '@/lib/look'
import { resetKeyOf, usePaging } from '@/lib/paging'
import { formatDateTime } from '@/lib/format'
import {
  cadenceLabel, nextRunFrom, reportById, RUN_STATUS_DOT as STATUS_DOT, updateSchedule, useScheduledReports,
  type ScheduledReport,
} from '@/data/reports'

const ME = 'gautam'

function Recipients({ list }: { list: string[] }) {
  const [first, ...rest] = list
  return (
    <span className="text-muted-foreground" title={list.join(', ')}>
      {first}{rest.length > 0 && <span className="ml-1 rounded border px-1 text-xs tabular-nums">+{rest.length}</span>}
    </span>
  )
}

export function ScheduledReports() {
  const newTenant = useEmptyTenant()
  const idp = useIsIdp()
  const all = useScheduledReports()
  // A new tenant has no seeded schedules; ones made in this session still show.
  const schedules = newTenant ? all.filter((s) => s.local) : all
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const q = query.trim().toLowerCase()
  const setQuery = (v: string) => setParams((p) => { if (v) p.set('q', v); else p.delete('q'); return p }, { replace: true })

  const name = (s: ScheduledReport) => reportById(s.reportId)?.name ?? s.reportId
  const rows = schedules.filter((s) => !q || `${name(s)} ${s.recipients.join(' ')} ${s.frequency}`.toLowerCase().includes(q))

  // IDP pages at 25 like every list, back to page 1 on a new search.
  const paging = usePaging(rows.length, { resetKey: resetKeyOf(q) })
  const shown = idp ? rows.slice(paging.start ? paging.start - 1 : 0, paging.end) : rows

  const created = schedules.find((s) => s.id === params.get('created'))
  // The most recent change made on this page, so the stamp follows the last action.
  const lastChanged = schedules.filter((s) => s.changed).sort((a, b) => b.changed!.at.localeCompare(a.changed!.at))[0]
  const banner = lastChanged && (!created || lastChanged.changed!.at > created.createdAt) ? lastChanged : undefined

  const setPaused = (s: ScheduledReport, paused: boolean) => {
    const at = new Date().toISOString()
    updateSchedule(s.id, { paused, nextRun: paused ? s.nextRun : nextRunFrom(s), changed: { at, by: ME, what: paused ? 'paused' : 'resumed' } })
  }
  const runNow = (s: ScheduledReport) => {
    const at = new Date().toISOString()
    updateSchedule(s.id, { lastStatus: 'Delivered', lastRunAt: at, changed: { at, by: ME, what: `sent to ${s.recipients.length === 1 ? s.recipients[0] : `${s.recipients.length} recipients`}` } })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[{ label: 'Reports', to: '/reports' }, { label: 'Scheduled reports' }]}
        title="Scheduled reports"
        description="Reports sent by email on a schedule. Recipients get a PDF or CSV of the report as it is at send time."
        actions={<Button asChild><Link to="/reports/scheduled/new"><Plus className="size-4" />Schedule report</Link></Button>}
      />

      {banner ? (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-4 py-3 text-sm idp:rounded-lg idp:border-border-subtle">
          <span><span className="font-medium">{name(banner)}</span> was {banner.changed!.what}.</span>
          <AuditStamp at={banner.changed!.at} by={banner.changed!.by} />
        </div>
      ) : created ? (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-4 py-3 text-sm idp:rounded-lg idp:border-border-subtle">
          <span><span className="font-medium">{name(created)}</span> is scheduled. First send {formatDateTime(created.nextRun)}.</span>
          <AuditStamp at={created.createdAt} by={created.createdBy} />
        </div>
      ) : null}

      {idp ? (
        <PageBar className={cn(!schedules.length && 'hidden')} left={
          <div className="relative w-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search report or recipient" aria-label="Search scheduled reports" className="h-9 pl-9" />
          </div>
        } />
      ) : (
      <div className={cn('flex flex-wrap items-center gap-2', !schedules.length && 'hidden')}>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search report or recipient" aria-label="Search scheduled reports" className="h-9 pl-9" />
        </div>
        <span className="ml-auto text-sm tabular-nums text-muted-foreground">{rows.length} schedules</span>
      </div>
      )}

      {rows.length ? (
        <PagerStack on={idp}>
        <Card className="gap-0 overflow-hidden py-0 idp:shadow-none">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/60 idp:bg-muted idp:hover:bg-muted">
                <TableHead>Report</TableHead>
                <TableHead>Frequency</TableHead>
                <TableHead>Recipients</TableHead>
                <TableHead>Next run</TableHead>
                <TableHead>Last status</TableHead>
                <TableHead className="w-16 text-center">{idp ? <span className="sr-only">Actions</span> : 'Actions'}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((s) => (
                <TableRow key={s.id} className={s.id === created?.id ? 'bg-brand/5' : undefined}>
                  <TableCell>
                    <Link to={`/reports/${s.reportId}`} className="font-medium text-foreground hover:underline">{name(s)}</Link>
                    <p className="text-xs text-muted-foreground">{s.format} · by {s.createdBy}</p>
                  </TableCell>
                  <TableCell className="tabular-nums text-muted-foreground">{cadenceLabel(s)}</TableCell>
                  <TableCell><Recipients list={s.recipients} /></TableCell>
                  <TableCell className="tabular-nums">
                    {s.paused
                      ? <span className="inline-flex items-center gap-1.5 text-xs font-medium"><StatusDot className="bg-gray-400" />Paused</span>
                      : <span className="text-muted-foreground">{formatDateTime(s.nextRun)}</span>}
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium"><StatusDot className={STATUS_DOT[s.lastStatus]} />{s.lastStatus}</span>
                    {s.lastRunAt && <p className="text-xs tabular-nums text-muted-foreground">{formatDateTime(s.lastRunAt)}</p>}
                  </TableCell>
                  <TableCell className="text-center">
                    {idp ? (
                      <RowMenu label={`Actions for ${name(s)}`} items={[
                        s.paused ? { label: 'Resume', onSelect: () => setPaused(s, false) } : { label: 'Pause', onSelect: () => setPaused(s, true) },
                        { label: 'Run now', onSelect: () => runNow(s) },
                      ]} />
                    ) : (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="size-8" aria-label={`Actions for ${name(s)}`}><MoreHorizontal className="size-4" /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {s.paused
                          ? <DropdownMenuItem onSelect={() => setPaused(s, false)}><Play className="size-4" />Resume</DropdownMenuItem>
                          : <DropdownMenuItem onSelect={() => setPaused(s, true)}><Pause className="size-4" />Pause</DropdownMenuItem>}
                        <DropdownMenuItem onSelect={() => runNow(s)}><Send className="size-4" />Run now</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
        {idp && (
          <ListPager page={paging.page} pages={paging.pages} size={paging.size} total={rows.length}
            onPage={paging.setPage} onSize={(n) => { paging.setSize(n); paging.setPage(1) }} />
        )}
        </PagerStack>
      ) : !schedules.length ? (
        <EmptyState compact={idp} icon={CalendarClock} title="No scheduled reports"
          description="Send a report by email every day, week or month. Pick a report, a time and who gets it."
          action={<Button asChild variant={idp ? 'outline' : 'default'}><Link to="/reports/scheduled/new">Schedule report</Link></Button>} />
      ) : idp ? (
        <NoMatches noun="schedules" query={query} onClear={() => setParams({}, { replace: true })} />
      ) : (
        <EmptyState icon={Search} title="No schedules match" description="Try another report name or recipient."
          action={<Button variant="outline" onClick={() => setParams({}, { replace: true })}>Clear filters</Button>} />
      )}
    </div>
  )
}
