import { useState } from 'react'
import { Link, useNavigate } from '@/lib/router'
import { Play, Radar, CheckCircle2, FileSearch, Database } from 'lucide-react'
import { useDataDiscovery } from '@/store/DataDiscoveryContext'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  PageHeader,
  SummaryCard,
  EmptyState,
  ScanStatusBadge,
  ProviderIcon,
  Pager as ListPager,
  PagerStack,
} from '@/components/common'
import { useIsIdp } from '@/lib/look'
import { resetKeyOf, usePaging } from '@/lib/paging'
import { providerById } from '@/data'
import { formatDateTime, formatDuration } from '@/lib/format'
import { ListToggle, ScanCards, type ListView } from '@/components/v2/cards'

export function ScanJobs() {
  const { scans, policies, configurations, runScan } = useDataDiscovery()
  const navigate = useNavigate()
  const [recentId, setRecentId] = useState<string | null>(null)
  const [view, setView] = useState<ListView>('table')
  const idp = useIsIdp()
  // IDP pages at 25. A new run is prepended, and its count change returns the list to page 1, so the new row shows.
  const paging = usePaging(scans.length, { resetKey: resetKeyOf(String(scans.length)) })
  const shown = idp ? scans.slice(paging.start ? paging.start - 1 : 0, paging.end) : scans

  const completed = scans.filter((s) => s.status === 'completed').length
  const objects = scans.reduce((n, s) => n + s.objectsScanned, 0)
  const sensitive = scans.reduce((n, s) => n + s.sensitiveFound, 0)
  const enabledPolicies = policies.filter((p) => p.status)

  const handleRun = (policyId: string) => {
    const job = runScan(policyId)
    if (job) {
      setRecentId(job.id)
      setTimeout(() => {
        setRecentId((current) => (current === job.id ? null : current))
      }, 2500)
    }
  }

  const runAction = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button>
          <Play className="size-4" />
          Run scan
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel>Run an enabled policy</DropdownMenuLabel>
        {enabledPolicies.length ? (
          enabledPolicies.map((p) => (
            <DropdownMenuItem key={p.id} onClick={() => handleRun(p.id)}>
              <Radar className="size-4" />
              {p.name}
            </DropdownMenuItem>
          ))
        ) : (
          <DropdownMenuItem asChild>
            <Link to="/data-discovery/policies/new">Create a policy first</Link>
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[
          { label: 'Data Discovery', to: '/data-discovery' },
          { label: 'Scan Jobs' },
        ]}
        title="Scan Jobs"
        description="Every policy run, with what it scanned and what it found."
        actions={
          <div className="flex items-center gap-2">
            {scans.length > 0 && <ListToggle value={view} onChange={setView} />}
            {runAction}
          </div>
        }
      />

      {scans.length === 0 ? (
        <EmptyState
          compact={idp}
          icon={Radar}
          title="No scans have run yet"
          description="Run an enabled policy to scan its targets and surface sensitive data."
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryCard
              label="Total scans"
              value={scans.length}
              icon={Radar}
              iconClass="bg-brand/10 text-brand"
            />
            <SummaryCard
              label="Completed"
              value={completed}
              icon={CheckCircle2}
              iconClass="bg-brand/10 text-brand"
            />
            <SummaryCard
              label="Objects scanned"
              value={objects.toLocaleString()}
              icon={Database}
              iconClass="bg-brand/10 text-brand"
            />
            <SummaryCard
              label="Sensitive found"
              value={sensitive.toLocaleString()}
              icon={FileSearch}
              iconClass="bg-brand/10 text-brand"
            />
          </div>

          <PagerStack on={idp}>
          {view === 'cards' ? (
            <ScanCards scans={shown} />
          ) : (
          <Card className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-secondary/40 hover:bg-secondary/40 idp:bg-muted idp:hover:bg-muted">
                  <TableHead>Policy</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>Scope</TableHead>
                  <TableHead>Started</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Objects</TableHead>
                  <TableHead>Sensitive</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shown.map((s) => {
                  const policy = policies.find((p) => p.id === s.policyId)
                  const cfg = configurations.find(
                    (c) => c.id === s.configurationId,
                  )
                  const provider = cfg && providerById(cfg.providerId)
                  return (
                    <TableRow
                      key={s.id}
                      onClick={() =>
                        navigate(
                          `/data-discovery/results?source=${s.configurationId}&scan=${s.id}`,
                        )
                      }
                      className={
                        s.id === recentId
                          ? 'cursor-pointer ring-2 ring-brand ring-inset hover:bg-accent/40'
                          : 'cursor-pointer hover:bg-accent/40'
                      }
                    >
                      <TableCell className="font-medium text-foreground">
                        {policy?.name ?? 'Deleted policy'}
                      </TableCell>
                      <TableCell>
                        {cfg && provider ? (
                          <div className="flex items-center gap-2">
                            <ProviderIcon providerId={provider.id} size="sm" />
                            <span className="text-sm">{cfg.name}</span>
                          </div>
                        ) : (
                          '—'
                        )}
                      </TableCell>
                      <TableCell className="tabular-nums text-muted-foreground">
                        {s.scopeIds.length}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDateTime(s.startedAt)}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDuration(s.durationSec)}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {s.objectsScanned.toLocaleString()}
                      </TableCell>
                      <TableCell className="font-medium tabular-nums text-foreground">
                        {s.sensitiveFound.toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <ScanStatusBadge status={s.status} />
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </Card>
          )}
          {idp && (
            <ListPager page={paging.page} pages={paging.pages} size={paging.size} total={scans.length}
              onPage={paging.setPage} onSize={(n) => { paging.setSize(n); paging.setPage(1) }} />
          )}
          </PagerStack>
        </>
      )}
    </div>
  )
}
