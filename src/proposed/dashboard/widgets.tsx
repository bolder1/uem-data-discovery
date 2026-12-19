// What each widget draws, and the rows its Download CSV gives. Both read the same WidgetData.
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Circle } from 'lucide-react'
import { HEALTH_META, checkInLabel } from '@/data/deviceInventory'
import { cn } from '@/lib/utils'
import { BarList, BigNumber, Columns, Ring, Split } from './charts'
import type { WidgetType } from './catalog'
import type { WidgetData } from './widgetData'

type Csv = (string | number)[][]

interface WidgetImpl {
  render: (d: WidgetData) => ReactNode
  csv: (d: WidgetData) => Csv
}

const slices = (rows: { label: string; count: number }[]): Csv => [['Label', 'Count'], ...rows.map((r) => [r.label, r.count])]

function Rows({ items, empty }: { items: { key: string; main: ReactNode; side?: ReactNode; to?: string }[]; empty: string }) {
  if (items.length === 0) return <p className="py-6 text-center text-sm text-muted-foreground">{empty}</p>
  return (
    <ul className="-mx-1 divide-y">
      {items.map((i) => (
        <li key={i.key}>
          {i.to ? (
            <Link to={i.to} className="flex items-center gap-3 rounded px-1 py-2 text-sm hover:bg-secondary/60">
              <span className="min-w-0 flex-1 truncate">{i.main}</span>
              {i.side && <span className="shrink-0 text-xs text-muted-foreground">{i.side}</span>}
            </Link>
          ) : (
            <div className="flex items-center gap-3 px-1 py-2 text-sm">
              <span className="min-w-0 flex-1 truncate">{i.main}</span>
              {i.side && <span className="shrink-0 text-xs text-muted-foreground">{i.side}</span>}
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}

const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
const NOT_YET = <p className="py-6 text-center text-sm text-muted-foreground">Turn on the self-service portal to see this.</p>

export const WIDGETS: Record<WidgetType, WidgetImpl> = {
  'devices-by-os': {
    render: (d) => <BarList items={d.fleet.byOs} />,
    csv: (d) => slices(d.fleet.byOs),
  },
  'enrollment-status': {
    render: (d) => <BarList items={d.fleet.enrollment} />,
    csv: (d) => slices(d.fleet.enrollment),
  },
  'check-in-freshness': {
    render: (d) => (
      <div className="space-y-4">
        <BigNumber value={d.fleet.checkIn.stale} caption={`not seen for ${d.fleet.checkIn.staleDays} days or more`} />
        <BarList items={d.fleet.checkIn.buckets} />
      </div>
    ),
    csv: (d) => slices(d.fleet.checkIn.buckets),
  },
  'device-ownership': {
    render: (d) => <Split parts={d.fleet.ownership} />,
    csv: (d) => slices(d.fleet.ownership),
  },
  'enrollment-trend': {
    render: (d) => (
      <div className="space-y-3">
        <BigNumber value={d.fleet.enrollTrend.reduce((n, p) => n + p.count, 0)} caption={`enrolled in the last ${d.range === '24h' ? '24 hours' : d.range === '7d' ? '7 days' : '30 days'}`} />
        <Columns points={d.fleet.enrollTrend} />
      </div>
    ),
    csv: (d) => slices(d.fleet.enrollTrend),
  },
  'compliance-rate': {
    render: (d) => <Ring percent={d.fleet.complianceRate} label={`of ${d.fleet.total} devices compliant`} />,
    csv: (d) => slices(d.fleet.health),
  },
  'non-compliant-devices': {
    render: (d) => (
      <Rows
        empty="Every device is compliant."
        items={d.fleet.nonCompliant.slice(0, 6).map((x) => ({
          key: x.id,
          to: `/p/devices/${x.id}`,
          main: (
            <span className="flex items-center gap-2">
              <span className={cn('size-2 shrink-0 rounded-full', HEALTH_META['Not compliant'].dot)} />
              <span className="truncate">{x.name}</span>
            </span>
          ),
          side: !x.encrypted ? 'Not encrypted' : !x.passcode ? 'No passcode' : 'Lost mode',
        }))}
      />
    ),
    csv: (d) => [['Device', 'Serial', 'Encrypted', 'Passcode', 'Last check-in'], ...d.fleet.nonCompliant.map((x) => [x.name, x.serial, x.encrypted ? 'Yes' : 'No', x.passcode ? 'Yes' : 'No', checkInLabel(x)])],
  },
  'encryption-status': {
    render: (d) => (
      <Split
        parts={[
          { label: 'Encrypted', count: d.fleet.encryption.on },
          { label: 'Not encrypted', count: d.fleet.encryption.off },
        ]}
      />
    ),
    csv: (d) => [['Label', 'Count'], ['Encrypted', d.fleet.encryption.on], ['Not encrypted', d.fleet.encryption.off]],
  },
  'os-currency': {
    render: (d) => (
      <div className="space-y-4">
        <BigNumber value={d.fleet.osCurrency.behind} caption="devices behind the latest OS" />
        <BarList items={d.fleet.osCurrency.byVersion} />
      </div>
    ),
    csv: (d) => slices(d.fleet.osCurrency.byVersion),
  },
  'pending-updates': {
    render: (d) => <BigNumber value={d.fleet.pendingUpdates} caption="devices waiting on an OS update" />,
    csv: (d) => [['Pending OS updates', d.fleet.pendingUpdates]],
  },
  'policy-coverage': {
    render: (d) => <Ring percent={d.coverage} label="of devices have a profile assigned" />,
    csv: (d) => [['Coverage %', d.coverage]],
  },
  'policies-failing': {
    render: (d) => (
      <Rows
        empty="Every policy and profile is assigned."
        items={d.policies.filter((p) => !p.assigned).slice(0, 6).map((p) => ({ key: p.id, to: p.to, main: p.name, side: p.kind }))}
      />
    ),
    csv: (d) => [['Name', 'Kind'], ...d.policies.filter((p) => !p.assigned).map((p) => [p.name, p.kind])],
  },
  'recent-policy-changes': {
    render: (d) => <Rows empty="No policies yet." items={d.policies.slice(0, 6).map((p) => ({ key: p.id, to: p.to, main: p.name, side: `${p.kind} · ${day(p.updatedAt)}` }))} />,
    csv: (d) => [['Name', 'Kind', 'Updated'], ...d.policies.map((p) => [p.name, p.kind, p.updatedAt])],
  },
  'profiles-by-platform': {
    render: (d) => <BarList items={d.profilesByPlatform} />,
    csv: (d) => slices(d.profilesByPlatform),
  },
  'app-install-failures': {
    render: (d) => (d.appFailures.length ? <BarList items={d.appFailures} /> : <Rows empty="No failed installs." items={[]} />),
    csv: (d) => slices(d.appFailures),
  },
  'most-requested-apps': {
    render: (d) => (d.portal?.enabled ? <BarList items={d.portal.mostRequested} /> : NOT_YET),
    csv: (d) => slices(d.portal?.mostRequested ?? []),
  },
  'pending-approvals': {
    render: (d) =>
      d.portal?.enabled ? (
        <div className="space-y-3">
          <BigNumber value={d.portal.pendingApprovals} caption="app requests waiting for you" />
          <Link to="/p/portal/approvals" className="text-sm font-medium text-primary hover:underline">
            Review requests
          </Link>
        </div>
      ) : (
        NOT_YET
      ),
    csv: (d) => [['Pending approvals', d.portal?.pendingApprovals ?? 0]],
  },
  'findings-by-risk': {
    render: (d) => (d.findingsByClass.length ? <BarList items={d.findingsByClass} /> : <Rows empty="No sensitive findings." items={[]} />),
    csv: (d) => slices(d.findingsByClass),
  },
  'exposed-items': {
    render: (d) => <BigNumber value={d.exposed} caption="sensitive items with public access" />,
    csv: (d) => [['Exposed items', d.exposed]],
  },
  'scan-activity': {
    render: (d) => <Rows empty="No scans yet." items={d.scans.map((s) => ({ key: s.id, to: '/p/data-discovery/scans', main: s.label, side: `${s.status} · ${s.found} found` }))} />,
    csv: (d) => [['Source', 'Status', 'Sensitive found', 'Started'], ...d.scans.map((s) => [s.label, s.status, s.found, s.when])],
  },
  'admin-activity': {
    render: (d) => <Rows empty="No activity yet." items={d.activity.map((a) => ({ key: a.id, main: `${a.who} · ${a.what} · ${a.target}`, side: a.when }))} />,
    csv: (d) => [['Who', 'What', 'Device', 'When'], ...d.activity.map((a) => [a.who, a.what, a.target, a.when])],
  },
  'getting-started': {
    render: (d) => (
      <ul className="space-y-1">
        {d.setup.map((s) => (
          <li key={s.label}>
            <Link to={s.to} className="flex items-center gap-2.5 rounded px-1 py-1.5 text-sm hover:bg-secondary/60">
              {s.done ? <CheckCircle2 className="size-4 text-brand" /> : <Circle className="size-4 text-muted-foreground" />}
              <span className={cn('flex-1', s.done && 'text-muted-foreground line-through')}>{s.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    ),
    csv: (d) => [['Step', 'Done'], ...d.setup.map((s) => [s.label, s.done ? 'Yes' : 'No'])],
  },
}

export function toCsv(rows: Csv): string {
  return rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
}
