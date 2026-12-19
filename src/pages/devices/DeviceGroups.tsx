// UEM revamp → Devices → Device groups. Answers "which sets of devices do I
// target, how big is each right now, and what reaches them?". Smart groups are
// counted live from their rules; static groups are hand-picked.
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Boxes, Copy, Eye, MoreHorizontal, Plus, Search } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { AuditStamp, EmptyState, FilterSelect, NoMatches, PageBar, PageHeader, Pager, PagerStack, RowMenu } from '@/components/common'
import { useIsIdp } from '@/lib/look'
import { resetKeyOf, usePaging } from '@/lib/paging'
import { cn } from '@/lib/utils'
import { useEmptyTenant } from '@/lib/designVariant'
import { useAllPolicies } from '@/lib/allPolicies'
import { evaluateGroup, ruleSummary, useDeviceGroups, type GroupType } from '@/data/deviceGroups'

const ANY = 'any'
const SHOWN_POLICIES = 2

export function DeviceGroups() {
  const idp = useIsIdp()
  const navigate = useNavigate()
  const newTenant = useEmptyTenant()
  const stored = useDeviceGroups()
  // A new tenant has no seeded groups; only ones made in this visit show.
  const all = newTenant ? stored.filter((g) => g.custom) : stored
  const policies = useAllPolicies()
  const [params, setParams] = useSearchParams()
  const type = params.get('type') ?? ANY
  const q = (params.get('q') ?? '').trim().toLowerCase()
  const set = (k: string, v: string) =>
    setParams((p) => { if (!v || v === ANY) p.delete(k); else p.set(k, v); return p }, { replace: true })

  const enriched = all.map((g) => ({
    ...g,
    count: newTenant ? 0 : evaluateGroup(g).length,
    summary: ruleSummary(g),
    usedBy: newTenant ? [] : policies.filter((p) => p.assignedTo.includes(g.name)),
  }))
  const rows = enriched.filter((g) =>
    (type === ANY || g.type === type) &&
    (!q || `${g.name} ${g.description} ${g.summary}`.toLowerCase().includes(q)),
  )
  const filtered = type !== ANY || !!q
  const clear = () => setParams({}, { replace: true })
  const paging = usePaging(rows.length, { resetKey: resetKeyOf(type, q) })
  const shown = idp ? rows.slice(paging.start ? paging.start - 1 : 0, paging.end) : rows
  const typeOptions = (['Smart', 'Static'] as GroupType[]).map((t) => ({ value: t, label: `${t} (${all.filter((g) => g.type === t).length})` }))
  const created = all.find((g) => g.id === params.get('created'))
  const createdCount = created ? enriched.find((g) => g.id === created.id)?.count ?? 0 : 0

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[{ label: 'Devices', to: '/devices' }, { label: 'Device groups' }]}
        title="Device groups"
        description="Sets of devices that policies, apps and updates target. Smart groups update themselves as devices change."
        actions={all.length ? <Button asChild><Link to="/devices/groups/new"><Plus className="size-4" />Create group</Link></Button> : undefined}
      />

      {created && (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-4 py-3 text-sm">
          <span>
            <span className="font-medium">{created.name}</span> was created with {createdCount} {createdCount === 1 ? 'device' : 'devices'}.
          </span>
          <AuditStamp at={created.createdAt} by={created.createdBy} />
        </div>
      )}

      {idp ? (
        all.length > 0 && (
          <PageBar left={<>
            <div className="relative w-60">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input type="search" value={params.get('q') ?? ''} onChange={(e) => set('q', e.target.value)} placeholder="Search groups" aria-label="Search device groups" className="h-9 pl-9" />
            </div>
            <FilterSelect label="Type" value={type} options={typeOptions} onChange={(v) => set('type', v)} className="h-9 w-40" />
          </>} />
        )
      ) : (
      <div className={cn('flex flex-wrap items-center gap-2', !all.length && 'hidden')}>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" value={params.get('q') ?? ''} onChange={(e) => set('q', e.target.value)} placeholder="Search name or rule" aria-label="Search device groups" className="h-9 pl-9" />
        </div>
        <Select value={type} onValueChange={(v) => set('type', v)}>
          <SelectTrigger className="h-9 w-40" aria-label="Type"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>Any type</SelectItem>
            {(['Smart', 'Static'] as GroupType[]).map((t) => (
              <SelectItem key={t} value={t}>{t} ({all.filter((g) => g.type === t).length})</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {filtered && <Button variant="ghost" size="sm" onClick={() => setParams({}, { replace: true })}>Clear filters</Button>}
        <span className="ml-auto text-sm text-muted-foreground tabular-nums">
          {filtered ? `${rows.length} of ${all.length} groups` : `${all.length} groups`}
        </span>
      </div>
      )}

      {rows.length ? (
        <PagerStack on={idp}>
        <Card className="gap-0 overflow-hidden py-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/60">
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Rule</TableHead>
                <TableHead>Devices</TableHead>
                <TableHead>Used by</TableHead>
                <TableHead className="w-16 text-center">{idp ? <span className="sr-only">Actions</span> : 'Actions'}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((g) => {
                const extra = g.usedBy.length - SHOWN_POLICIES
                return (
                  <TableRow key={g.id} className={g.id === created?.id ? 'bg-brand/5' : undefined}>
                    <TableCell className="max-w-72">
                      <p className="font-medium text-foreground">{g.name}</p>
                      {g.description && <p className="truncate text-xs text-muted-foreground">{g.description}</p>}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{g.type}</TableCell>
                    <TableCell className="max-w-80 whitespace-normal text-muted-foreground">{g.summary}</TableCell>
                    <TableCell className="tabular-nums">{g.count}</TableCell>
                    <TableCell className="max-w-72 whitespace-normal">
                      {g.usedBy.length ? (
                        <div className="flex flex-wrap items-center gap-1">
                          {g.usedBy.slice(0, SHOWN_POLICIES).map((p) => (
                            <span key={p.id} className="rounded-md bg-secondary px-2 py-0.5 text-xs">{p.name}</span>
                          ))}
                          {extra > 0 && (
                            <span className="text-xs text-muted-foreground" title={g.usedBy.slice(SHOWN_POLICIES).map((p) => p.name).join(', ')}>+{extra}</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      {idp ? (
                        <RowMenu label={`Actions for ${g.name}`} items={[
                          { label: 'View devices', onSelect: () => navigate(`/devices?group=${encodeURIComponent(g.name)}`) },
                          { label: 'See policies', onSelect: () => navigate(`/policies?q=${encodeURIComponent(g.name)}`) },
                          { label: 'Duplicate', onSelect: () => navigate(`/devices/groups/new?from=${g.id}`) },
                        ]} />
                      ) : (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-8" aria-label={`Actions for ${g.name}`}><MoreHorizontal className="size-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <Link to={`/devices?group=${encodeURIComponent(g.name)}`}><Eye className="size-4" />View devices</Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link to={`/policies?q=${encodeURIComponent(g.name)}`}><Search className="size-4" />See policies</Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link to={`/devices/groups/new?from=${g.id}`}><Copy className="size-4" />Duplicate</Link>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </Card>
        {idp && (
          <Pager page={paging.page} pages={paging.pages} size={paging.size} total={rows.length}
            onPage={paging.setPage} onSize={(n) => { paging.setSize(n); paging.setPage(1) }} />
        )}
        </PagerStack>
      ) : !all.length ? (
        <EmptyState
          icon={Boxes}
          compact={idp}
          title="No device groups yet"
          description="Groups decide which devices a policy, app or update reaches. Make a smart group from rules like OS or department, and it fills itself as devices enroll."
          action={<Button asChild><Link to="/devices/groups/new"><Plus className="size-4" />Create group</Link></Button>}
        />
      ) : idp ? (
        <NoMatches noun="groups" query={params.get('q') ?? ''} filtered={type !== ANY} onClear={clear} />
      ) : (
        <EmptyState
          icon={Search}
          title="No groups match"
          description="Try another name or type, or clear the filters."
          action={<Button variant="outline" onClick={() => setParams({}, { replace: true })}>Clear filters</Button>}
        />
      )}
    </div>
  )
}
