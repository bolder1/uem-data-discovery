// UEM revamp → Devices → Patches. Answers "which updates are missing, how bad
// are the holes they leave, and how many devices does each one touch?".
// Riskiest first; deploy or schedule straight from the row. Filters live in the
// URL so Home and device pages can link to a slice (e.g. ?severity=Critical).
import { Link, useSearchParams } from 'react-router-dom'
import { CalendarClock, CheckCircle2, Download, MoreHorizontal, PackageCheck, RotateCcw, Search, ShieldAlert, Wrench } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { AuditStamp, EmptyState, PageHeader, StatusDot, SummaryCard } from '@/components/common'
import { cn } from '@/lib/utils'
import { formatDate, formatDateTime } from '@/lib/format'
import { useEmptyTenant } from '@/lib/designVariant'
import {
  deployPatch, devicesPendingReboot, patchPlatforms, patchSeverities, patchedLastWeek, patchedThisWeek,
  schedulePatch, usePatches, type PatchSeverity, type PatchState,
} from '@/data/patches'

const brandIcon = 'bg-brand/10 text-brand'
const ANY = 'any'
const SEVERITY_ORDER: Record<PatchSeverity, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 }
const SEVERITY_DOT: Record<PatchSeverity, string> = { Critical: 'bg-danger-600', High: 'bg-severity-high', Medium: 'bg-warning-400', Low: 'bg-gray-400' }
const STATE_DOT: Record<PatchState, string> = { Missing: 'bg-gray-400', Scheduled: 'bg-warning-500', Deploying: 'bg-success-500' }
const SHOWN_CVES = 2

function FilterSelect({ label, value, options, onChange }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="h-9 w-40" aria-label={label}><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectItem value={ANY}>{`Any ${label.toLowerCase()}`}</SelectItem>
        {options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
      </SelectContent>
    </Select>
  )
}

export function Patches() {
  const newTenant = useEmptyTenant()
  const stored = usePatches()
  const all = newTenant ? [] : stored
  const [params, setParams] = useSearchParams()
  const get = (k: string) => params.get(k) ?? (k === 'q' ? '' : ANY)
  const set = (k: string, v: string) =>
    setParams((p) => { if (!v || v === ANY) p.delete(k); else p.set(k, v); return p }, { replace: true })

  const q = get('q').trim().toLowerCase()
  const rows = all
    .filter((p) => get('severity') === ANY || p.severity === get('severity'))
    .filter((p) => get('platform') === ANY || p.platform === get('platform'))
    .filter((p) => !q || `${p.name} ${p.vendor} ${p.cves.join(' ')}`.toLowerCase().includes(q))
    .sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] || b.devices - a.devices)
  const filtered = rows.length !== all.length || !!q || get('severity') !== ANY || get('platform') !== ANY

  const missing = all.filter((p) => p.state === 'Missing')
  const inFlight = all.length - missing.length
  const criticalCves = new Set(missing.filter((p) => p.severity === 'Critical').flatMap((p) => p.cves))
  const delta = patchedThisWeek - patchedLastWeek
  const lastAction = all.filter((p) => p.action).sort((a, b) => b.action!.at.localeCompare(a.action!.at))[0]

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[{ label: 'Devices', to: '/devices' }, { label: 'Patches' }]}
        title="Patches"
        description="OS and app updates your devices are missing, and the vulnerabilities each one fixes."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Nothing reported yet: a dash. "0" would read as "measured and clean". */}
        <SummaryCard label="Missing patches" value={newTenant ? '—' : missing.length}
          hint={newTenant ? 'No devices reporting yet' : inFlight ? `${inFlight} scheduled or deploying` : `Across ${new Set(all.map((p) => p.platform)).size} platforms`}
          icon={Wrench} iconClass={brandIcon} />
        <SummaryCard label="Critical CVEs" value={newTenant ? '—' : criticalCves.size}
          hint={newTenant ? 'Rated as updates are found' : 'Fixed by critical patches not yet deployed'} icon={ShieldAlert} iconClass={brandIcon} />
        <SummaryCard label="Devices needing reboot" value={newTenant ? '—' : devicesPendingReboot}
          hint={newTenant ? 'No devices reporting yet' : 'Update installed, restart pending'} icon={RotateCcw} iconClass={brandIcon} />
        <SummaryCard label="Patched this week" value={newTenant ? '—' : patchedThisWeek}
          hint={newTenant ? 'No updates installed yet' : `${delta >= 0 ? '+' : ''}${delta} vs last week`} icon={PackageCheck} iconClass={brandIcon} />
      </div>

      {lastAction?.action && (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-4 py-3 text-sm">
          <span>
            <span className="font-medium">{lastAction.name}</span>{' '}
            {lastAction.action.state === 'Deploying'
              ? `is deploying to ${lastAction.devices} ${lastAction.devices === 1 ? 'device' : 'devices'}.`
              : `is scheduled for ${formatDateTime(lastAction.action.runAt)} on ${lastAction.devices} ${lastAction.devices === 1 ? 'device' : 'devices'}.`}
          </span>
          <AuditStamp at={lastAction.action.at} by={lastAction.action.by} />
        </div>
      )}

      <div className={cn('flex flex-wrap items-center gap-2', !all.length && 'hidden')}>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" value={get('q')} onChange={(e) => set('q', e.target.value)} placeholder="Search update, vendor or CVE" aria-label="Search patches" className="h-9 pl-9" />
        </div>
        <FilterSelect label="Severity" value={get('severity')} onChange={(v) => set('severity', v)}
          options={patchSeverities.map((s) => ({ value: s, label: `${s} (${all.filter((p) => p.severity === s).length})` }))} />
        <FilterSelect label="Platform" value={get('platform')} onChange={(v) => set('platform', v)}
          options={patchPlatforms.map((p) => ({ value: p, label: p }))} />
        {filtered && <Button variant="ghost" size="sm" onClick={() => setParams({}, { replace: true })}>Clear filters</Button>}
        <span className="ml-auto text-sm text-muted-foreground tabular-nums">
          {filtered ? `${rows.length} of ${all.length} updates` : `${all.length} updates`}
        </span>
      </div>

      {rows.length ? (
        <Card className="gap-0 overflow-hidden py-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/60">
                <TableHead>Update</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>CVEs</TableHead>
                <TableHead>Platform</TableHead>
                <TableHead>Devices affected</TableHead>
                <TableHead>Released</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-16 text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((p) => {
                const extra = p.cves.length - SHOWN_CVES
                return (
                  <TableRow key={p.id}>
                    <TableCell className="max-w-80">
                      <p className="font-medium text-foreground">{p.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{p.vendor} · {p.kind}{p.needsReboot ? ' · Needs restart' : ''}</p>
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium"><StatusDot className={SEVERITY_DOT[p.severity]} />{p.severity}</span>
                    </TableCell>
                    <TableCell className="text-xs">
                      {p.cves.length ? (
                        <div className="flex flex-col gap-0.5">
                          {p.cves.slice(0, SHOWN_CVES).map((c) => <span key={c} className="font-mono tabular-nums">{c}</span>)}
                          {extra > 0 && <span className="text-muted-foreground" title={p.cves.slice(SHOWN_CVES).join(', ')}>+{extra} more</span>}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">None listed</span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{p.platform}</TableCell>
                    <TableCell className="tabular-nums">{p.devices}</TableCell>
                    <TableCell className="text-muted-foreground tabular-nums">{formatDate(p.released)}</TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium"><StatusDot className={STATE_DOT[p.state]} />{p.state}</span>
                      {p.state === 'Scheduled' && p.action?.runAt && (
                        <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">{formatDateTime(p.action.runAt)}</p>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-8" aria-label={`Actions for ${p.name}`}><MoreHorizontal className="size-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem disabled={p.state === 'Deploying'} onSelect={() => deployPatch(p.id)}>
                            <Download className="size-4" />Deploy now
                          </DropdownMenuItem>
                          <DropdownMenuItem disabled={p.state !== 'Missing'} onSelect={() => schedulePatch(p.id)}>
                            <CalendarClock className="size-4" />Schedule for next window (22:00)
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </Card>
      ) : newTenant ? (
        <EmptyState
          icon={Wrench}
          title="No patch data yet"
          description="Missing OS and app updates show here once devices enroll and report their software, along with the vulnerabilities each update fixes."
          action={<Button asChild><Link to="/devices/enroll">Enroll devices</Link></Button>}
        />
      ) : !all.length ? (
        <EmptyState
          icon={CheckCircle2}
          title="Every device is up to date"
          description="New updates show here when vendors release them and devices report they are missing."
        />
      ) : (
        <EmptyState
          icon={Search}
          title="No updates match"
          description="Try another severity or platform, or clear the filters."
          action={<Button variant="outline" onClick={() => setParams({}, { replace: true })}>Clear filters</Button>}
        />
      )}
    </div>
  )
}
