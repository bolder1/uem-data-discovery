// UEM revamp → Incidents → Event explorer. The raw events behind incidents, across
// devices, DLP, cloud apps and email. Free-text search plus field:value terms
// (source:, type:, user:, device:); source and time range live in the URL. An
// event that became an incident links to it.
import { Link, useSearchParams } from 'react-router-dom'
import { Activity, Search } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { EmptyState, FilterSelect, NoMatches, PageBar, PageHeader, Pager, PagerStack } from '@/components/common'
import { useIsIdp } from '@/lib/look'
import { resetKeyOf, usePaging } from '@/lib/paging'
import { cn } from '@/lib/utils'
import { useEmptyTenant } from '@/lib/designVariant'
import { EVENTS_NOW, eventSources, seedEvents, type RawEvent } from '@/data/events'

const ANY = 'any'
const ranges = [
  { value: '1h', label: 'Last hour', hours: 1, buckets: 12 },
  { value: '6h', label: 'Last 6 hours', hours: 6, buckets: 12 },
  { value: '24h', label: 'Last 24 hours', hours: 24, buckets: 24 },
]
const DEFAULT_RANGE = '24h'

const timeFmt = new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
const hourFmt = new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })

/** "source:dlp user:meera usb" → field terms + free words. */
function parse(query: string) {
  const fields: Record<string, string> = {}
  const words: string[] = []
  for (const token of query.trim().toLowerCase().split(/\s+/).filter(Boolean)) {
    const m = token.match(/^(source|type|user|device):(.+)$/)
    if (m) fields[m[1]] = m[2]
    else words.push(token)
  }
  return { fields, words }
}

function matches(e: RawEvent, { fields, words }: ReturnType<typeof parse>) {
  const has = (v: string | undefined, want?: string) => !want || (v ?? '').toLowerCase().includes(want)
  if (!has(e.source, fields.source) || !has(e.type, fields.type) || !has(e.user, fields.user) || !has(e.deviceName, fields.device)) return false
  const text = `${e.id} ${e.source} ${e.type} ${e.user ?? ''} ${e.deviceName ?? ''} ${e.detail} ${e.incidentId ?? ''}`.toLowerCase()
  return words.every((w) => text.includes(w))
}

export function EventExplorer() {
  const newTenant = useEmptyTenant()
  const events = newTenant ? [] : seedEvents
  const [params, setParams] = useSearchParams()
  const get = (k: string, fallback = ANY) => params.get(k) ?? fallback
  const set = (k: string, v: string, fallback = ANY) =>
    setParams((p) => { if (!v || v === fallback) p.delete(k); else p.set(k, v); return p }, { replace: true })

  const query = get('q', '')
  const source = get('source')
  const range = ranges.find((r) => r.value === get('range', DEFAULT_RANGE)) ?? ranges[2]
  const since = EVENTS_NOW.getTime() - range.hours * 3_600_000
  const parsed = parse(query)

  const rows = events
    .filter((e) => new Date(e.at).getTime() >= since && (source === ANY || e.source === source) && matches(e, parsed))
    .sort((a, b) => b.at.localeCompare(a.at))

  // Histogram over the selected range, of the events the table shows.
  const span = (range.hours * 3_600_000) / range.buckets
  const counts = Array.from({ length: range.buckets }, (_, i) => {
    const from = since + i * span
    return { from, n: rows.filter((e) => { const t = new Date(e.at).getTime(); return t >= from && t < from + span }).length }
  })
  const max = Math.max(1, ...counts.map((c) => c.n))
  const linked = rows.filter((e) => e.incidentId).length

  // IDP: a PageBar over the histogram, and a table paged at 25 rows.
  const idp = useIsIdp()
  const filtered = source !== ANY || params.has('range')
  const paging = usePaging(rows.length, { resetKey: resetKeyOf(query.trim(), source, range.value) })
  const shown = idp ? rows.slice(paging.start ? paging.start - 1 : 0, paging.end) : rows
  const hint = (
    <p className="text-xs text-muted-foreground">Narrow with <span className="font-mono">source:</span>, <span className="font-mono">type:</span>, <span className="font-mono">user:</span> or <span className="font-mono">device:</span>. Matched content is never stored in events.</p>
  )

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[{ label: 'Incidents', to: '/incidents' }, { label: 'Event explorer' }]}
        title="Event explorer"
        description="Search the raw events from devices, DLP, cloud apps and email. Most are routine; the ones that became incidents link to them."
      />

      {idp ? (
        events.length > 0 && (
          <div className="space-y-2">
            <PageBar
              left={<>
                <div className="relative w-full sm:w-96">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input type="search" value={query} onChange={(e) => set('q', e.target.value, '')} placeholder="Search events, e.g. usb or user:rohit type:cloud.upload" aria-label="Search events" className="h-9 pl-9 font-mono text-sm" />
                </div>
                <FilterSelect label="Source" value={source} onChange={(v) => set('source', v)} className="h-9 w-40"
                  options={eventSources.map((s) => ({ value: s, label: s }))} />
                <Select value={range.value} onValueChange={(v) => set('range', v, DEFAULT_RANGE)}>
                  <SelectTrigger className="h-9 w-40" aria-label="Time range"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ranges.map((r) => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </>}
            />
            {hint}
          </div>
        )
      ) : (
      <div className={cn('space-y-2', !events.length && 'hidden')}>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:max-w-xl sm:flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input type="search" value={query} onChange={(e) => set('q', e.target.value, '')} placeholder="Search events, e.g. usb or user:rohit type:cloud.upload" aria-label="Search events" className="h-9 pl-9 font-mono text-sm" />
          </div>
          <Select value={source} onValueChange={(v) => set('source', v)}>
            <SelectTrigger className="h-9 w-36" aria-label="Source"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>Any source</SelectItem>
              {eventSources.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={range.value} onValueChange={(v) => set('range', v, DEFAULT_RANGE)}>
            <SelectTrigger className="h-9 w-40" aria-label="Time range"><SelectValue /></SelectTrigger>
            <SelectContent>
              {ranges.map((r) => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        {hint}
      </div>
      )}

      {events.length > 0 && (
        <Card className="gap-0 p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold">Events over time</h2>
            <span className="text-sm tabular-nums text-muted-foreground">{rows.length} events · {linked} became incidents</span>
          </div>
          <div className="mt-4 flex h-24 items-end gap-1" role="img" aria-label={`Events per ${range.hours === 24 ? 'hour' : `${span / 60_000} minutes`}`}>
            {counts.map((c) => (
              <div key={c.from} className="flex h-full flex-1 flex-col justify-end" title={`${hourFmt.format(new Date(c.from))} · ${c.n} events`}>
                <div className={cn('rounded-sm', c.n ? 'bg-brand/70' : 'bg-muted')} style={{ height: c.n ? `${Math.max(6, (c.n / max) * 100)}%` : '2px' }} />
              </div>
            ))}
          </div>
          <div className="mt-1.5 flex justify-between text-xs tabular-nums text-muted-foreground">
            <span>{hourFmt.format(new Date(since))}</span>
            <span>{hourFmt.format(new Date(since + (range.hours * 3_600_000) / 2))}</span>
            <span>Now</span>
          </div>
        </Card>
      )}

      {rows.length ? (
        <PagerStack on={idp}>
        <Card className="gap-0 overflow-hidden py-0">
          <Table className="text-[13px]">
            <TableHeader>
              <TableRow className="bg-muted/60">
                <TableHead>Time</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Event type</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Device</TableHead>
                <TableHead>Detail</TableHead>
                <TableHead>Incident</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((e) => (
                <TableRow key={e.id} className={e.incidentId ? 'bg-brand/5' : undefined}>
                  <TableCell className="py-1.5 font-mono text-xs tabular-nums text-muted-foreground">{timeFmt.format(new Date(e.at))}</TableCell>
                  <TableCell className="py-1.5">{e.source}</TableCell>
                  <TableCell className="py-1.5 font-mono text-xs">{e.type}</TableCell>
                  <TableCell className="py-1.5 text-muted-foreground">{e.user ?? '—'}</TableCell>
                  <TableCell className="py-1.5">
                    {e.deviceId ? <Link to={`/devices/${e.deviceId}`} className="text-muted-foreground hover:text-foreground hover:underline">{e.deviceName}</Link> : <span className="text-muted-foreground">—</span>}
                  </TableCell>
                  <TableCell className="max-w-96 truncate py-1.5">{e.detail}</TableCell>
                  <TableCell className="py-1.5">
                    {e.incidentId
                      ? <Link to={`/incidents?id=${e.incidentId}`} className="font-mono text-xs text-primary hover:underline">{e.incidentId}</Link>
                      : <span className="text-muted-foreground">—</span>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
        {idp && (
          <Pager page={paging.page} pages={paging.pages} size={paging.size} total={rows.length}
            onPage={paging.setPage} onSize={(n) => { paging.setSize(n); paging.setPage(1) }} />
        )}
        </PagerStack>
      ) : !events.length ? (
        <EmptyState icon={Activity} title="No events yet" compact={idp}
          description="Events stream in once devices are enrolled with the miniOrange agent or a cloud app is connected."
          action={<Button asChild><Link to="/devices">Enroll devices</Link></Button>} />
      ) : idp ? (
        <NoMatches noun="events" query={query} filtered={filtered} onClear={() => setParams({}, { replace: true })} />
      ) : (
        <EmptyState icon={Search} title="No events match" description="Try fewer search terms, another source or a longer time range."
          action={<Button variant="outline" onClick={() => setParams({}, { replace: true })}>Clear filters</Button>} />
      )}
    </div>
  )
}
