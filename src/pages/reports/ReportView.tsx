// UEM revamp → Reports → one report. A generic report page: a few headline numbers,
// one bar chart and the rows behind it. Numbers are computed from the same seeds the
// rest of the prototype shows (devices, incidents, cloud apps, scan findings).
import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import {
  AppWindow, CalendarClock, CircleCheck, CircleHelp, CloudUpload, Download, FileSearch, Globe, HardDrive,
  Laptop, Lock, LockOpen, ShieldAlert, ShieldCheck, Smartphone, Users, WifiOff,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { EmptyState, PageHeader, Pager as ListPager, PagerStack, StatusDot, SummaryCard } from '@/components/common'
import { cn } from '@/lib/utils'
import { useEmptyTenant } from '@/lib/designVariant'
import { useIsIdp } from '@/lib/look'
import { usePaging } from '@/lib/paging'
import { formatBytes, formatDateTime } from '@/lib/format'
import { HEALTH_META, checkInLabel, daysSinceCheckIn, deviceHealth, healthOrder, inventory, isOffline, type InventoryDevice } from '@/data/deviceInventory'
import { incidentSources, seedIncidents, deviceName, type Severity } from '@/data/incidents'
import { cloudApps, type AppRisk } from '@/data/cloudApps'
import { seedFindings } from '@/data/findings'
import { classificationById } from '@/data/classifications'
import { benchmarkControls, reportById, type ReportDef } from '@/data/reports'

const brandIcon = 'bg-brand/10 text-brand'
const MAX_ROWS = 25

// IDP: red only for Critical and failures; the other levels are a grey scale (the word carries the level), as on Cloud apps.
const RISK_DOT: Record<AppRisk, string> = { Critical: 'bg-danger-600', High: 'bg-severity-high idp:bg-gray-500', Medium: 'bg-warning-400 idp:bg-gray-400', Low: 'bg-success-500 idp:bg-gray-300' }
const SEVERITY_DOT: Record<Severity, string> = { Critical: 'bg-danger-500', High: 'bg-severity-high idp:bg-gray-500', Medium: 'bg-warning-500 idp:bg-gray-400', Low: 'bg-gray-400 idp:bg-gray-300' }
/** The IDP colour for a dot no map above sets: success turns brand, warnings grey; red stays. */
const IDP_DOT: Record<string, string> = { 'bg-success-500': 'idp:bg-brand', 'bg-warning-400': 'idp:bg-gray-400', 'bg-warning-500': 'idp:bg-gray-500' }
const withIdp = (cls: string) => (cls.includes('idp:') || !IDP_DOT[cls] ? cls : `${cls} ${IDP_DOT[cls]}`)
const SEV_ORDER: Severity[] = ['Critical', 'High', 'Medium', 'Low']
const RISK_ORDER: AppRisk[] = ['Critical', 'High', 'Medium', 'Low']

interface Summary { label: string; value: string | number; hint?: string; icon: LucideIcon }
interface Bar { label: string; value: number; dot?: string }
interface ReportData {
  summary: Summary[]
  chart: { title: string; bars: Bar[]; format?: (n: number) => string }
  table: { title: string; columns: string[]; rows: { key: string; cells: ReactNode[] }[]; total: number }
}

const dot = (cls: string, label: ReactNode) => (
  <span className="inline-flex items-center gap-1.5 text-xs font-medium"><StatusDot className={withIdp(cls)} />{label}</span>
)
const muted = (v: ReactNode) => <span className="text-muted-foreground">{v}</span>
const num = (v: ReactNode) => <span className="tabular-nums">{v}</span>
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '—')
const mb = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)} GB` : `${n} MB`)
const platformOf = (d: InventoryDevice) => (d.platform === 'macOS' ? 'macOS' : d.platform)

function deviceCells(d: InventoryDevice): ReactNode[] {
  return [
    <Link key="n" to={`/devices/${d.id}`} className="font-medium text-foreground hover:underline">{d.name}</Link>,
    muted(platformOf(d)),
    muted(d.owner?.name ?? 'Unassigned'),
  ]
}

function whyNotCompliant(d: InventoryDevice) {
  if (isOffline(d)) return `No check-in for ${Math.floor(daysSinceCheckIn(d))} days`
  const why: string[] = []
  if (!d.encrypted) why.push('Encryption off')
  if (!d.passcode) why.push('No passcode')
  if (d.lostMode) why.push('In Lost Mode')
  if (!d.osCurrent) why.push(`OS ${d.osVersion} is out of date`)
  if (d.storageUsedGb / d.storageTotalGb >= 0.9) why.push('Storage almost full')
  if (d.ownership === 'Company owned' && !d.supervised) why.push('Not supervised')
  return why.join(' · ')
}

function build(id: string): ReportData | undefined {
  switch (id) {
    case 'inventory': {
      const byPlatform = ['macOS', 'iOS', 'iPadOS'].map((p) => ({ label: p, value: inventory.filter((d) => d.platform === p).length }))
      const rows = [...inventory].sort((a, b) => a.name.localeCompare(b.name))
      return {
        summary: [
          { label: 'Devices', value: inventory.length, hint: 'Enrolled now', icon: Laptop },
          { label: 'Macs', value: byPlatform[0].value, icon: Laptop },
          { label: 'iPhones and iPads', value: byPlatform[1].value + byPlatform[2].value, icon: Smartphone },
          { label: 'Personal (BYOD)', value: inventory.filter((d) => d.ownership === 'BYOD').length, icon: Users },
        ],
        chart: { title: 'Devices by platform', bars: byPlatform },
        table: {
          title: 'Devices', columns: ['Device', 'Platform', 'Owner', 'OS version', 'Last check-in'], total: rows.length,
          rows: rows.map((d) => ({ key: d.id, cells: [...deviceCells(d), num(d.osVersion), muted(checkInLabel(d))] })),
        },
      }
    }
    case 'compliance': {
      const counts = healthOrder.map((h) => ({ label: h, value: inventory.filter((d) => deviceHealth(d) === h).length, dot: HEALTH_META[h].dot }))
      const get = (h: string) => counts.find((c) => c.label === h)?.value ?? 0
      const rows = inventory
        .filter((d) => deviceHealth(d) !== 'Compliant')
        .sort((a, b) => healthOrder.indexOf(deviceHealth(a)) - healthOrder.indexOf(deviceHealth(b)) || a.name.localeCompare(b.name))
      return {
        summary: [
          { label: 'Compliant', value: pct(get('Compliant'), inventory.length), hint: `${get('Compliant')} of ${inventory.length} devices`, icon: ShieldCheck },
          { label: 'Not compliant', value: get('Not compliant'), hint: 'Encryption, passcode or Lost Mode', icon: ShieldAlert },
          { label: 'At risk', value: get('At risk'), hint: 'Old OS, full storage or unsupervised', icon: CircleHelp },
          { label: 'Not checked in', value: get('Not checked in'), hint: 'Silent for more than 7 days', icon: WifiOff },
        ],
        chart: { title: 'Devices by compliance state', bars: counts },
        table: {
          title: 'Devices that need attention', columns: ['Device', 'Platform', 'Owner', 'State', 'Why', 'Last check-in'], total: rows.length,
          rows: rows.map((d) => {
            const h = deviceHealth(d)
            return { key: d.id, cells: [...deviceCells(d), dot(HEALTH_META[h].dot, h), muted(whyNotCompliant(d)), muted(checkInLabel(d))] }
          }),
        },
      }
    }
    case 'encryption': {
      const off = inventory.filter((d) => !d.encrypted)
      const bars = ['macOS', 'iOS', 'iPadOS'].map((p) => ({ label: p, value: off.filter((d) => d.platform === p).length, dot: 'bg-danger-500' }))
      return {
        summary: [
          { label: 'Encrypted', value: pct(inventory.length - off.length, inventory.length), hint: `${inventory.length - off.length} of ${inventory.length} devices`, icon: Lock },
          { label: 'Encryption off', value: off.length, icon: LockOpen },
          { label: 'Macs without FileVault', value: bars[0].value, icon: Laptop },
          { label: 'Phones and tablets', value: bars[1].value + bars[2].value, hint: 'Data protection off', icon: Smartphone },
        ],
        chart: { title: 'Encryption off, by platform', bars },
        table: {
          title: 'Devices with encryption off', columns: ['Device', 'Platform', 'Owner', 'Encryption', 'Last check-in'], total: off.length,
          rows: off.map((d) => ({ key: d.id, cells: [...deviceCells(d), dot('bg-danger-500', 'Off'), muted(checkInLabel(d))] })),
        },
      }
    }
    case 'inactive-devices': {
      const quiet = inventory.filter(isOffline).sort((a, b) => daysSinceCheckIn(b) - daysSinceCheckIn(a))
      const bucket = (lo: number, hi: number) => quiet.filter((d) => daysSinceCheckIn(d) > lo && daysSinceCheckIn(d) <= hi).length
      return {
        summary: [
          { label: 'Inactive devices', value: quiet.length, hint: 'No check-in for 7+ days', icon: WifiOff },
          { label: 'Silent 30+ days', value: bucket(30, Infinity), hint: 'Candidates to retire', icon: CircleHelp },
          { label: 'Share of fleet', value: pct(quiet.length, inventory.length), icon: Laptop },
          { label: 'Company owned', value: quiet.filter((d) => d.ownership === 'Company owned').length, icon: ShieldAlert },
        ],
        chart: { title: 'Days since last check-in', bars: [{ label: '8–14 days', value: bucket(7, 14) }, { label: '15–30 days', value: bucket(14, 30) }, { label: 'More than 30', value: bucket(30, Infinity) }] },
        table: {
          title: 'Inactive devices', columns: ['Device', 'Platform', 'Owner', 'Group', 'Last check-in'], total: quiet.length,
          rows: quiet.map((d) => ({ key: d.id, cells: [...deviceCells(d), muted(d.groups[0]), num(checkInLabel(d))] })),
        },
      }
    }
    case 'sensitive-files':
    case 'public-exposure': {
      const files = id === 'public-exposure' ? seedFindings.filter((f) => f.publicAccess) : seedFindings
      const ids = [...new Set(files.flatMap((f) => f.classificationIds))]
      const label = (c: string) => classificationById(c)?.abbr ?? classificationById(c)?.label ?? c
      const bars = ids.map((c) => ({ label: label(c), value: files.filter((f) => f.classificationIds.includes(c)).length })).sort((a, b) => b.value - a.value)
      const locations = new Set(files.map((f) => f.scopeId))
      return {
        summary: id === 'public-exposure'
          ? [
              { label: 'Publicly readable files', value: files.length, icon: Globe },
              { label: 'Share of sensitive files', value: pct(files.length, seedFindings.length), icon: FileSearch },
              { label: 'Locations', value: locations.size, hint: 'Buckets, sites or drives', icon: HardDrive },
              { label: 'Classifiers matched', value: ids.length, icon: ShieldAlert },
            ]
          : [
              { label: 'Sensitive files', value: files.length, hint: 'From the last scans', icon: FileSearch },
              { label: 'Publicly readable', value: files.filter((f) => f.publicAccess).length, icon: Globe },
              { label: 'Locations', value: locations.size, hint: 'Buckets, sites or drives', icon: HardDrive },
              { label: 'Classifiers matched', value: ids.length, icon: ShieldAlert },
            ],
        chart: { title: 'Files by classifier', bars },
        table: {
          title: id === 'public-exposure' ? 'Publicly readable files' : 'Files', columns: ['File', 'Location', 'Contains', 'Size', 'Access'], total: files.length,
          rows: files.map((f) => ({
            key: f.id,
            cells: [
              <span key="f" className="font-medium">{f.fileName}</span>,
              <span key="p" className="block max-w-72 truncate text-muted-foreground">{f.filePath}</span>,
              muted(f.classificationIds.map(label).join(', ')),
              num(formatBytes(f.sizeBytes)),
              f.publicAccess ? dot('bg-danger-500', 'Public') : dot('bg-gray-400', 'Private'),
            ],
          })),
        },
      }
    }
    case 'incidents-by-source': {
      const rows = incidentSources.map((s) => {
        const list = seedIncidents.filter((i) => i.source === s)
        return { s, list, open: list.filter((i) => i.status !== 'Resolved').length }
      })
      return {
        summary: [
          { label: 'Incidents', value: seedIncidents.length, hint: 'Last 7 days', icon: ShieldAlert },
          { label: 'Open', value: seedIncidents.filter((i) => i.status !== 'Resolved').length, icon: CircleHelp },
          { label: 'Critical', value: seedIncidents.filter((i) => i.severity === 'Critical').length, icon: ShieldAlert },
          { label: 'Stopped by policy', value: seedIncidents.filter((i) => i.outcome === 'Blocked' || i.outcome === 'Quarantined').length, hint: 'Blocked or quarantined', icon: ShieldCheck },
        ],
        chart: { title: 'Incidents by source', bars: rows.map((r) => ({ label: r.s, value: r.list.length })) },
        table: {
          title: 'By source and severity', columns: ['Source', 'Total', 'Open', ...SEV_ORDER], total: rows.length,
          rows: rows.map((r) => ({
            key: r.s,
            cells: [
              <Link key="s" to={`/incidents?source=${encodeURIComponent(r.s)}&status=any`} className="font-medium text-foreground hover:underline">{r.s}</Link>,
              num(r.list.length), num(r.open),
              ...SEV_ORDER.map((sev) => {
                const n = r.list.filter((i) => i.severity === sev).length
                return n ? dot(SEVERITY_DOT[sev], num(n)) : muted('—')
              }),
            ],
          })),
        },
      }
    }
    case 'top-users': {
      const byUser = new Map<string, typeof seedIncidents>()
      seedIncidents.forEach((i) => { if (i.user) byUser.set(i.user, [...(byUser.get(i.user) ?? []), i]) })
      const rows = [...byUser.entries()]
        .map(([user, list]) => ({ user, list, worst: SEV_ORDER.find((s) => list.some((i) => i.severity === s))! }))
        .sort((a, b) => b.list.length - a.list.length || SEV_ORDER.indexOf(a.worst) - SEV_ORDER.indexOf(b.worst))
      return {
        summary: [
          { label: 'People involved', value: rows.length, hint: 'Last 7 days', icon: Users },
          { label: 'Incidents with a person', value: seedIncidents.filter((i) => i.user).length, icon: ShieldAlert },
          { label: 'With a critical incident', value: rows.filter((r) => r.worst === 'Critical').length, icon: ShieldAlert },
          { label: 'Repeat offenders', value: rows.filter((r) => r.list.length > 1).length, hint: 'More than one incident', icon: CircleHelp },
        ],
        chart: { title: 'Incidents per person', bars: rows.slice(0, 8).map((r) => ({ label: r.user, value: r.list.length, dot: SEVERITY_DOT[r.worst] })) },
        table: {
          title: 'People', columns: ['Person', 'Incidents', 'Worst severity', 'Latest', 'Device'], total: rows.length,
          rows: rows.map((r) => {
            const latest = [...r.list].sort((a, b) => b.at.localeCompare(a.at))[0]
            return {
              key: r.user,
              cells: [
                <Link key="u" to={`/incidents?q=${encodeURIComponent(r.user)}&status=any`} className="font-medium text-foreground hover:underline">{r.user}</Link>,
                num(r.list.length), dot(SEVERITY_DOT[r.worst], r.worst), muted(latest.title), muted(deviceName(latest.deviceId) ?? '—'),
              ],
            }
          }),
        },
      }
    }
    case 'shadow-it': {
      const apps = cloudApps.filter((a) => a.decision !== 'Sanctioned').sort((a, b) => RISK_ORDER.indexOf(a.risk) - RISK_ORDER.indexOf(b.risk) || b.users - a.users)
      const inUse = apps.filter((a) => a.decision === 'Not reviewed')
      return {
        summary: [
          { label: 'Unsanctioned apps', value: apps.length, hint: `${inUse.length} still in use`, icon: AppWindow },
          { label: 'High or critical risk', value: inUse.filter((a) => a.risk === 'Critical' || a.risk === 'High').length, hint: 'In use, not reviewed', icon: ShieldAlert },
          { label: 'People using them', value: inUse.reduce((n, a) => n + a.users, 0), icon: Users },
          { label: 'Uploaded to them', value: mb(inUse.reduce((n, a) => n + a.uploadedMb, 0)), hint: 'Last 30 days', icon: CloudUpload },
        ],
        chart: { title: 'Unsanctioned apps by risk', bars: RISK_ORDER.map((r) => ({ label: r, value: apps.filter((a) => a.risk === r).length, dot: RISK_DOT[r] })) },
        table: {
          title: 'Apps', columns: ['App', 'Category', 'Risk', 'People', 'Uploaded', 'Decision'], total: apps.length,
          rows: apps.map((a) => ({
            key: a.id,
            cells: [
              <Link key="a" to={`/cloud-apps?q=${encodeURIComponent(a.name)}`} className="font-medium text-foreground hover:underline">{a.name}</Link>,
              muted(a.category), dot(RISK_DOT[a.risk], a.risk), num(a.users), num(mb(a.uploadedMb)),
              dot(a.decision === 'Blocked' ? 'bg-danger-600 idp:bg-foreground' : 'bg-gray-400', a.decision),
            ],
          })),
        },
      }
    }
    case 'uploads-by-app': {
      const apps = [...cloudApps].sort((a, b) => b.uploadedMb - a.uploadedMb)
      const total = apps.reduce((n, a) => n + a.uploadedMb, 0)
      const unsanctioned = apps.filter((a) => a.decision !== 'Sanctioned').reduce((n, a) => n + a.uploadedMb, 0)
      return {
        summary: [
          { label: 'Uploaded', value: mb(total), hint: 'Last 30 days, all apps', icon: CloudUpload },
          { label: 'To unsanctioned apps', value: mb(unsanctioned), hint: pct(unsanctioned, total) + ' of all uploads', icon: ShieldAlert },
          { label: 'Apps receiving data', value: apps.filter((a) => a.uploadedMb > 0).length, icon: AppWindow },
          { label: 'Largest destination', value: apps[0].name, icon: CircleCheck },
        ],
        chart: { title: 'Top 8 apps by upload volume', bars: apps.slice(0, 8).map((a) => ({ label: a.name, value: a.uploadedMb })), format: mb },
        table: {
          title: 'Apps', columns: ['App', 'Uploaded', 'Share', 'People', 'Decision'], total: apps.length,
          rows: apps.map((a) => ({
            key: a.id,
            cells: [
              <span key="a" className="font-medium">{a.name}</span>, num(mb(a.uploadedMb)), num(pct(a.uploadedMb, total)), num(a.users),
              dot(a.decision === 'Sanctioned' ? 'bg-success-500' : a.decision === 'Blocked' ? 'bg-danger-600 idp:bg-foreground' : 'bg-gray-400', a.decision),
            ],
          })),
        },
      }
    }
    case 'cis-windows':
    case 'cis-macos': {
      const controls = benchmarkControls[id]
      const devices = controls[0].passing + controls[0].failing
      const failing = controls.filter((c) => c.failing > 0)
      const checks = controls.reduce((n, c) => n + c.passing + c.failing, 0)
      const passed = controls.reduce((n, c) => n + c.passing, 0)
      return {
        summary: [
          { label: 'Checks passed', value: pct(passed, checks), hint: `${passed} of ${checks} checks`, icon: ShieldCheck },
          { label: 'Controls with failures', value: failing.length, hint: `of ${controls.length} controls`, icon: ShieldAlert },
          { label: 'Devices checked', value: devices, icon: id === 'cis-macos' ? Laptop : HardDrive },
          { label: 'Fully passing', value: controls.length - failing.length, hint: 'Controls every device meets', icon: CircleCheck },
        ],
        chart: { title: 'Failing devices per control', bars: [...controls].sort((a, b) => b.failing - a.failing).map((c) => ({ label: c.id, value: c.failing, dot: c.failing ? 'bg-danger-500' : undefined })) },
        table: {
          title: 'Controls', columns: ['Control', 'Description', 'Passing', 'Failing', 'Result'], total: controls.length,
          rows: controls.map((c) => ({
            key: c.id,
            cells: [
              <span key="i" className="font-mono text-xs">{c.id}</span>, c.title, num(c.passing), num(c.failing),
              c.failing === 0 ? dot('bg-success-500', 'Pass') : c.failing / (c.passing + c.failing) > 0.2 ? dot('bg-danger-500', 'Fail') : dot('bg-warning-500', 'Partial'),
            ],
          })),
        },
      }
    }
  }
  return undefined
}

function BarChart({ title, bars, format = String }: ReportData['chart']) {
  const max = Math.max(1, ...bars.map((b) => b.value))
  return (
    <Card className="gap-0 p-5 idp:shadow-none">
      <h2 className="text-sm font-semibold">{title}</h2>
      <ul className="mt-4 space-y-2.5">
        {bars.map((b) => (
          <li key={b.label} className="grid grid-cols-[minmax(6rem,12rem)_1fr_4.5rem] items-center gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
              {b.dot && <StatusDot className={withIdp(b.dot)} />}<span className="truncate">{b.label}</span>
            </span>
            <span className="h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden>
              <span className={cn('block h-full rounded-full', b.dot ? withIdp(b.dot) : 'bg-brand')} style={{ width: `${(b.value / max) * 100}%` }} />
            </span>
            <span className="tabular-nums text-foreground">{format(b.value)}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}

export function ReportView() {
  const { reportId } = useParams()
  const newTenant = useEmptyTenant()
  const report: ReportDef | undefined = reportById(reportId)
  const data = report ? build(report.id) : undefined
  const idp = useIsIdp()
  // IDP pages the table at 25; today's look stops at 25 with a Showing line.
  const paging = usePaging(data?.table.rows.length ?? 0, { resetKey: reportId ?? '' })

  if (!report || !data) {
    return (
      <div className="space-y-6">
        <PageHeader breadcrumb={[{ label: 'Reports', to: '/reports' }, { label: 'Not found' }]} title="Report not found" />
        <EmptyState icon={FileSearch} title="This report doesn't exist" description="It may have been renamed. Pick one from the report library."
          action={<Button asChild variant="outline"><Link to="/reports">Back to reports</Link></Button>} />
      </div>
    )
  }

  const shown = idp ? data.table.rows.slice(paging.start ? paging.start - 1 : 0, paging.end) : data.table.rows.slice(0, MAX_ROWS)

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={[{ label: 'Reports', to: '/reports' }, { label: report.name }]}
        title={report.name}
        description={report.description}
        actions={
          <>
            <Tooltip>
              <TooltipTrigger asChild>
                {/* A disabled button swallows hover, so the tooltip sits on a wrapper. */}
                <span tabIndex={0}><Button variant="outline" disabled><Download className="size-4" />Export CSV</Button></span>
              </TooltipTrigger>
              <TooltipContent>Export isn't available in the prototype</TooltipContent>
            </Tooltip>
            <Button asChild><Link to={`/reports/scheduled/new?report=${report.id}`}><CalendarClock className="size-4" />Schedule</Link></Button>
          </>
        }
      />
      <p className="text-xs text-muted-foreground">
        {newTenant ? 'Not run yet' : <>Generated <span className="tabular-nums">{formatDateTime(report.lastRun)}</span> · {report.area}</>}
      </p>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {data.summary.map((s) => (
          <SummaryCard key={s.label} label={s.label} value={newTenant ? '—' : s.value} hint={newTenant ? 'No data yet' : s.hint} icon={s.icon} iconClass={brandIcon} />
        ))}
      </div>

      {newTenant ? (
        <EmptyState compact={idp} icon={FileSearch} title="Nothing to report yet"
          description="This report fills in once devices are enrolled, apps are connected or a policy has run."
          action={<Button asChild variant={idp ? 'outline' : 'default'}><Link to="/devices">Enroll devices</Link></Button>} />
      ) : (
        <>
          <BarChart {...data.chart} />

          <section className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold">{data.table.title}</h2>
              {!idp && (
                <span className="text-sm tabular-nums text-muted-foreground">
                  {data.table.total > MAX_ROWS ? `Showing ${MAX_ROWS} of ${data.table.total} rows` : `${data.table.total} rows`}
                </span>
              )}
            </div>
            {shown.length ? (
              <PagerStack on={idp}>
              <Card className="gap-0 overflow-hidden py-0 idp:shadow-none">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/60 idp:bg-muted idp:hover:bg-muted">
                      {data.table.columns.map((c) => <TableHead key={c}>{c}</TableHead>)}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {shown.map((r) => (
                      <TableRow key={r.key}>
                        {r.cells.map((c, i) => <TableCell key={i}>{c}</TableCell>)}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
              {idp && (
                <ListPager page={paging.page} pages={paging.pages} size={paging.size} total={data.table.rows.length}
                  onPage={paging.setPage} onSize={(n) => { paging.setSize(n); paging.setPage(1) }} />
              )}
              </PagerStack>
            ) : (
              <EmptyState compact={idp} icon={CircleCheck} title="Nothing needs attention" description="Every row in this report is clear right now." />
            )}
          </section>
        </>
      )}
    </div>
  )
}
