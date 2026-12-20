// UEM revamp → People → Users. Everyone the policies can apply to, where they
// came from, what devices they carry and whether anything is open against them.
// The list is for scanning; a side panel shows one person read-only (DESIGN.md:
// drawers are for read-only detail) with links to their devices and incidents.
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Search, Users as UsersIcon, X } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { EmptyState, FilterSelect, NoMatches, PageBar, PageHeader, Pager as ListPager, PagerStack, StatusDot } from '@/components/common'
import { IDP_PILL } from '@/components/ui/look'
import { cn } from '@/lib/utils'
import { useEmptyTenant } from '@/lib/designVariant'
import { useIsIdp } from '@/lib/look'
import { resetKeyOf, usePaging } from '@/lib/paging'
import { relTime } from '@/data/deviceActivity'
import { inventory, deviceHealth, HEALTH_META } from '@/data/deviceInventory'
import {
  incidentsFor, openIncidentCount, people, personDepartments, SOURCE_DOT, userSources, type Person,
} from '@/data/people'

const ANY = 'any'

function SourceLabel({ source }: { source: Person['source'] }) {
  return <span className="inline-flex items-center gap-1.5 text-xs font-medium"><StatusDot className={SOURCE_DOT[source]} />{source}</span>
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2 py-4">
      <h3 className="text-sm font-medium text-foreground">{title}</h3>
      {children}
    </section>
  )
}

function UserPanel({ person, onClose }: { person?: Person; onClose: () => void }) {
  const p = person
  const devices = p ? inventory.filter((d) => p.deviceIds.includes(d.id)) : []
  const incidents = p ? incidentsFor(p.name) : []
  return (
    <Sheet open={!!p} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full gap-0 sm:max-w-lg">
        {p && (
          <>
            <SheetHeader className="border-b">
              <SheetTitle className="text-lg">{p.name}</SheetTitle>
              <SheetDescription className="flex flex-wrap items-center gap-3">
                <span>{p.email}</span>
                <SourceLabel source={p.source} />
              </SheetDescription>
              <p className="text-sm text-muted-foreground">{p.title} · {p.department}</p>
            </SheetHeader>
            <div className="flex-1 divide-y overflow-y-auto px-4">
              <Section title={`Devices (${devices.length})`}>
                {devices.length ? (
                  <ul className="space-y-1">
                    {devices.map((d) => {
                      const h = deviceHealth(d)
                      return (
                        <li key={d.id} className="flex items-center justify-between gap-3 rounded-md px-2 py-1.5 text-sm hover:bg-muted/60">
                          <div className="min-w-0">
                            <Link to={`/devices/${d.id}`} className="font-medium text-primary hover:underline">{d.name}</Link>
                            <p className="text-xs text-muted-foreground">{d.platform} {d.osVersion} · checked in {relTime(d.lastCheckIn)}</p>
                          </div>
                          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium"><StatusDot className={HEALTH_META[h].dot} />{h}</span>
                        </li>
                      )
                    })}
                  </ul>
                ) : <p className="text-sm text-muted-foreground">No devices enrolled for this user.</p>}
              </Section>
              <Section title="Groups">
                <div className="flex flex-wrap gap-1.5">
                  {p.groups.map((g) => (
                    <Link key={g} to={`/people/groups?q=${encodeURIComponent(g)}`} className={`rounded-full border bg-secondary px-2 py-0.5 text-xs text-foreground hover:bg-muted ${IDP_PILL} idp:bg-muted`}>{g}</Link>
                  ))}
                </div>
              </Section>
              <Section title="Recent incidents">
                {incidents.length ? (
                  <>
                    <ul className="space-y-1">
                      {incidents.slice(0, 5).map((i) => (
                        <li key={i.id} className="rounded-md px-2 py-1.5 text-sm">
                          <p className="font-medium">{i.title}</p>
                          <p className="text-xs text-muted-foreground">{i.id} · {i.status} · {relTime(i.at)}</p>
                        </li>
                      ))}
                    </ul>
                    <Link to={`/incidents?status=any&q=${encodeURIComponent(p.name)}`} className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
                      See all in Incidents <ArrowRight className="size-3.5" />
                    </Link>
                  </>
                ) : <p className="text-sm text-muted-foreground">No incidents for this user.</p>}
              </Section>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

export function Users() {
  const newTenant = useEmptyTenant()
  const idp = useIsIdp()
  const all = newTenant ? [] : people
  const [params, setParams] = useSearchParams()
  const get = (k: string) => params.get(k) ?? ANY
  const set = (k: string, v: string) =>
    setParams((p) => { if (!v || v === ANY) p.delete(k); else p.set(k, v); return p }, { replace: true })
  const openId = params.get('id')
  const group = params.get('group')
  const q = (params.get('q') ?? '').trim().toLowerCase()
  const groupChip = group && (
    <span className="inline-flex h-9 items-center gap-1 rounded-md border bg-brand/5 pl-3 pr-1 text-sm text-foreground">
      Group: {group}
      <Button variant="ghost" size="icon" className="size-7" aria-label="Clear group filter" onClick={() => set('group', '')}><X className="size-3.5" /></Button>
    </span>
  )

  const rows = all
    .filter((p) =>
      (get('department') === ANY || p.department === get('department')) &&
      (get('source') === ANY || p.source === get('source')) &&
      (!group || p.groups.includes(group)) &&
      (!q || `${p.name} ${p.email}`.toLowerCase().includes(q)))
    .sort((a, b) => a.name.localeCompare(b.name))

  // IDP pages at 25 and goes back to page 1 when what narrows the list changes; opening a person (?id=) is not one of those.
  const paging = usePaging(rows.length, { resetKey: resetKeyOf(q, get('department'), get('source'), group ?? '') })
  const shown = idp ? rows.slice(paging.start ? paging.start - 1 : 0, paging.end) : rows

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[{ label: 'People' }, { label: 'Users' }]}
        title="Users"
        description="People your policies apply to, synced from your directory or added here."
      />

      {idp ? (
        <PageBar className={cn(!all.length && 'hidden')}
          left={<>
            <div className="relative w-60">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input type="search" value={params.get('q') ?? ''} onChange={(e) => set('q', e.target.value)} placeholder="Search name or email" aria-label="Search users" className="h-9 pl-9" />
            </div>
            <FilterSelect label="Department" value={get('department')} onChange={(v) => set('department', v)} options={personDepartments.map((d) => ({ value: d, label: d }))} />
            <FilterSelect label="Source" value={get('source')} onChange={(v) => set('source', v)} className="h-9 w-40" options={userSources.map((s) => ({ value: s, label: s }))} />
            {groupChip}
          </>}
        />
      ) : (
      <div className={cn('flex flex-wrap items-center gap-2', !all.length && 'hidden')}>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" value={params.get('q') ?? ''} onChange={(e) => set('q', e.target.value)} placeholder="Search name or email" aria-label="Search users" className="h-9 pl-9" />
        </div>
        <Select value={get('department')} onValueChange={(v) => set('department', v)}>
          <SelectTrigger className="h-9 w-44" aria-label="Department"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>Any department</SelectItem>
            {personDepartments.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={get('source')} onValueChange={(v) => set('source', v)}>
          <SelectTrigger className="h-9 w-40" aria-label="Source"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ANY}>Any source</SelectItem>
            {userSources.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
        {groupChip}
        <span className="ml-auto text-sm tabular-nums text-muted-foreground">{rows.length} users</span>
      </div>
      )}

      {rows.length ? (
        <PagerStack on={idp}>
        <Card className="gap-0 overflow-hidden py-0 idp:shadow-none">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/60 idp:bg-muted idp:hover:bg-muted">
                <TableHead>Name</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Devices</TableHead>
                <TableHead>Open incidents</TableHead>
                <TableHead>Groups</TableHead>
                <TableHead>Source</TableHead>
                <TableHead className="w-20 text-center">{idp ? <span className="sr-only">Open</span> : 'Open'}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((p) => {
                const open = openIncidentCount(p.name)
                const groups = p.groups.filter((g) => g !== 'All users')
                return (
                  <TableRow key={p.id} className="cursor-pointer" onClick={() => set('id', p.id)}>
                    <TableCell>
                      <p className="font-medium text-foreground">{p.name}</p>
                      <p className="text-xs text-muted-foreground">{p.email}</p>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{p.department}</TableCell>
                    <TableCell className="tabular-nums">{p.deviceIds.length}</TableCell>
                    <TableCell className="tabular-nums">
                      {open ? <span className="inline-flex items-center gap-1.5"><StatusDot className="bg-warning-500 idp:bg-gray-500" />{open}</span> : <span className="text-muted-foreground">0</span>}
                    </TableCell>
                    <TableCell className="max-w-56 truncate text-muted-foreground">{groups.length ? groups.join(', ') : '—'}</TableCell>
                    <TableCell><SourceLabel source={p.source} /></TableCell>
                    <TableCell className="text-center">
                      <Button variant="ghost" size="icon" aria-label={`Open ${p.name}`} onClick={(e) => { e.stopPropagation(); set('id', p.id) }}>
                        <ArrowRight className="size-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </Card>
        {idp && (
          <ListPager page={paging.page} pages={paging.pages} size={paging.size} total={rows.length}
            onPage={paging.setPage} onSize={(n) => { paging.setSize(n); paging.setPage(1) }} />
        )}
        </PagerStack>
      ) : !all.length ? (
        <EmptyState compact={idp} icon={UsersIcon} title="No users yet"
          description="Users appear here when you connect a directory such as Microsoft Entra ID. Policies that target people apply to them."
          action={<Button asChild><Link to="/people/directory">Connect a directory</Link></Button>} />
      ) : idp ? (
        <NoMatches noun="users" query={params.get('q') ?? ''} filtered={get('department') !== ANY || get('source') !== ANY || !!group} onClear={() => setParams({}, { replace: true })} />
      ) : (
        <EmptyState icon={Search} title="No users match"
          description="Try another name, department or source."
          action={<Button variant="outline" onClick={() => setParams({}, { replace: true })}>Clear filters</Button>} />
      )}

      <UserPanel person={all.find((p) => p.id === openId)} onClose={() => set('id', '')} />
    </div>
  )
}
