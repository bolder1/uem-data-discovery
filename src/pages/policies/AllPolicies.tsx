// UEM revamp → Policies → All policies. Answers "what policies do we have, of
// any kind, and who do they reach?" in one place, instead of ~12 pages split by
// old product and OS. Filters live in the URL so Home and other pages can link
// straight to a slice (e.g. ?type=Device+control).
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Plus, Search, ShieldCheck } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AuditStamp, EmptyState, PageHeader, StatusDot } from '@/components/common'
import { cn } from '@/lib/utils'
import { formatDateTime } from '@/lib/format'
import { useEmptyTenant } from '@/lib/designVariant'
import { platforms, policyTypes, statusOf, useAllPolicies, type UnifiedStatus } from '@/lib/allPolicies'

const STATUS_DOT: Record<UnifiedStatus, string> = { On: 'bg-emerald-500', Off: 'bg-slate-400', 'Not assigned': 'bg-amber-500' }
const SHOWN_TARGETS = 2
const ANY = 'any'


function FilterSelect({ label, value, options, onChange }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="h-9 w-44" aria-label={label}><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectItem value={ANY}>{`Any ${label.toLowerCase()}`}</SelectItem>
        {options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
      </SelectContent>
    </Select>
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
                const status = statusOf(p)
                const extra = p.assignedTo.length - SHOWN_TARGETS
                return (
                  <TableRow key={p.id} className={p.id === created?.id ? 'bg-brand/5' : undefined}>
                    <TableCell className="max-w-80">
                      {p.editTo ? (
                        <Link to={p.editTo} className="font-medium hover:underline">{p.name}</Link>
                      ) : (
                        <p className="font-medium">{p.name}</p>
                      )}
                      {p.description && <p className="truncate text-xs text-muted-foreground">{p.description}</p>}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{p.type}</TableCell>
                    <TableCell className="text-muted-foreground">{p.platforms.join(', ')}</TableCell>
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
                    <TableCell className="text-muted-foreground">
                      <p className="tabular-nums">{formatDateTime(p.updatedAt)}</p>
                      <p className="text-xs">by {p.updatedBy}</p>
                    </TableCell>
                    <TableCell className="text-center">
                      {p.editTo ? (
                        <Button asChild variant="ghost" size="icon" aria-label={`Open ${p.name}`}>
                          <Link to={p.editTo}><ArrowRight className="size-4" /></Link>
                        </Button>
                      ) : (
                        <Button variant="ghost" size="icon" disabled aria-label={`Open ${p.name}`} title="This editor isn't in the prototype yet">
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
