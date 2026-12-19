// Device details → Data & security (UEM revamp). Where the three old products
// meet on one device: what leaked or nearly leaked (DLP), which data rules reach
// it, which cloud apps it talks to (CASB), and what sensitive data sits on it.
import { Link } from 'react-router-dom'
import { useCloudApps } from '@/data/cloudApps'
import { ArrowRight, FileSearch, TriangleAlert } from 'lucide-react'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { EmptyState, StatusDot } from '@/components/common'
import { cn } from '@/lib/utils'
import type { InventoryDevice } from '@/data/deviceInventory'
import { relTime } from '@/data/deviceActivity'
import {
  dataPolicies, deviceCloudApps, deviceIncidents, deviceSensitiveFiles, needsAgent,
  type DeviceCloudApp, type IncidentSeverity, type PolicyMode,
} from '@/data/deviceSecurity'

const SEVERITY_DOT: Record<IncidentSeverity, string> = {
  Critical: 'bg-danger-500', High: 'bg-severity-high', Medium: 'bg-warning-500', Low: 'bg-gray-400',
}
// Only Block and Warn are states worth colour; the rest stay neutral.
const MODE_PILL: Record<PolicyMode, string> = {
  Block: 'bg-danger-50 text-danger-700 border-danger-200',
  Warn: 'bg-warning-50 text-warning-700 border-warning-200',
  Monitor: 'bg-gray-50 text-gray-700 border-gray-200',
  Off: 'bg-gray-50 text-gray-500 border-gray-200',
}
const APP_DOT: Record<DeviceCloudApp['status'], string> = {
  Sanctioned: 'bg-success-500', 'Not reviewed': 'bg-warning-500', Blocked: 'bg-danger-500',
}

function Section({ title, meta, children, className }: { title: string; meta?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('overflow-hidden rounded-xl border bg-card shadow-sm', className)}>
      <div className="flex items-baseline justify-between gap-3 border-b px-5 py-3.5">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        {meta && <span className="text-xs text-muted-foreground">{meta}</span>}
      </div>
      {children}
    </section>
  )
}

export function SecurityTab({ d }: { d: InventoryDevice }) {
  const incidents = [...deviceIncidents(d)].sort((a, b) => Number(b.open) - Number(a.open))
  const open = incidents.filter((i) => i.open).length
  const policies = dataPolicies(d)
  // The admin's latest decision on each app (Cloud apps page) wins over the seed.
  const decided = useCloudApps()
  const apps = deviceCloudApps(d).map((a) => ({ ...a, status: decided.find((x) => x.name === a.name)?.decision ?? a.status }))
  const files = deviceSensitiveFiles(d)

  return (
    <div className="space-y-5">
      {!d.agentVersion && (
        <div role="status" className="flex items-start gap-3 rounded-xl border border-warning-200 bg-warning-50 px-4 py-3 text-sm text-warning-900">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <p>
            <span className="font-medium">The miniOrange agent isn't installed.</span> Rules this device enforces itself, like USB,
            clipboard and print, aren't running. Only cloud uploads seen on the network are recorded.
          </p>
        </div>
      )}
      <Section title="Incidents on this device" meta={`${open} open · last 7 days`}>
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/60">
              <TableHead className="w-28">Severity</TableHead>
              <TableHead>What happened</TableHead>
              <TableHead>Outcome</TableHead>
              <TableHead>Policy</TableHead>
              <TableHead>When</TableHead>
              <TableHead className="w-20 text-center">Open</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {incidents.map((i) => (
              <TableRow key={i.id}>
                <TableCell>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium"><StatusDot className={SEVERITY_DOT[i.severity]} />{i.severity}</span>
                </TableCell>
                <TableCell>
                  <p className="font-medium">{i.title}</p>
                  <p className="text-xs text-muted-foreground">{i.channel} · {i.classifier}{i.open ? '' : ' · Resolved'}</p>
                </TableCell>
                <TableCell className="text-muted-foreground">{i.outcome}</TableCell>
                <TableCell className="text-muted-foreground">{i.policy}</TableCell>
                <TableCell className="tabular-nums text-muted-foreground">{relTime(i.at)}</TableCell>
                <TableCell className="text-center">
                  <Link to={`/incidents?status=any&q=${encodeURIComponent(d.name)}`} aria-label={`Open in Incidents: ${i.title}`} className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
                    <ArrowRight className="size-4" />
                  </Link>
                </TableCell>
              </TableRow>
            ))}
            {!incidents.length && (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-sm text-muted-foreground">
                  No incidents on this device in the last 7 days.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Section>

      <div className="grid gap-5 xl:grid-cols-2">
        <Section title="Data rules on this device" meta="From its groups and from All devices">
          <ul className="divide-y">
            {policies.map((p) => (
              <li key={p.name} className="flex items-center gap-3 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{p.name}</p>
                  <p className="text-xs text-muted-foreground">{p.type} · via {p.via}</p>
                </div>
                {!d.agentVersion && needsAgent(p) ? (
                  <span className="rounded-full border border-gray-200 bg-gray-50 px-2 py-0.5 text-xs font-medium text-gray-500">Not enforced</span>
                ) : (
                  <span className={cn('rounded-full border px-2 py-0.5 text-xs font-medium', MODE_PILL[p.mode])}>{p.mode}</span>
                )}
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Cloud apps used" meta="From device traffic">
          {!apps.length && <p className="px-5 py-8 text-center text-sm text-muted-foreground">No cloud app traffic seen from this device yet.</p>}
          <ul className="divide-y">
            {apps.map((a) => (
              <li key={a.name} className="flex items-center gap-3 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <Link to={`/cloud-apps?q=${encodeURIComponent(a.name)}`} className="text-sm font-medium hover:text-brand hover:underline">{a.name}</Link>
                  <p className="text-xs text-muted-foreground">{a.category} · used {a.lastUsed}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium"><StatusDot className={APP_DOT[a.status]} />{a.status}</span>
              </li>
            ))}
          </ul>
        </Section>
      </div>

      {files ? (
        <Section title="Sensitive data on this device" meta="Found by the agent's last disk scan">
          <ul className="divide-y">
            {files.map((r) => (
              <li key={r.classifier} className="flex items-center justify-between gap-3 px-5 py-3">
                <p className="text-sm font-medium">{r.classifier}</p>
                <p className="text-sm tabular-nums text-muted-foreground">{r.files} files</p>
              </li>
            ))}
          </ul>
        </Section>
      ) : (
        <EmptyState
          icon={FileSearch}
          title="No disk scan for this device"
          description="Scanning a device's own files needs the miniOrange agent on macOS or Windows."
          className="py-10"
        />
      )}
    </div>
  )
}
