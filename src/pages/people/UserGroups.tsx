// UEM revamp → People → User groups. The groups people-targeted policies are
// assigned to (cloud uploads, outbound email…), where each comes from, and which
// policies use it. "Used by" is read live from All policies, so a policy made in
// the create flow for Finance shows up here straight away.
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Search, UsersRound } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { EmptyState, NoMatches, PageBar, PageHeader, Pager as ListPager, PagerStack, StatusDot } from '@/components/common'
import { cn } from '@/lib/utils'
import { useEmptyTenant } from '@/lib/designVariant'
import { useIsIdp } from '@/lib/look'
import { resetKeyOf, usePaging } from '@/lib/paging'
import { useAllPolicies } from '@/lib/allPolicies'
import { peopleGroups } from '@/data/people'

const SOURCE_META = {
  Directory: { dot: 'bg-brand-500', label: 'Synced from Entra ID' },
  Local: { dot: 'bg-gray-400', label: 'Local' },
} as const

export function UserGroups() {
  const newTenant = useEmptyTenant()
  const idp = useIsIdp()
  const groups = newTenant ? [] : peopleGroups
  const policies = useAllPolicies()
  const [params, setParams] = useSearchParams()
  const q = (params.get('q') ?? '').trim().toLowerCase()
  const setQ = (v: string) => setParams((p) => { if (v) p.set('q', v); else p.delete('q'); return p }, { replace: true })

  const rows = groups.filter((g) => !q || `${g.name} ${g.description}`.toLowerCase().includes(q))
  const usedBy = (name: string) => policies.filter((p) => p.assignedTo.includes(name))
  // IDP pages at 25 like every list, back to page 1 on a new search.
  const paging = usePaging(rows.length, { resetKey: resetKeyOf(q) })
  const shown = idp ? rows.slice(paging.start ? paging.start - 1 : 0, paging.end) : rows

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[{ label: 'People' }, { label: 'User groups' }]}
        title="User groups"
        description="Groups of people that policies are assigned to. Synced groups follow your directory."
      />

      {idp ? (
        <PageBar className={cn(!groups.length && 'hidden')} left={
          <div className="relative w-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input type="search" value={params.get('q') ?? ''} onChange={(e) => setQ(e.target.value)} placeholder="Search groups" aria-label="Search groups" className="h-9 pl-9" />
          </div>
        } />
      ) : (
      <div className={cn('flex flex-wrap items-center gap-2', !groups.length && 'hidden')}>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" value={params.get('q') ?? ''} onChange={(e) => setQ(e.target.value)} placeholder="Search groups" aria-label="Search groups" className="h-9 pl-9" />
        </div>
        <span className="ml-auto text-sm tabular-nums text-muted-foreground">{rows.length} groups</span>
      </div>
      )}

      {rows.length ? (
        <PagerStack on={idp}>
        <Card className="gap-0 overflow-hidden py-0 idp:shadow-none">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/60 idp:bg-muted idp:hover:bg-muted">
                <TableHead>Name</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Members</TableHead>
                <TableHead>Used by</TableHead>
                <TableHead className="w-20 text-center">{idp ? <span className="sr-only">Open</span> : 'Open'}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((g) => {
                const used = usedBy(g.name)
                const s = SOURCE_META[g.source]
                const membersTo = g.name === 'All users' ? '/people/users' : `/people/users?group=${encodeURIComponent(g.name)}`
                return (
                  <TableRow key={g.id}>
                    <TableCell>
                      <p className="font-medium text-foreground">{g.name}</p>
                      <p className="text-xs text-muted-foreground">{g.description}</p>
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium"><StatusDot className={s.dot} />{s.label}</span>
                    </TableCell>
                    <TableCell className="tabular-nums">{g.members.length}</TableCell>
                    <TableCell className="max-w-80 whitespace-normal">
                      {used.length ? (
                        <div className="flex flex-wrap gap-x-3 gap-y-1">
                          {used.map((p) => (
                            <Link key={p.id} to={`/policies?q=${encodeURIComponent(p.name)}`} className="text-sm text-primary hover:underline">{p.name}</Link>
                          ))}
                        </div>
                      ) : <span className="text-muted-foreground">Not used by any policy</span>}
                    </TableCell>
                    <TableCell className="text-center">
                      <Button variant="ghost" size="icon" asChild>
                        <Link to={membersTo} aria-label={`See members of ${g.name}`}><ArrowRight className="size-4" /></Link>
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
      ) : !groups.length ? (
        <EmptyState compact={idp} icon={UsersRound} title="No user groups yet"
          description="Groups sync from your directory, along with the people in them. Assign policies to a group instead of one person at a time."
          action={<Button asChild><Link to="/people/directory">Connect a directory</Link></Button>} />
      ) : idp ? (
        <NoMatches noun="groups" query={params.get('q') ?? ''} onClear={() => setParams({}, { replace: true })} />
      ) : (
        <EmptyState icon={Search} title="No groups match"
          description="Try another name."
          action={<Button variant="outline" onClick={() => setParams({}, { replace: true })}>Clear search</Button>} />
      )}
    </div>
  )
}
