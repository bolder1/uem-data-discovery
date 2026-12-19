// UEM revamp → Incidents → Quarantine. Emails and files a policy held back
// instead of letting through. Release delivers the item; delete removes it for
// good behind a confirmation (DESIGN.md destructive confirmation). Matched values
// are never shown: only the classifier and how many matches there were.
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Archive, Clock, FileText, Mail, MoreHorizontal, Search, Send, ShieldCheck, Trash2 } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { AuditStamp, EmptyState, FilterSelect, NoMatches, PageBar, PageHeader, Pager, PagerStack, RowMenu, SummaryCard } from '@/components/common'
import { useIsIdp } from '@/lib/look'
import { resetKeyOf, usePaging } from '@/lib/paging'
import { cn } from '@/lib/utils'
import { useEmptyTenant } from '@/lib/designVariant'
import { formatDateTime } from '@/lib/format'
import { relTime } from '@/data/deviceActivity'
import { QUARANTINE_NOW, seedQuarantine, type QuarantineItem } from '@/data/quarantine'

const brandIcon = 'bg-brand/10 text-brand'
const ANY = 'any'
const ME = 'gautam'
const daysLeft = (q: QuarantineItem) => Math.max(0, Math.ceil((new Date(q.expiresAt).getTime() - QUARANTINE_NOW.getTime()) / 86_400_000))

export function Quarantine() {
  const newTenant = useEmptyTenant()
  const [seeded, setItems] = useState(seedQuarantine)
  const items = newTenant ? [] : seeded
  const [last, setLast] = useState<{ item: QuarantineItem; what: 'released' | 'deleted'; at: string }>()
  const [deleting, setDeleting] = useState<QuarantineItem>()
  const [confirming, setConfirming] = useState(false)
  const [params, setParams] = useSearchParams()
  const get = (k: string) => params.get(k) ?? ANY
  const set = (k: string, v: string) =>
    setParams((p) => { if (!v || v === ANY) p.delete(k); else p.set(k, v); return p }, { replace: true })

  const q = (params.get('q') ?? '').trim().toLowerCase()
  const policies = [...new Set(seedQuarantine.map((i) => i.policy))].sort()
  const rows = items
    .filter((i) =>
      (get('kind') === ANY || i.kind === get('kind')) &&
      (get('policy') === ANY || i.policy === get('policy')) &&
      (!q || `${i.item} ${i.user} ${i.destination} ${i.policy} ${i.classifier}`.toLowerCase().includes(q)))
    .sort((a, b) => b.heldAt.localeCompare(a.heldAt))

  const act = (item: QuarantineItem, what: 'released' | 'deleted') => {
    setItems((l) => l.filter((i) => i.id !== item.id))
    setLast({ item, what, at: new Date().toISOString() })
  }

  const expiringSoon = items.filter((i) => daysLeft(i) <= 7).length

  // IDP: a PageBar over a paged table with the shared row menu.
  const idp = useIsIdp()
  const query = (params.get('q') ?? '').trim()
  const filtered = params.has('kind') || params.has('policy')
  const paging = usePaging(rows.length, { resetKey: resetKeyOf(query, get('kind'), get('policy')) })
  const shown = idp ? rows.slice(paging.start ? paging.start - 1 : 0, paging.end) : rows

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[{ label: 'Incidents', to: '/incidents' }, { label: 'Quarantine' }]}
        title="Quarantine"
        description="Emails and files a policy held back. Release one to deliver it, or delete it. Held items are deleted automatically after 30 days."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Held now" value={newTenant ? '—' : items.length} hint={newTenant ? 'Nothing held yet' : 'Waiting for a decision'} icon={Archive} iconClass={brandIcon} />
        <SummaryCard label="Emails" value={newTenant ? '—' : items.filter((i) => i.kind === 'Email').length} hint="Outbound mail" icon={Mail} iconClass={brandIcon} />
        <SummaryCard label="Files" value={newTenant ? '—' : items.filter((i) => i.kind === 'File').length} hint="USB, uploads and transfers" icon={FileText} iconClass={brandIcon} />
        <SummaryCard label="Expiring this week" value={newTenant ? '—' : expiringSoon} hint="Deleted automatically" icon={Clock} iconClass={brandIcon} />
      </div>

      {last && (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-4 py-3 text-sm">
          <span>
            <span className="font-medium">{last.item.item}</span>{' '}
            {last.what === 'released'
              ? (last.item.kind === 'Email' ? `was released and sent to ${last.item.destination}.` : `was released to ${last.item.destination}.`)
              : 'was deleted permanently.'}
          </span>
          <AuditStamp at={last.at} by={ME} />
        </div>
      )}

      {idp ? (
        items.length > 0 && (
          <PageBar
            left={<>
              <div className="relative w-full sm:w-60">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input type="search" value={params.get('q') ?? ''} onChange={(e) => set('q', e.target.value)} placeholder="Search quarantine" aria-label="Search quarantine" className="h-9 pl-9" />
              </div>
              <FilterSelect label="Type" value={get('kind')} onChange={(v) => set('kind', v)} className="h-9 w-40"
                options={[{ value: 'Email', label: 'Emails' }, { value: 'File', label: 'Files' }]} />
              <FilterSelect label="Policy" value={get('policy')} onChange={(v) => set('policy', v)} className="h-9 w-60"
                options={policies.map((p) => ({ value: p, label: p }))} />
            </>}
          />
        )
      ) : (
        <div className={cn('flex flex-wrap items-center gap-2', !items.length && 'hidden')}>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input type="search" value={params.get('q') ?? ''} onChange={(e) => set('q', e.target.value)} placeholder="Search item, person or policy" aria-label="Search quarantine" className="h-9 pl-9" />
          </div>
          <Select value={get('kind')} onValueChange={(v) => set('kind', v)}>
            <SelectTrigger className="h-9 w-36" aria-label="Type"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>Emails and files</SelectItem>
              <SelectItem value="Email">Emails</SelectItem>
              <SelectItem value="File">Files</SelectItem>
            </SelectContent>
          </Select>
          <Select value={get('policy')} onValueChange={(v) => set('policy', v)}>
            <SelectTrigger className="h-9 w-60" aria-label="Policy"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>Any policy</SelectItem>
              {policies.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
            </SelectContent>
          </Select>
          <span className="ml-auto text-sm tabular-nums text-muted-foreground">{rows.length} held</span>
        </div>
      )}

      {rows.length ? (
        <PagerStack on={idp}>
        <Card className="gap-0 overflow-hidden py-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/60">
                <TableHead>Item</TableHead>
                <TableHead>Sender or user</TableHead>
                <TableHead>Policy</TableHead>
                <TableHead>Matched</TableHead>
                <TableHead>Held since</TableHead>
                <TableHead>Expires</TableHead>
                <TableHead className="w-16 text-center">{idp ? <span className="sr-only">Actions</span> : 'Actions'}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((i) => {
                const Icon = i.kind === 'Email' ? Mail : FileText
                const left = daysLeft(i)
                return (
                  <TableRow key={i.id}>
                    <TableCell className="max-w-96">
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"><Icon className="size-4" /></span>
                        <div className="min-w-0">
                          <p className="truncate font-medium">{i.item}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {i.kind === 'Email' ? 'To' : 'Going to'} {i.destination}
                            {i.incidentId && <> · <Link to={`/incidents?id=${i.incidentId}`} className="text-primary hover:underline">{i.incidentId}</Link></>}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{i.user}</TableCell>
                    <TableCell>
                      <Link to={`/policies?q=${encodeURIComponent(i.policy)}`} className="text-primary hover:underline">{i.policy}</Link>
                    </TableCell>
                    <TableCell>
                      <p>{i.classifier}</p>
                      <p className="text-xs tabular-nums text-muted-foreground">{i.matches.toLocaleString()} {i.matches === 1 ? 'match' : 'matches'} · values hidden</p>
                    </TableCell>
                    <TableCell className="tabular-nums text-muted-foreground" title={formatDateTime(i.heldAt)}>{relTime(i.heldAt)}</TableCell>
                    <TableCell className={cn('tabular-nums', left <= 7 ? 'text-foreground' : 'text-muted-foreground')} title={formatDateTime(i.expiresAt)}>
                      {left === 0 ? 'Today' : `In ${left} ${left === 1 ? 'day' : 'days'}`}
                    </TableCell>
                    <TableCell className="text-center">
                      {idp ? (
                        <RowMenu label={`Actions for ${i.item}`} items={[
                          { label: 'Release', onSelect: () => act(i, 'released') },
                          { label: 'Delete permanently', danger: true, onSelect: () => { setDeleting(i); setConfirming(true) } },
                        ]} />
                      ) : (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-8" aria-label={`Actions for ${i.item}`}><MoreHorizontal className="size-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => act(i, 'released')}><Send className="size-4" />Release</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem variant="destructive" onSelect={() => { setDeleting(i); setConfirming(true) }}><Trash2 className="size-4" />Delete permanently</DropdownMenuItem>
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
      ) : !items.length && newTenant ? (
        <EmptyState icon={Archive} title="Nothing in quarantine" compact={idp}
          description="When a policy is set to quarantine, held emails and files wait here for you to release or delete them."
          action={<Button asChild><Link to="/policies/new">Create policy</Link></Button>} />
      ) : !items.length ? (
        <EmptyState icon={ShieldCheck} title="Quarantine is empty" compact={idp}
          description="Every held item has been released or deleted. New items appear here when a policy holds one."
          action={<Button variant="outline" asChild><Link to="/incidents">View incidents</Link></Button>} />
      ) : idp ? (
        <NoMatches noun="held items" query={query} filtered={filtered} onClear={() => setParams({}, { replace: true })} />
      ) : (
        <EmptyState icon={Search} title="No held items match" description="Try another search, type or policy."
          action={<Button variant="outline" onClick={() => setParams({}, { replace: true })}>Clear filters</Button>} />
      )}

      {/* The item stays set while the dialog animates out, so the title never flashes empty. */}
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleting?.item}” permanently?</AlertDialogTitle>
            <AlertDialogDescription>
              It won't be delivered and can't be recovered. The incident and the audit entry stay.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => { if (deleting) act(deleting, 'deleted'); setConfirming(false) }}
            >
              Delete permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
