// UEM revamp → Reports. The built-in reports, grouped by the part of the product
// they describe. A card opens the report or schedules it; search lives in the URL.
import { Link, useSearchParams } from 'react-router-dom'
import { CalendarClock, FileBarChart, Search } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { EmptyState, NoMatches, PageBar, PageHeader } from '@/components/common'
import { useEmptyTenant } from '@/lib/designVariant'
import { useIsIdp } from '@/lib/look'
import { formatDateTime } from '@/lib/format'
import { reportAreas, reports } from '@/data/reports'

export function ReportLibrary() {
  const newTenant = useEmptyTenant()
  const idp = useIsIdp()
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const q = query.trim().toLowerCase()
  const setQuery = (v: string) =>
    setParams((p) => { if (v) p.set('q', v); else p.delete('q'); return p }, { replace: true })

  const groups = reportAreas
    .map((area) => ({ area, items: reports.filter((r) => r.area === area && (!q || `${r.name} ${r.description} ${r.area}`.toLowerCase().includes(q))) }))
    .filter((g) => g.items.length)

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[{ label: 'Reports' }]}
        title="Reports"
        description="Ready-made reports across devices, data, incidents and cloud apps. Open one now or have it sent on a schedule."
        actions={
          <>
            <Button variant="outline" asChild><Link to="/reports/audit">Audit log</Link></Button>
            <Button variant="outline" asChild><Link to="/reports/scheduled"><CalendarClock className="size-4" />Scheduled reports</Link></Button>
          </>
        }
      />

      {idp ? (
        <PageBar left={
          <div className="relative w-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search reports" aria-label="Search reports" className="h-9 pl-9" />
          </div>
        } />
      ) : (
      <div className="relative w-full sm:w-80">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search reports" aria-label="Search reports" className="h-9 pl-9" />
      </div>
      )}

      {groups.length ? (
        groups.map((g) => (
          <section key={g.area} className="space-y-3">
            <h2 className="text-sm font-semibold text-foreground">{g.area}</h2>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {g.items.map((r) => (
                <Card key={r.id} className="flex flex-col gap-0 p-5 idp:shadow-none">
                  <div className="flex items-start gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand idp:bg-muted idp:text-foreground"><FileBarChart className="size-4" /></span>
                    <div className="min-w-0">
                      <p className="font-medium text-foreground">{r.name}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{r.description}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-4 idp:border-border-subtle">
                    <p className="mr-auto text-xs text-muted-foreground">
                      {newTenant ? 'Not run yet' : <>Last run <span className="tabular-nums">{formatDateTime(r.lastRun)}</span></>}
                    </p>
                    <Button variant="ghost" size="sm" asChild><Link to={`/reports/scheduled/new?report=${r.id}`}>Schedule</Link></Button>
                    <Button variant="outline" size="sm" asChild><Link to={`/reports/${r.id}`}>Open</Link></Button>
                  </div>
                </Card>
              ))}
            </div>
          </section>
        ))
      ) : idp ? (
        <NoMatches noun="reports" query={query} onClear={() => setQuery('')} />
      ) : (
        <EmptyState icon={Search} title="No reports match" description={`Nothing matches “${query}”. Try a broader word, like devices or uploads.`}
          action={<Button variant="outline" onClick={() => setQuery('')}>Clear search</Button>} />
      )}
    </div>
  )
}
