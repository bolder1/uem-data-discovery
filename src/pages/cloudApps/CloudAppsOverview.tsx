// UEM revamp → Cloud apps (the CASB side). Answers "which SaaS apps are people
// using, how risky are they, and which still need a decision from me?".
// Decisions (sanction / block) are made right in the row; blocking here is what
// the "Unsanctioned cloud uploads" policy enforces on devices.
import { Link, useSearchParams } from 'react-router-dom'
import { AppWindow, Ban, Check, CircleHelp, CloudUpload, MoreHorizontal, Plug, Search, ShieldAlert } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { AuditStamp, EmptyState, FilterSelect, FilterTabs, NoMatches, PageBar, PageHeader, Pager as ListPager, PagerStack, RowMenu, StatusDot, SummaryCard } from '@/components/common'
import { cn } from '@/lib/utils'
import { useEmptyTenant } from '@/lib/designVariant'
import { useIsIdp } from '@/lib/look'
import { resetKeyOf, usePaging } from '@/lib/paging'
import { connectors, decideApp, useCloudApps, type AppDecision, type AppRisk } from '@/data/cloudApps'

const brandIcon = 'bg-brand/10 text-brand'
const ANY = 'any'
const RISK_ORDER: Record<AppRisk, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 }
/** Under IDP only Critical stays red (an alert); the other levels are a grey scale and the word carries the level. */
const RISK_DOT: Record<AppRisk, string> = { Critical: 'bg-danger-600', High: 'bg-severity-high idp:bg-gray-500', Medium: 'bg-warning-400 idp:bg-gray-400', Low: 'bg-success-500 idp:bg-gray-300' }
const DECISION_DOT: Record<AppDecision, string> = { Sanctioned: 'bg-success-500 idp:bg-brand', 'Not reviewed': 'bg-gray-400', Blocked: 'bg-danger-600 idp:bg-foreground' }
const decisionTabs: (AppDecision | typeof ANY)[] = [ANY, 'Not reviewed', 'Sanctioned', 'Blocked']

const size = (mb: number) => (mb >= 1000 ? `${(mb / 1000).toFixed(1)} GB` : `${mb} MB`)

export function CloudAppsOverview() {
  const idp = useIsIdp()
  const newTenant = useEmptyTenant()
  const seen = useCloudApps()
  const apps = newTenant ? [] : seen
  const [params, setParams] = useSearchParams()
  const decision = params.get('decision') ?? ANY
  const category = params.get('category') ?? ANY
  const q = (params.get('q') ?? '').trim().toLowerCase()
  const set = (k: string, v: string) =>
    setParams((p) => { if (!v || v === ANY) p.delete(k); else p.set(k, v); return p }, { replace: true })

  const inUse = apps.filter((a) => a.decision !== 'Blocked')
  const unreviewed = apps.filter((a) => a.decision === 'Not reviewed')
  const riskyInUse = inUse.filter((a) => RISK_ORDER[a.risk] <= 1)
  const uploadedMb = apps.reduce((n, a) => n + a.uploadedMb, 0)
  const categories = [...new Set(apps.map((a) => a.category))].sort()
  const lastDecided = apps.filter((a) => a.decided).sort((a, b) => b.decided!.at.localeCompare(a.decided!.at))[0]

  // Riskiest first, then most people affected: the order an admin should decide in.
  const rows = apps
    .filter((a) => decision === ANY || a.decision === decision)
    .filter((a) => category === ANY || a.category === category)
    .filter((a) => !q || `${a.name} ${a.category}`.toLowerCase().includes(q))
    .sort((a, b) => RISK_ORDER[a.risk] - RISK_ORDER[b.risk] || b.users - a.users)

  // IDP pages the list at 25 and goes back to page 1 when what narrows it changes.
  const paging = usePaging(rows.length, { resetKey: resetKeyOf(decision, category, q) })
  const shown = idp ? rows.slice(paging.start ? paging.start - 1 : 0, paging.end) : rows
  const clearAll = () => setParams({}, { replace: true })

  const count = (d: string) => (d === ANY ? apps.length : apps.filter((a) => a.decision === d).length)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cloud apps"
        description="SaaS apps seen in traffic from your devices, how risky each is, and what you've decided about it."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Nothing seen yet: a dash, as on Home. "0" would read as "measured and clean". */}
        <SummaryCard label="Apps in use" value={newTenant ? '—' : inUse.length} hint={newTenant ? 'No traffic seen yet' : `${apps.length} discovered · last 30 days`} icon={AppWindow} iconClass={brandIcon} />
        <SummaryCard label="Waiting for a decision" value={newTenant ? '—' : unreviewed.length} hint="Not sanctioned or blocked yet" icon={CircleHelp} iconClass={brandIcon} />
        <SummaryCard label="High-risk apps in use" value={newTenant ? '—' : riskyInUse.length} hint={newTenant ? 'Rated as apps are seen' : `${riskyInUse.reduce((n, a) => n + a.users, 0)} people use them`} icon={ShieldAlert} iconClass={brandIcon} />
        <SummaryCard label="Uploaded to cloud apps" value={newTenant ? '—' : size(uploadedMb)} hint="Last 30 days, all apps" icon={CloudUpload} iconClass={brandIcon} />
      </div>

      <div className="grid items-start gap-6 2xl:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-4">
          {lastDecided && (
            <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-4 py-3 text-sm idp:rounded-lg idp:border-border-subtle">
              <span><span className="font-medium">{lastDecided.name}</span> is now {lastDecided.decision.toLowerCase()}.</span>
              <AuditStamp at={lastDecided.decided!.at} by={lastDecided.decided!.by} />
            </div>
          )}

          {idp ? (
            <PageBar className={cn(!apps.length && 'hidden')}
              left={<>
                <div className="relative w-60">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input type="search" value={params.get('q') ?? ''} onChange={(e) => set('q', e.target.value)} placeholder="Search apps" aria-label="Search apps" className="h-9 pl-9" />
                </div>
                <FilterTabs label="Decision" value={decision} onChange={(d) => set('decision', d)}
                  options={decisionTabs.map((d) => ({ value: d, label: d === ANY ? 'All' : d }))} />
                <FilterSelect label="Category" value={category} onChange={(v) => set('category', v)} options={categories.map((c) => ({ value: c, label: c }))} />
              </>}
            />
          ) : (
          <div className={cn('flex flex-wrap items-center gap-2', !apps.length && 'hidden')}>
            <div role="tablist" aria-label="Decision" className="inline-flex rounded-lg border bg-card p-0.5">
              {decisionTabs.map((d) => (
                <button key={d} role="tab" aria-selected={decision === d} onClick={() => set('decision', d)}
                  className={cn('rounded-md px-3 py-1.5 text-sm transition-colors', decision === d ? 'bg-brand/10 font-medium text-brand' : 'text-muted-foreground hover:text-foreground')}>
                  {d === ANY ? 'All' : d} <span className="tabular-nums">{count(d)}</span>
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-60">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input type="search" value={params.get('q') ?? ''} onChange={(e) => set('q', e.target.value)} placeholder="Search apps" aria-label="Search apps" className="h-9 pl-9" />
            </div>
            <Select value={category} onValueChange={(v) => set('category', v)}>
              <SelectTrigger className="h-9 w-44" aria-label="Category"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>Any category</SelectItem>
                {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          )}

          {rows.length ? (
            <PagerStack on={idp}>
            <Card className="overflow-hidden p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>App</TableHead>
                    <TableHead>Risk</TableHead>
                    <TableHead>People</TableHead>
                    <TableHead>Devices</TableHead>
                    <TableHead>Uploaded</TableHead>
                    <TableHead>Decision</TableHead>
                    <TableHead className="w-16 text-center">{idp ? <span className="sr-only">Actions</span> : 'Actions'}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shown.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell>
                        <p className="font-medium text-foreground">{a.name}</p>
                        <p className="whitespace-nowrap text-xs text-muted-foreground">{a.category}{a.connected ? ' · Connected' : ''}</p>
                      </TableCell>
                      <TableCell className="min-w-48 max-w-72 whitespace-normal">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium"><StatusDot className={RISK_DOT[a.risk]} />{a.risk}</span>
                        <p className="mt-0.5 text-xs text-muted-foreground">{a.riskWhy}</p>
                      </TableCell>
                      <TableCell className="tabular-nums">{a.users}</TableCell>
                      <TableCell className="tabular-nums">{a.devices}</TableCell>
                      <TableCell className="tabular-nums">{size(a.uploadedMb)}</TableCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium"><StatusDot className={DECISION_DOT[a.decision]} />{a.decision}</span>
                      </TableCell>
                      <TableCell className="text-center">
                        {idp ? (
                          <RowMenu label={`Decide on ${a.name}`} items={[
                            { label: 'Sanction', disabled: a.decision === 'Sanctioned', onSelect: () => decideApp(a.id, 'Sanctioned') },
                            { label: 'Mark not reviewed', disabled: a.decision === 'Not reviewed', onSelect: () => decideApp(a.id, 'Not reviewed') },
                            { label: 'Block uploads', danger: true, disabled: a.decision === 'Blocked', onSelect: () => decideApp(a.id, 'Blocked') },
                          ]} />
                        ) : (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="size-8" aria-label={`Decide on ${a.name}`}><MoreHorizontal className="size-4" /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem disabled={a.decision === 'Sanctioned'} onSelect={() => decideApp(a.id, 'Sanctioned')}><Check className="size-4" />Sanction</DropdownMenuItem>
                            <DropdownMenuItem disabled={a.decision === 'Blocked'} onSelect={() => decideApp(a.id, 'Blocked')}><Ban className="size-4" />Block uploads</DropdownMenuItem>
                            <DropdownMenuItem disabled={a.decision === 'Not reviewed'} onSelect={() => decideApp(a.id, 'Not reviewed')}><CircleHelp className="size-4" />Mark not reviewed</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                        )}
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
          ) : (
            !apps.length ? (
              <EmptyState compact={idp} icon={AppWindow} title="No cloud apps seen yet"
                description="Apps appear when devices with the miniOrange agent send traffic, or when you connect an app like Microsoft 365."
                action={<Button asChild variant="outline"><Link to="/devices">Enroll devices</Link></Button>} />
            ) : decision === 'Not reviewed' && !q && category === ANY ? (
              <EmptyState compact={idp} icon={Check} title="Every app has a decision"
                description="New apps show up here when they are first seen in traffic." />
            ) : idp ? (
              <NoMatches noun="apps" query={q} filtered={decision !== ANY || category !== ANY} onClear={clearAll} />
            ) : (
              <EmptyState icon={Search} title="No apps match" description="Try another search or category."
                action={<Button variant="outline" onClick={() => setParams({}, { replace: true })}>Clear filters</Button>} />
            )
          )}
        </div>

        <Card className="gap-4 p-5">
          <div>
            <h2 className="text-sm font-semibold">Connected apps</h2>
            <p className="mt-1 text-xs text-muted-foreground">Connect an app over its API to scan files already stored in it, not just traffic.</p>
          </div>
          <ul className="space-y-3">
            {connectors.map((s) => ({ ...s, connected: s.connected && !newTenant })).map((c) => (
              <li key={c.name} className="flex items-start gap-3">
                <span className={cn('mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg', c.connected ? brandIcon : 'bg-muted text-muted-foreground')}><Plug className="size-4" /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{c.name}</p>
                  <p className="text-xs text-muted-foreground">{c.detail}</p>
                </div>
                {c.connected
                  ? <span className="inline-flex items-center gap-1.5 text-xs font-medium"><StatusDot className="bg-success-500 idp:bg-brand" />Connected</span>
                  : <Button variant="outline" size="sm" disabled>Connect</Button>}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  )
}
