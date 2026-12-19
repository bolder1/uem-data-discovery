// UEM revamp → Incidents → All incidents (journey J4: triage a data incident).
// One inbox across device compliance, DLP, email, cloud apps and data scans.
// The list is for scanning; a side panel shows one incident read-only (DESIGN.md:
// drawers are for read-only detail) with links to the device, user and policy.
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, CircleCheck, Search, ShieldAlert } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { BulkBar, EmptyState, FilterSelect, FilterTabs, NoMatches, PageBar, PageHeader, Pager, RowMenu, StatusDot } from '@/components/common'
import { Checkbox } from '@/components/ui/checkbox'
import { IDP_PILL } from '@/components/ui/look'
import { useIsIdp } from '@/lib/look'
import { resetKeyOf, usePaging } from '@/lib/paging'
import { useSelection } from '@/lib/selection'
import { INCIDENT_PANEL_CLASS, STATUS_ANY, STATUS_OPEN, STATUS_TABS, bulkActions, setIncidentStatus, type StatusFilter } from '@/lib/incidentInbox'
import { cn } from '@/lib/utils'
import { useEmptyTenant } from '@/lib/designVariant'
import { relTime } from '@/data/deviceActivity'
import {
  deviceName, incidentSources, incidentStatuses, seedIncidents,
  type Incident, type IncidentStatus, type Severity,
} from '@/data/incidents'

const SEVERITY_DOT: Record<Severity, string> = { Critical: 'bg-danger-500', High: 'bg-severity-high', Medium: 'bg-warning-500', Low: 'bg-gray-400' }
const STATUS_PILL: Record<IncidentStatus, string> = {
  New: 'bg-brand-50 text-brand-700 border-brand-200',
  Investigating: 'bg-warning-50 text-warning-700 border-warning-200',
  Resolved: 'bg-gray-50 text-gray-600 border-gray-200',
}
const SEV_ORDER: Severity[] = ['Critical', 'High', 'Medium', 'Low']
const ANY = STATUS_ANY
const OPEN = STATUS_OPEN

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[8rem_1fr] gap-3 py-2 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-foreground">{children}</dd>
    </div>
  )
}

function IncidentPanel({ incident, onClose, onStatus }: { incident?: Incident; onClose: () => void; onStatus: (s: IncidentStatus) => void }) {
  const i = incident
  return (
    <Sheet open={!!i} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className={INCIDENT_PANEL_CLASS}>
        {i && (
          <>
            <SheetHeader className="border-b">
              <p className="font-mono text-xs text-muted-foreground">{i.id}</p>
              <SheetTitle className="text-lg">{i.title}</SheetTitle>
              <SheetDescription className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground"><StatusDot className={SEVERITY_DOT[i.severity]} />{i.severity}</span>
                <span className={cn('rounded-full border px-2 py-0.5 text-xs font-medium', STATUS_PILL[i.status])}>{i.status}</span>
                <span className="text-xs">{relTime(i.at)}</span>
              </SheetDescription>
            </SheetHeader>
            <dl className="flex-1 divide-y overflow-y-auto px-4">
              <Field label="Source">{i.source}</Field>
              <Field label="Outcome">{i.outcome}</Field>
              {i.user && <Field label="User">{i.user}</Field>}
              {i.deviceId && (
                <Field label="Device">
                  <Link to={`/devices/${i.deviceId}?tab=security`} className="text-primary hover:underline">{deviceName(i.deviceId)}</Link>
                </Field>
              )}
              {i.location && <Field label="Where">{i.location}</Field>}
              <Field label="Policy">
                <Link to={`/policies?q=${encodeURIComponent(i.policy)}`} className="text-primary hover:underline">{i.policy}</Link>
              </Field>
              {i.classifier && <Field label="Matched">{i.classifier}</Field>}
              <Field label="Evidence">
                {i.evidence}
                <p className="mt-1 text-xs text-muted-foreground">Matched values are hidden. Full detail is in the audit log.</p>
              </Field>
            </dl>
            <SheetFooter className="flex-row gap-2 border-t">
              {i.status !== 'Investigating' && i.status !== 'Resolved' && (
                <Button variant="outline" onClick={() => onStatus('Investigating')}>Start investigating</Button>
              )}
              {i.status !== 'Resolved' ? (
                <Button onClick={() => onStatus('Resolved')}>Mark resolved</Button>
              ) : (
                <Button variant="outline" onClick={() => onStatus('New')}>Reopen</Button>
              )}
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

const pluralIncidents = (n: number) => `${n} ${n === 1 ? 'incident' : 'incidents'}`
const DONE_WORDS: Record<IncidentStatus, string> = { New: 'reopened', Investigating: 'moved to Investigating', Resolved: 'marked resolved' }
const NARROWING = ['q', 'source', 'severity', 'status'] as const

/** All incidents under the IDP look: PageBar with status tabs, selectable paged table, row menus, bulk bar (spec 05 §6–7). */
function IdpIncidentList({ incidents, rows, onStatus, children }: {
  incidents: Incident[]
  rows: Incident[]
  onStatus: (ids: string[], s: IncidentStatus) => void
  children: React.ReactNode
}) {
  const [params, setParams] = useSearchParams()
  const get = (k: string, fallback: string = ANY) => params.get(k) ?? fallback
  const set = (k: string, v: string, fallback: string = ANY) =>
    setParams((p) => { if (!v || v === fallback) p.delete(k); else p.set(k, v); return p }, { replace: true })
  const clear = (keys: readonly string[]) => setParams((p) => { keys.forEach((k) => p.delete(k)); return p }, { replace: true })

  const status = get('status', OPEN) as StatusFilter
  const query = get('q', '').trim()
  const filtered = params.has('source') || params.has('severity') || params.has('status')
  const narrowed = !!query || params.has('source') || params.has('severity')
  const allResolved = !narrowed && status === OPEN && incidents.length > 0

  const resetKey = resetKeyOf(query, status, get('source'), get('severity'))
  const paging = usePaging(rows.length, { resetKey })
  const pageRows = rows.slice(paging.start ? paging.start - 1 : 0, paging.end)
  const sel = useSelection(pageRows.map((i) => i.id))
  // Selection belongs to the page in view: a new search, tab, filter or page starts it afresh.
  const viewKey = `${resetKey}:${paging.page}:${paging.size}`
  const [selView, setSelView] = useState(viewKey)
  if (selView !== viewKey) { setSelView(viewKey); sel.clear() }
  const [notice, setNotice] = useState('')

  // A row action leaves the rest of the selection alone; a bulk action clears it.
  const move = (ids: string[], s: IncidentStatus, { clear = false } = {}) => {
    onStatus(ids, s)
    setNotice(`${ids.length === 1 ? ids[0] : pluralIncidents(ids.length)} ${DONE_WORDS[s]}.`)
    if (clear) sel.clear()
    else ids.filter(sel.isSelected).forEach(sel.toggle)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[{ label: 'Incidents' }, { label: 'All incidents' }]}
        title="Incidents"
        description="Everything the product blocked, flagged or logged, from devices, email, cloud apps and data scans."
      />

      {notice && <div role="status" className="rounded-lg border bg-card px-4 py-3 text-sm">{notice}</div>}

      {incidents.length > 0 && (
        <PageBar
          left={<>
            <div className="relative w-full sm:w-60">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input type="search" value={get('q', '')} onChange={(e) => set('q', e.target.value, '')} placeholder="Search incidents" aria-label="Search incidents" className="h-9 pl-9" />
            </div>
            <FilterTabs label="Status" value={status} options={STATUS_TABS} onChange={(v) => set('status', v, OPEN)} />
            <FilterSelect label="Source" value={get('source')} onChange={(v) => set('source', v)} className="h-9 w-40"
              options={incidentSources.map((s) => ({ value: s, label: s }))} />
            <FilterSelect label="Severity" value={get('severity')} onChange={(v) => set('severity', v)} className="h-9 w-40"
              options={SEV_ORDER.map((s) => ({ value: s, label: s }))} />
          </>}
        />
      )}

      {rows.length ? (
        <div className="space-y-3">
          <Card className="gap-0 overflow-hidden py-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <Checkbox aria-label="Select all incidents on this page" onCheckedChange={sel.toggleAll}
                      checked={sel.allChecked ? true : sel.someChecked ? 'indeterminate' : false} />
                  </TableHead>
                  <TableHead className="w-28">Severity</TableHead>
                  <TableHead>Incident</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>User or location</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>When</TableHead>
                  <TableHead className="w-14 text-center"><span className="sr-only">Actions</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageRows.map((i) => (
                  <TableRow key={i.id} className="cursor-pointer" data-state={sel.isSelected(i.id) ? 'selected' : undefined}
                    onClick={() => set('id', i.id, '')}>
                    {/* The checkbox and menu cells keep their clicks: only the rest of the row opens the panel. */}
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Checkbox aria-label={`Select ${i.id}`} checked={sel.isSelected(i.id)} onCheckedChange={() => sel.toggle(i.id)} />
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium"><StatusDot className={SEVERITY_DOT[i.severity]} />{i.severity}</span>
                    </TableCell>
                    <TableCell className="max-w-96">
                      <p className="truncate font-medium">{i.title}</p>
                      <p className="truncate text-xs text-muted-foreground">{i.outcome} · {i.policy}</p>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{i.source}</TableCell>
                    <TableCell className="text-muted-foreground">
                      <p>{i.user ?? i.location}</p>
                      {i.deviceId && <p className="text-xs">{deviceName(i.deviceId)}</p>}
                    </TableCell>
                    <TableCell>
                      <span data-slot="pill" className={cn('rounded-full border px-2 py-0.5 text-xs font-medium', STATUS_PILL[i.status], IDP_PILL)}>{i.status}</span>
                    </TableCell>
                    <TableCell className="tabular-nums text-muted-foreground">{relTime(i.at)}</TableCell>
                    <TableCell className="text-center" onClick={(e) => e.stopPropagation()}>
                      <RowMenu label={`Actions for ${i.id}`} items={[
                        { label: 'Open', onSelect: () => set('id', i.id, '') },
                        ...(i.status === 'New' ? [{ label: 'Start investigating', onSelect: () => move([i.id], 'Investigating') }] : []),
                        i.status === 'Resolved'
                          ? { label: 'Reopen', onSelect: () => move([i.id], 'New') }
                          : { label: 'Mark resolved', onSelect: () => move([i.id], 'Resolved') },
                      ]} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
          <Pager page={paging.page} pages={paging.pages} size={paging.size} total={rows.length}
            onPage={paging.setPage} onSize={(n) => { paging.setSize(n); paging.setPage(1) }} />
        </div>
      ) : !incidents.length ? (
        <EmptyState icon={ShieldAlert} title="No incidents yet" compact
          description="An incident is logged when a policy blocks, warns on or records something. Turn on a policy to start."
          action={<Button asChild><Link to="/policies/new">Create policy</Link></Button>} />
      ) : allResolved ? (
        <EmptyState icon={CircleCheck} title="No open incidents" compact
          description="Everything has been resolved. Resolved incidents stay here and in the audit log."
          action={<Button variant="outline" onClick={() => set('status', ANY, OPEN)}>Show resolved</Button>} />
      ) : (
        <NoMatches noun="incidents" query={query} filtered={filtered} onClear={() => clear(NARROWING)} />
      )}

      <BulkBar count={sel.selected.length} onClear={sel.clear}
        actions={bulkActions(pageRows.filter((i) => sel.isSelected(i.id))).map((a) => ({ label: a.label, onClick: () => move(a.ids, a.status, { clear: true }) }))} />

      {children}
    </div>
  )
}

export function IncidentsInbox() {
  const newTenant = useEmptyTenant()
  const idp = useIsIdp()
  const [seeded, setIncidents] = useState(seedIncidents)
  const incidents = newTenant ? [] : seeded
  const [params, setParams] = useSearchParams()
  const get = (k: string, fallback = ANY) => params.get(k) ?? fallback
  const set = (k: string, v: string, fallback = ANY) =>
    setParams((p) => { if (!v || v === fallback) p.delete(k); else p.set(k, v); return p }, { replace: true })
  const openId = params.get('id')

  const status = get('status', OPEN)
  const q = get('q', '').trim().toLowerCase()
  const rows = incidents
    .filter((i) =>
      (get('source') === ANY || i.source === get('source')) &&
      (get('severity') === ANY || i.severity === get('severity')) &&
      (status === ANY || (status === OPEN ? i.status !== 'Resolved' : i.status === status)) &&
      (!q || `${i.title} ${i.user ?? ''} ${deviceName(i.deviceId) ?? ''} ${i.policy} ${i.id}`.toLowerCase().includes(q)))
    // Worst first, then newest: the order an analyst works in.
    .sort((a, b) => SEV_ORDER.indexOf(a.severity) - SEV_ORDER.indexOf(b.severity) || b.at.localeCompare(a.at))

  // Three different "nothing here"s: a tenant with no incidents ever, everything resolved, or filters that match nothing.
  const narrowed = params.has('q') || params.has('source') || params.has('severity')
  const allResolved = !narrowed && status === OPEN && incidents.length > 0

  const setStatus = (id: string, s: IncidentStatus) => setIncidents((l) => l.map((i) => (i.id === id ? { ...i, status: s } : i)))

  const panel = (
    <IncidentPanel
      incident={incidents.find((i) => i.id === openId)}
      onClose={() => set('id', '', '')}
      onStatus={(s) => openId && setStatus(openId, s)}
    />
  )
  if (idp) return <IdpIncidentList incidents={incidents} rows={rows} onStatus={(ids, s) => setIncidents((l) => setIncidentStatus(l, ids, s))}>{panel}</IdpIncidentList>

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[{ label: 'Incidents' }, { label: 'All incidents' }]}
        title="Incidents"
        description="Everything the product blocked, flagged or logged, from devices, email, cloud apps and data scans."
      />

      <div className={cn('flex flex-wrap items-center gap-2', !incidents.length && 'hidden')}>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" value={get('q', '')} onChange={(e) => set('q', e.target.value, '')} placeholder="Search user, device, policy or ID" aria-label="Search incidents" className="h-9 pl-9" />
        </div>
        <Select value={status} onValueChange={(v) => set('status', v, OPEN)}>
          <SelectTrigger className="h-9 w-40" aria-label="Status"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={OPEN}>Open</SelectItem>
            {incidentStatuses.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            <SelectItem value={ANY}>Any status</SelectItem>
          </SelectContent>
        </Select>
        <Select value={get('source')} onValueChange={(v) => set('source', v)}>
          <SelectTrigger className="h-9 w-44" aria-label="Source"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>Any source</SelectItem>
            {incidentSources.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={get('severity')} onValueChange={(v) => set('severity', v)}>
          <SelectTrigger className="h-9 w-40" aria-label="Severity"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>Any severity</SelectItem>
            {SEV_ORDER.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
        <span className="ml-auto text-sm tabular-nums text-muted-foreground">{rows.length} incidents</span>
      </div>

      {rows.length ? (
        <Card className="gap-0 overflow-hidden py-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/60">
                <TableHead className="w-28">Severity</TableHead>
                <TableHead>Incident</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>User or location</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>When</TableHead>
                <TableHead className="w-20 text-center">Open</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((i) => (
                <TableRow key={i.id} className="cursor-pointer" onClick={() => set('id', i.id, '')}>
                  <TableCell>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium"><StatusDot className={SEVERITY_DOT[i.severity]} />{i.severity}</span>
                  </TableCell>
                  <TableCell className="max-w-96">
                    <p className="truncate font-medium">{i.title}</p>
                    <p className="truncate text-xs text-muted-foreground">{i.outcome} · {i.policy}</p>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{i.source}</TableCell>
                  <TableCell className="text-muted-foreground">
                    <p>{i.user ?? i.location}</p>
                    {i.deviceId && <p className="text-xs">{deviceName(i.deviceId)}</p>}
                  </TableCell>
                  <TableCell>
                    <span className={cn('rounded-full border px-2 py-0.5 text-xs font-medium', STATUS_PILL[i.status])}>{i.status}</span>
                  </TableCell>
                  <TableCell className="tabular-nums text-muted-foreground">{relTime(i.at)}</TableCell>
                  <TableCell className="text-center">
                    <Button variant="ghost" size="icon" aria-label={`Open ${i.id}`} onClick={(e) => { e.stopPropagation(); set('id', i.id, '') }}>
                      <ArrowRight className="size-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      ) : (
        !incidents.length ? (
          <EmptyState icon={ShieldAlert} title="No incidents yet"
            description="An incident is logged when a policy blocks, warns on or records something. Turn on a policy to start."
            action={<Button asChild><Link to="/policies/new">Create policy</Link></Button>} />
        ) : allResolved ? (
          <EmptyState icon={CircleCheck} title="No open incidents"
            description="Everything has been resolved. Resolved incidents stay here and in the audit log."
            action={<Button variant="outline" onClick={() => set('status', ANY, OPEN)}>Show resolved</Button>} />
        ) : (
          <EmptyState icon={Search} title="No incidents match"
            description="Try another source, severity or status."
            action={<Button variant="outline" onClick={() => setParams({}, { replace: true })}>Clear filters</Button>} />
        )
      )}

      {panel}
    </div>
  )
}
