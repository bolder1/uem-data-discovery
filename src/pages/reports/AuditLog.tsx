// UEM revamp → Reports → Audit log. Every admin action, newest first. Read-only:
// the only row action opens a read-only panel with the values before and after.
// Sensitive values (secrets, matched content) are never shown, only that they changed.
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, History, Lock, Search } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { EmptyState, NoMatches, PageBar, PageHeader, Pager as ListPager, PagerStack } from '@/components/common'
import { cn } from '@/lib/utils'
import { useEmptyTenant } from '@/lib/designVariant'
import { useIsIdp } from '@/lib/look'
import { resetKeyOf, usePaging } from '@/lib/paging'
import { formatDateTime } from '@/lib/format'
import { AUDIT_NOW, auditAdmins, auditLog, auditSources, type AuditEntry } from '@/data/auditLog'

const ANY = 'any'
const ranges = [
  { value: '24h', label: 'Last 24 hours', hours: 24 },
  { value: '7d', label: 'Last 7 days', hours: 24 * 7 },
  { value: '30d', label: 'Last 30 days', hours: 24 * 30 },
  { value: ANY, label: 'All time', hours: Infinity },
]
const DEFAULT_RANGE = '30d'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[7rem_1fr] gap-3 py-2 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-foreground">{children}</dd>
    </div>
  )
}

const hidden = <span className="inline-flex items-center gap-1 text-muted-foreground"><Lock className="size-3" />Hidden</span>

function EntryPanel({ entry, onClose }: { entry?: AuditEntry; onClose: () => void }) {
  const e = entry
  return (
    <Sheet open={!!e} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full gap-0 sm:max-w-lg">
        {e && (
          <>
            <SheetHeader className="border-b">
              <p className="font-mono text-xs text-muted-foreground">{e.id}</p>
              <SheetTitle className="text-lg">{e.action}</SheetTitle>
              <SheetDescription>{e.target}</SheetDescription>
            </SheetHeader>
            <div className="flex-1 space-y-6 overflow-y-auto px-4 py-2">
              <dl className="divide-y">
                <Field label="When"><span className="tabular-nums">{formatDateTime(e.at)}</span></Field>
                <Field label="Who">{e.who}</Field>
                <Field label="Source">{e.source}</Field>
                <Field label="IP address"><span className="font-mono text-xs">{e.ip}</span></Field>
              </dl>
              {e.changes?.length ? (
                <section className="space-y-2">
                  <h3 className="text-sm font-semibold">What changed</h3>
                  <div className="overflow-hidden rounded-lg border idp:border-border-subtle">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/60 idp:bg-muted idp:hover:bg-muted">
                          <TableHead>Field</TableHead>
                          <TableHead>Before</TableHead>
                          <TableHead>After</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {e.changes.map((c) => (
                          <TableRow key={c.field}>
                            <TableCell className="font-medium">{c.field}</TableCell>
                            <TableCell className="whitespace-normal text-muted-foreground">{c.sensitive ? hidden : c.before ?? '—'}</TableCell>
                            <TableCell className="whitespace-normal">{c.sensitive ? hidden : c.after ?? '—'}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                  {e.changes.some((c) => c.sensitive) && (
                    <p className="text-xs text-muted-foreground">Secrets and matched content are never stored in the log. Only the fact that they changed is recorded.</p>
                  )}
                </section>
              ) : null}
              <p className="text-xs text-muted-foreground">Audit entries can't be edited or deleted.</p>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

export function AuditLog() {
  const newTenant = useEmptyTenant()
  const idp = useIsIdp()
  const entries = newTenant ? [] : auditLog
  const [params, setParams] = useSearchParams()
  const get = (k: string, fallback = ANY) => params.get(k) ?? fallback
  const set = (k: string, v: string, fallback = ANY) =>
    setParams((p) => { if (!v || v === fallback) p.delete(k); else p.set(k, v); return p }, { replace: true })

  const range = get('range', DEFAULT_RANGE)
  const hours = ranges.find((r) => r.value === range)?.hours ?? Infinity
  const q = get('q', '').trim().toLowerCase()
  const rows = entries
    .filter((e) =>
      (get('who') === ANY || e.who === get('who')) &&
      (get('source') === ANY || e.source === get('source')) &&
      (AUDIT_NOW.getTime() - new Date(e.at).getTime()) / 3_600_000 <= hours &&
      (!q || `${e.action} ${e.target} ${e.who} ${e.source} ${e.ip} ${e.id}`.toLowerCase().includes(q)))
    .sort((a, b) => b.at.localeCompare(a.at))

  const open = entries.find((e) => e.id === params.get('id'))
  // IDP pages at 25 and goes back to page 1 when what narrows the list changes; opening an entry (?id=) is not one of those.
  const paging = usePaging(rows.length, { resetKey: resetKeyOf(q, get('who'), get('source'), range) })
  const shown = idp ? rows.slice(paging.start ? paging.start - 1 : 0, paging.end) : rows

  const filters = (
    <>
      <Select value={get('who')} onValueChange={(v) => set('who', v)}>
        <SelectTrigger className="h-9 w-36" aria-label="Who"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>Anyone</SelectItem>
          {auditAdmins.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
        </SelectContent>
      </Select>
      <Select value={get('source')} onValueChange={(v) => set('source', v)}>
        <SelectTrigger className="h-9 w-40" aria-label="Source"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>Any source</SelectItem>
          {auditSources.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
        </SelectContent>
      </Select>
      <Select value={range} onValueChange={(v) => set('range', v, DEFAULT_RANGE)}>
        <SelectTrigger className="h-9 w-40" aria-label="Date range"><SelectValue /></SelectTrigger>
        <SelectContent>
          {ranges.map((r) => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
        </SelectContent>
      </Select>
    </>
  )

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[{ label: 'Reports', to: '/reports' }, { label: 'Audit log' }]}
        title="Audit log"
        description="Every change an admin made, who made it and from where. Entries can't be edited or deleted."
      />

      {idp ? (
        // The three filters keep their own words (Anyone, All time); their markup is FilterSelect's.
        <PageBar className={cn(!entries.length && 'hidden')}
          left={<>
            <div className="relative w-60">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input type="search" value={get('q', '')} onChange={(e) => set('q', e.target.value, '')} placeholder="Search action, target or IP" aria-label="Search audit log" className="h-9 pl-9" />
            </div>
            {filters}
          </>}
        />
      ) : (
      <div className={cn('flex flex-wrap items-center gap-2', !entries.length && 'hidden')}>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" value={get('q', '')} onChange={(e) => set('q', e.target.value, '')} placeholder="Search action, target or IP" aria-label="Search audit log" className="h-9 pl-9" />
        </div>
        {filters}
        <span className="ml-auto text-sm tabular-nums text-muted-foreground">{rows.length} entries</span>
      </div>
      )}

      {rows.length ? (
        <PagerStack on={idp}>
        <Card className="gap-0 overflow-hidden py-0 idp:shadow-none">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/60 idp:bg-muted idp:hover:bg-muted">
                <TableHead>When</TableHead>
                <TableHead>Who</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>IP address</TableHead>
                <TableHead className="w-16 text-center">{idp ? <span className="sr-only">Details</span> : 'Details'}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((e) => (
                <TableRow key={e.id} className="cursor-pointer" onClick={() => set('id', e.id, '')}>
                  <TableCell className="tabular-nums text-muted-foreground">{formatDateTime(e.at)}</TableCell>
                  <TableCell>{e.who}</TableCell>
                  <TableCell className="font-medium">{e.action}</TableCell>
                  <TableCell className="max-w-80 truncate text-muted-foreground">{e.target}</TableCell>
                  <TableCell className="text-muted-foreground">{e.source}</TableCell>
                  <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">{e.ip}</TableCell>
                  <TableCell className="text-center">
                    <Button variant="ghost" size="icon" aria-label={`Open ${e.id}`} onClick={(ev) => { ev.stopPropagation(); set('id', e.id, '') }}>
                      <ArrowRight className="size-4" />
                    </Button>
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
      ) : !entries.length ? (
        <EmptyState compact={idp} icon={History} title="No admin actions yet"
          description="Each change to a policy, device, app or setting is recorded here with who made it and from where."
          action={<Button asChild><Link to="/policies/new">Create policy</Link></Button>} />
      ) : idp ? (
        <NoMatches noun="entries" query={get('q', '')} filtered={get('who') !== ANY || get('source') !== ANY || range !== DEFAULT_RANGE} onClear={() => setParams({}, { replace: true })} />
      ) : (
        <EmptyState icon={Search} title="No entries match" description="Try another person, source or a longer date range."
          action={<Button variant="outline" onClick={() => setParams({}, { replace: true })}>Clear filters</Button>} />
      )}

      <EntryPanel entry={open} onClose={() => set('id', '', '')} />
    </div>
  )
}
