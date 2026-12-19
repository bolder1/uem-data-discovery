// UEM revamp → Policies → All policies. Answers "what policies do we have, of
// any kind, and who do they reach?" in one place, instead of ~12 pages split by
// old product and OS. Filters live in the URL so Home and other pages can link
// straight to a slice (e.g. ?type=Device+control).
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, Plus, Search, ShieldCheck } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AuditStamp, BulkBar, EmptyState, NoMatches, PageBar, PageHeader, Pager, RowMenu, StatusDot } from '@/components/common'
import { Checkbox } from '@/components/ui/checkbox'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useIsIdp } from '@/lib/look'
import { usePaging } from '@/lib/paging'
import { useSelection } from '@/lib/selection'
import { cn } from '@/lib/utils'
import { formatDateTime } from '@/lib/format'
import { useEmptyTenant } from '@/lib/designVariant'
import { platforms, policyTypes, removePolicies, setPoliciesEnabled, statusOf, useAllPolicies, type UnifiedPolicy, type UnifiedStatus } from '@/lib/allPolicies'

const STATUS_DOT: Record<UnifiedStatus, string> = { On: 'bg-success-500', Off: 'bg-gray-400', 'Not assigned': 'bg-warning-500' }
const SHOWN_TARGETS = 2
const ANY = 'any'


function FilterSelect({ label, value, options, onChange, className = 'h-9 w-44' }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void; className?: string }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={className} aria-label={label}><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectItem value={ANY}>{`Any ${label.toLowerCase()}`}</SelectItem>
        {options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
      </SelectContent>
    </Select>
  )
}

/** The six data cells of a policy row, shared by both looks. `wrap` lets long text cells take two lines (IDP: room for the checkbox and ⋯ columns). */
function PolicyCells({ p, wrap }: { p: UnifiedPolicy; wrap?: boolean }) {
  const muted = cn('text-muted-foreground', wrap && 'whitespace-normal')
  const status = statusOf(p)
  const extra = p.assignedTo.length - SHOWN_TARGETS
  return (
    <>
      <TableCell className="max-w-80">
        {p.editTo ? (
          <Link to={p.editTo} className="font-medium hover:underline">{p.name}</Link>
        ) : (
          <p className="font-medium">{p.name}</p>
        )}
        {p.description && <p className="truncate text-xs text-muted-foreground">{p.description}</p>}
      </TableCell>
      <TableCell className={muted}>{p.type}</TableCell>
      <TableCell className={muted}>{p.platforms.join(', ')}</TableCell>
      <TableCell>
        {p.assignedTo.length ? (
          <div className="flex flex-wrap items-center gap-1">
            {p.assignedTo.slice(0, SHOWN_TARGETS).map((t) => (
              <span key={t} className="rounded-md bg-secondary px-2 py-0.5 text-xs">{t}</span>
            ))}
            {extra > 0 && <span className="text-xs text-muted-foreground" title={p.assignedTo.slice(SHOWN_TARGETS).join(', ')}>+{extra}</span>}
          </div>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </TableCell>
      <TableCell>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium"><StatusDot className={STATUS_DOT[status]} />{status}</span>
      </TableCell>
      <TableCell className={muted}>
        <p className="tabular-nums">{formatDateTime(p.updatedAt)}</p>
        <p className="text-xs">by {p.updatedBy}</p>
      </TableCell>
    </>
  )
}

export function AllPolicies() {
  const newTenant = useEmptyTenant()
  const stored = useAllPolicies()
  const all = newTenant ? [] : stored
  const [params, setParams] = useSearchParams()
  const get = (k: string) => params.get(k) ?? (k === 'q' ? '' : ANY)
  const set = (k: string, v: string) =>
    setParams((p) => { if (!v || v === ANY) p.delete(k); else p.set(k, v); return p }, { replace: true })

  const q = get('q').trim().toLowerCase()
  const rows = all.filter((p) =>
    (get('type') === ANY || p.type === get('type')) &&
    (get('platform') === ANY || p.platforms.includes(get('platform') as never)) &&
    (get('status') === ANY || statusOf(p) === get('status')) &&
    (!q || `${p.name} ${p.description} ${p.assignedTo.join(' ')}`.toLowerCase().includes(q)),
  )
  const filtered = rows.length !== all.length
  // Just made in the create flow: say so, with its audit entry (DESIGN.md: audit-visible action).
  const created = all.find((p) => p.id === params.get('created'))

  const idp = useIsIdp()
  if (idp) return <IdpPolicyList all={all} rows={rows} created={created} />

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[{ label: 'Policies' }, { label: 'All policies' }]}
        title="All policies"
        description="Every policy across devices, data and cloud apps, and who it reaches."
        actions={
          // On an empty list the empty state carries the one Create button.
          all.length ? <Button asChild><Link to="/policies/new"><Plus className="size-4" />Create policy</Link></Button> : undefined
        }
      />

      {created && (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-4 py-3 text-sm">
          <span><span className="font-medium">{created.name}</span> was created and is on for {created.assignedTo.join(', ')}.</span>
          <AuditStamp at={created.updatedAt} by={created.updatedBy} />
        </div>
      )}

      <div className={cn('flex flex-wrap items-center gap-2', !all.length && 'hidden')}>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" value={get('q')} onChange={(e) => set('q', e.target.value)} placeholder="Search name, description or group" aria-label="Search policies" className="h-9 pl-9" />
        </div>
        <FilterSelect label="Type" value={get('type')} onChange={(v) => set('type', v)}
          options={policyTypes.map((t) => ({ value: t, label: `${t} (${all.filter((p) => p.type === t).length})` }))} />
        <FilterSelect label="Platform" value={get('platform')} onChange={(v) => set('platform', v)}
          options={platforms.map((p) => ({ value: p, label: p }))} />
        <FilterSelect label="Status" value={get('status')} onChange={(v) => set('status', v)}
          options={(['On', 'Off', 'Not assigned'] as const).map((s) => ({ value: s, label: s }))} />
        {filtered && (
          <Button variant="ghost" size="sm" onClick={() => setParams({}, { replace: true })}>Clear filters</Button>
        )}
        <span className="ml-auto text-sm text-muted-foreground tabular-nums">
          {filtered ? `${rows.length} of ${all.length} policies` : `${all.length} policies`}
        </span>
      </div>

      {rows.length ? (
        <Card className="gap-0 overflow-hidden py-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/60">
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Platforms</TableHead>
                <TableHead>Assigned to</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Last changed</TableHead>
                <TableHead className="w-20 text-center">Open</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((p) => {
                return (
                  <TableRow key={p.id} className={p.id === created?.id ? 'bg-brand/5' : undefined}>
                    <PolicyCells p={p} />
                    <TableCell className="text-center">
                      {p.editTo ? (
                        <Button asChild variant="ghost" size="icon" aria-label={`Open ${p.name}`}>
                          <Link to={p.editTo}><ArrowRight className="size-4" /></Link>
                        </Button>
                      ) : (
                        <Button variant="ghost" size="icon" disabled aria-label={`Open ${p.name} (editor not in the prototype yet)`}>
                          <ArrowRight className="size-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </Card>
      ) : !all.length ? (
        <EmptyState
          icon={ShieldCheck}
          title="No policies yet"
          description="Policies set up devices and protect data: block USB storage, require a passcode, control cloud uploads. They all live here."
          action={<Button asChild><Link to="/policies/new"><Plus className="size-4" />Create policy</Link></Button>}
        />
      ) : (
        <EmptyState
          icon={Search}
          title="No policies match"
          description="Try another type or platform, or clear the filters."
          action={<Button variant="outline" onClick={() => setParams({}, { replace: true })}>Clear filters</Button>}
        />
      )}
    </div>
  )
}

const FILTER_KEYS = ['type', 'platform', 'status'] as const
const plural = (n: number) => `${n} ${n === 1 ? 'policy' : 'policies'}`

/** All policies under the IDP look: PageBar, selectable paged table, row menus, bulk bar (spec 05 §6). */
function IdpPolicyList({ all, rows, created }: { all: UnifiedPolicy[]; rows: UnifiedPolicy[]; created?: UnifiedPolicy }) {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const get = (k: string) => params.get(k) ?? (k === 'q' ? '' : ANY)
  const set = (k: string, v: string) =>
    setParams((p) => { if (!v || v === ANY) p.delete(k); else p.set(k, v); return p }, { replace: true })
  const clear = (keys: readonly string[]) => setParams((p) => { keys.forEach((k) => p.delete(k)); return p }, { replace: true })

  const query = get('q').trim()
  const filters = FILTER_KEYS.some((k) => get(k) !== ANY)
  const narrowing = [query && 'q', ...FILTER_KEYS.filter((k) => get(k) !== ANY)].filter(Boolean).join('&')
  const paging = usePaging(rows.length, { resetKey: narrowing })
  const pageRows = rows.slice(paging.start ? paging.start - 1 : 0, paging.end)
  const sel = useSelection(pageRows.map((p) => p.id))
  const [confirming, setConfirming] = useState<string[]>([])
  const [notice, setNotice] = useState('')

  const turn = (ids: string[], on: boolean) => {
    setPoliciesEnabled(ids, on)
    setNotice(`${plural(ids.length)} turned ${on ? 'on' : 'off'}.`)
    sel.clear()
  }
  const remove = () => {
    removePolicies(confirming)
    setNotice(`${plural(confirming.length)} deleted.`)
    setConfirming([])
    sel.clear()
  }
  const create = <Button asChild><Link to="/policies/new"><Plus className="size-4" />Create policy</Link></Button>

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[{ label: 'Policies' }, { label: 'All policies' }]}
        title="All policies"
        description="Every policy across devices, data and cloud apps, and who it reaches."
      />

      {(created || notice) && (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-lg border bg-card px-4 py-3 text-sm">
          {notice ? <span>{notice}</span> : created && (
            <>
              <span><span className="font-medium">{created.name}</span> was created and is on for {created.assignedTo.join(', ')}.</span>
              <AuditStamp at={created.updatedAt} by={created.updatedBy} />
            </>
          )}
        </div>
      )}

      {all.length > 0 && (
        <PageBar
          left={<>
            <div className="relative w-full sm:w-60">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input type="search" value={get('q')} onChange={(e) => set('q', e.target.value)} placeholder="Search policies" aria-label="Search policies" className="h-9 pl-9" />
            </div>
            <FilterSelect label="Type" value={get('type')} onChange={(v) => set('type', v)} className="h-9 w-40"
              options={policyTypes.map((t) => ({ value: t, label: t }))} />
            <FilterSelect label="Platform" value={get('platform')} onChange={(v) => set('platform', v)} className="h-9 w-40"
              options={platforms.map((p) => ({ value: p, label: p }))} />
            <FilterSelect label="Status" value={get('status')} onChange={(v) => set('status', v)} className="h-9 w-40"
              options={(['On', 'Off', 'Not assigned'] as const).map((s) => ({ value: s, label: s }))} />
            {filters && <Button variant="ghost" size="sm" onClick={() => clear(FILTER_KEYS)}>Clear filters</Button>}
          </>}
          right={create}
        />
      )}

      {rows.length ? (
        <div className="space-y-3">
          <Card className="gap-0 overflow-hidden py-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12 text-center">
                    <Checkbox aria-label="Select all policies on this page" onCheckedChange={sel.toggleAll}
                      checked={sel.allChecked ? true : sel.someChecked ? 'indeterminate' : false} />
                  </TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Platforms</TableHead>
                  <TableHead>Assigned to</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Last changed</TableHead>
                  <TableHead className="w-14 text-center"><span className="sr-only">Actions</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageRows.map((p) => (
                  <TableRow key={p.id} data-state={sel.isSelected(p.id) ? 'selected' : undefined}>
                    <TableCell className="text-center">
                      <Checkbox aria-label={`Select ${p.name}`} checked={sel.isSelected(p.id)} onCheckedChange={() => sel.toggle(p.id)} />
                    </TableCell>
                    <PolicyCells p={p} wrap />
                    <TableCell className="text-center">
                      <RowMenu label={`Actions for ${p.name}`} items={[
                        ...(p.editTo ? [{ label: 'Open', onSelect: () => navigate(p.editTo!) }] : []),
                        { label: p.enabled ? 'Turn off' : 'Turn on', onSelect: () => turn([p.id], !p.enabled) },
                        { label: 'Delete', danger: true, onSelect: () => setConfirming([p.id]) },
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
      ) : !all.length ? (
        <EmptyState
          icon={ShieldCheck}
          title="No policies yet"
          description="Policies set up devices and protect data: block USB storage, require a passcode, control cloud uploads. They all live here."
          action={create}
        />
      ) : (
        <NoMatches noun="policies" query={query} filtered={filters} onClear={() => clear(['q', ...FILTER_KEYS])} />
      )}

      <BulkBar count={sel.selected.length} onClear={sel.clear} actions={[
        { label: 'Turn on', onClick: () => turn(sel.selected, true) },
        { label: 'Turn off', onClick: () => turn(sel.selected, false) },
        { label: 'Delete', danger: true, onClick: () => setConfirming(sel.selected) },
      ]} />

      <AlertDialog open={confirming.length > 0} onOpenChange={(open) => { if (!open) setConfirming([]) }}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>{confirming.length === 1 ? `Delete ${all.find((p) => p.id === confirming[0])?.name ?? 'this policy'}?` : `Delete ${confirming.length} policies?`}</AlertDialogTitle>
            <AlertDialogDescription>Devices and people they reach stop getting these rules. This can't be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={remove}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
