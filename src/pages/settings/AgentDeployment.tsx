// UEM revamp → Settings → Agent deployment. Getting the miniOrange agent onto
// devices (DLP, location and live checks need it) and keeping it current.
// Coverage and versions are counted from the device inventory.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Copy, Download, MonitorSmartphone, PackageCheck, RefreshCw } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Progress } from '@/components/ui/progress'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { AuditStamp, EmptyState, PageHeader, StatusDot, SummaryCard } from '@/components/common'
import { useEmptyTenant } from '@/lib/designVariant'
import { useIsIdp } from '@/lib/look'
import { formatDate } from '@/lib/format'
import {
  agentPackages, agentReleasedAt, CURRENT_AGENT, devicesWithAgent, fleetSize, fleetVersions, ME, type AgentPackage,
} from '@/data/settings'

const brandIcon = 'bg-brand/10 text-brand'

function CopyCommand({ command, label }: { command: string; label: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="relative">
      <pre className="overflow-x-auto whitespace-pre-wrap break-all rounded-lg border bg-muted/50 py-3 pl-3 pr-11 font-mono idp:border-border-subtle text-xs text-foreground">{command}</pre>
      <Button variant="ghost" size="icon" className="absolute right-1.5 top-1.5 size-8" aria-label={copied ? 'Copied' : `Copy ${label} install command`}
        onClick={() => { void navigator.clipboard?.writeText(command); setCopied(true); setTimeout(() => setCopied(false), 1500) }}>
        {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
      </Button>
    </div>
  )
}

function PackageCard({ pkg }: { pkg: AgentPackage }) {
  return (
    <Card className="gap-0 p-5 idp:shadow-none">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-0.5">
          <h3 className="font-semibold text-foreground">{pkg.os}</h3>
          <p className="text-sm text-muted-foreground">{pkg.formats} · {pkg.size}</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Button size="sm" variant="outline" disabled><Download className="size-3.5" />Download</Button>
          <span className="text-xs text-muted-foreground">Available in the full product</span>
        </div>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">{pkg.note}</p>
      <div className="mt-3">
        <CopyCommand command={pkg.command} label={pkg.os} />
      </div>
    </Card>
  )
}

export function AgentDeployment() {
  const newTenant = useEmptyTenant()
  const idp = useIsIdp()
  const [autoUpdate, setAutoUpdate] = useState(true)
  const [stamp, setStamp] = useState<{ at: string; on: boolean } | null>(null)
  const versions = newTenant ? [] : fleetVersions
  const withAgent = newTenant ? 0 : devicesWithAgent
  const pct = fleetSize ? Math.round((withAgent / fleetSize) * 100) : 0
  const outdated = versions.filter((v) => v.version !== CURRENT_AGENT).reduce((n, v) => n + v.devices, 0)

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[{ label: 'Settings' }, { label: 'Agent deployment' }]}
        title="Agent deployment"
        description="Install the miniOrange agent on laptops and desktops. Data protection, location and live checks need it."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard label="Current version" value={CURRENT_AGENT} hint={`Released ${formatDate(agentReleasedAt)}`} icon={PackageCheck} iconClass={brandIcon} />
        <SummaryCard label="Coverage" value={newTenant ? '—' : `${pct}%`}
          hint={newTenant ? 'No devices enrolled yet' : `Agent on ${withAgent} of ${fleetSize} devices`} icon={MonitorSmartphone} iconClass={brandIcon} />
        <SummaryCard label="Need an update" value={newTenant ? '—' : outdated} hint={newTenant ? 'Counted once agents check in' : `Devices on an older version`} icon={RefreshCw} iconClass={brandIcon} />
      </div>

      {!newTenant && (
        <Card className="gap-2 p-5 idp:shadow-none">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-medium">Agent on {withAgent} of {fleetSize} devices</span>
            <Link to="/devices" className="text-primary hover:underline">See devices</Link>
          </div>
          <Progress value={pct} aria-label="Agent coverage" />
          <p className="text-xs text-muted-foreground">{fleetSize - withAgent} devices have no agent. Phones and tablets get it as an app from Apps.</p>
        </Card>
      )}

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-foreground">Download</h2>
        <p className="text-sm text-muted-foreground">Replace &lt;token&gt; with an enrollment token. Tokens are issued per deployment and shown once.</p>
        <div className="grid gap-4 xl:grid-cols-3">
          {agentPackages.map((p) => <PackageCard key={p.os} pkg={p} />)}
        </div>
      </section>

      <div className="grid items-start gap-6 xl:grid-cols-[1fr_24rem]">
        <section className="min-w-0 space-y-3">
          <h2 className="text-sm font-semibold text-foreground">Versions in your fleet</h2>
          {versions.length ? (
            <Card className="gap-0 overflow-hidden py-0 idp:shadow-none">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/60 idp:bg-muted">
                    <TableHead>Version</TableHead>
                    <TableHead>Devices</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {versions.map((v) => {
                    const current = v.version === CURRENT_AGENT
                    return (
                      <TableRow key={v.version}>
                        <TableCell className="font-mono text-sm">{v.version}</TableCell>
                        <TableCell className="tabular-nums">{v.devices}</TableCell>
                        <TableCell>
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                            <StatusDot className={current ? 'bg-success-500 idp:bg-brand' : 'bg-warning-500 idp:bg-gray-500'} />{current ? 'Current' : 'Outdated'}
                          </span>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </Card>
          ) : (
            <EmptyState icon={MonitorSmartphone} compact={idp} title="No agents installed yet"
              description="Versions show here once devices with the agent check in. Download a package above to start." />
          )}
        </section>

        <Card className="gap-0 p-0 idp:shadow-none">
          <div className="flex items-start justify-between gap-4 p-5">
            <div className="space-y-0.5">
              <Label htmlFor="auto-update" className="font-semibold">Update agents automatically</Label>
              <p className="text-sm text-muted-foreground">New versions roll out to devices within 24 hours of release, outside working hours.</p>
            </div>
            <Switch id="auto-update" checked={autoUpdate} onCheckedChange={(v) => { setAutoUpdate(v); setStamp({ at: new Date().toISOString(), on: v }) }} />
          </div>
          {stamp && (
            <div className="space-y-2 border-t bg-muted/30 px-5 py-3 text-sm idp:border-border-subtle idp:bg-muted">
              <p>Automatic updates turned {stamp.on ? 'on' : 'off'}.</p>
              <AuditStamp at={stamp.at} by={ME} />
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
