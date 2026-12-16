// UEM revamp → device details → Data & security. The DLP and cloud-app side of
// one device, so the page where MDM, DLP and CASB meet shows all three.
// Seeded per device (stable across reloads) until the real APIs exist.
import { INVENTORY_NOW, tabOf, type InventoryDevice } from './deviceInventory'
import { seedIncidents } from './incidents'

/** Small stable hash, so each device gets its own but repeatable seed data. */
function seed(id: string) {
  let h = 0
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return (n: number) => (h >> n) & 1
}

export type IncidentSeverity = 'Critical' | 'High' | 'Medium' | 'Low'
export type IncidentOutcome = 'Blocked' | 'Allowed with warning' | 'Logged'

export interface DeviceIncident {
  id: string
  title: string
  channel: 'USB' | 'Clipboard' | 'Print' | 'Web upload' | 'Screenshot' | 'Email'
  classifier: string
  severity: IncidentSeverity
  outcome: IncidentOutcome
  policy: string
  at: string
  open: boolean
}

export type PolicyMode = 'Block' | 'Warn' | 'Monitor' | 'Off'
export interface DataPolicy {
  name: string
  type: 'Device control' | 'Data protection' | 'Web' | 'Cloud access'
  mode: PolicyMode
  via: string // the group or user the policy reaches this device through
}

export interface DeviceCloudApp {
  name: string
  category: string
  status: 'Sanctioned' | 'Not reviewed' | 'Blocked'
  lastUsed: string
}

const hoursAgo = (h: number) => new Date(INVENTORY_NOW.getTime() - h * 3_600_000).toISOString()

export function deviceIncidents(d: InventoryDevice): DeviceIncident[] {
  const f = seed(d.id)
  const owner = d.owner?.name.split(' ')[0] ?? 'The user'
  const all: DeviceIncident[] = [
    { id: 'i1', title: `${owner} copied payroll-q4.xlsx to a USB drive`, channel: 'USB', classifier: 'Financial records', severity: 'High', outcome: 'Blocked', policy: 'Finance USB storage', at: hoursAgo(2), open: true },
    { id: 'i2', title: 'Customer list uploaded to a personal Google Drive', channel: 'Web upload', classifier: 'Customer PII', severity: 'Critical', outcome: 'Blocked', policy: 'Unsanctioned cloud uploads', at: hoursAgo(20), open: true },
    { id: 'i3', title: 'Source code pasted into a web form', channel: 'Clipboard', classifier: 'Source code', severity: 'Medium', outcome: 'Allowed with warning', policy: 'Clipboard to browser', at: hoursAgo(49), open: false },
    { id: 'i4', title: 'Contract with national ID numbers sent to print', channel: 'Print', classifier: 'National ID', severity: 'Medium', outcome: 'Logged', policy: 'Sensitive print control', at: hoursAgo(96), open: false },
  ]
  // Mobile devices have no USB or print channel, and without the agent nothing
  // on the device itself is watched: only network-side uploads are seen.
  const fits = all
    .filter((i) => tabOf(d) === 'macos' || (i.channel !== 'USB' && i.channel !== 'Print'))
    .filter((i) => d.agentVersion || i.channel === 'Web upload')
  // Incidents from the inbox that belong to this device come first, so following
  // an incident to its device always finds it here.
  const fromInbox: DeviceIncident[] = seedIncidents
    .filter((i) => i.deviceId === d.id && i.source !== 'Device compliance')
    .map((i) => ({
      id: i.id, title: i.title, channel: i.source === 'Cloud apps' ? 'Web upload' : i.title.includes('USB') ? 'USB' : i.title.includes('print') ? 'Print' : 'Clipboard',
      classifier: i.classifier ?? '—', severity: i.severity, outcome: i.outcome === 'Quarantined' ? 'Blocked' : i.outcome,
      policy: i.policy, at: i.at, open: i.status !== 'Resolved',
    }))
  const seeded = fits.filter((_, i) => f(i) || i === 0).filter((s) => !fromInbox.some((x) => x.policy === s.policy))
  return [...fromInbox, ...seeded]
}

/** Rules the device enforces itself (USB, clipboard, print…) need the agent; network rules don't. */
export const needsAgent = (p: DataPolicy) => p.type === 'Device control' || p.type === 'Data protection'

export function dataPolicies(d: InventoryDevice): DataPolicy[] {
  const via = d.groups[0] ?? 'All devices'
  const mac = tabOf(d) === 'macos'
  return [
    ...(mac ? [{ name: 'Finance USB storage', type: 'Device control' as const, mode: 'Block' as const, via }] : []),
    { name: 'Unsanctioned cloud uploads', type: 'Cloud access', mode: 'Block', via: 'All devices' },
    { name: 'Clipboard to browser', type: 'Data protection', mode: 'Warn', via },
    ...(mac ? [{ name: 'Sensitive print control', type: 'Data protection' as const, mode: 'Monitor' as const, via: 'All devices' }] : []),
    { name: 'Screenshots of managed apps', type: 'Data protection', mode: mac ? 'Off' : 'Block', via },
    { name: 'Gambling and malware sites', type: 'Web', mode: 'Block', via: 'All devices' },
  ]
}

export function deviceCloudApps(d: InventoryDevice): DeviceCloudApp[] {
  const f = seed(d.id)
  return [
    { name: 'Microsoft 365', category: 'Productivity', status: 'Sanctioned', lastUsed: '1h ago' },
    { name: 'Slack', category: 'Collaboration', status: 'Sanctioned', lastUsed: '3h ago' },
    { name: 'Google Drive (personal)', category: 'File sharing', status: 'Blocked', lastUsed: '20h ago' },
    ...(f(3) ? [{ name: 'WeTransfer', category: 'File sharing', status: 'Not reviewed' as const, lastUsed: '2d ago' }] : []),
    ...(f(4) ? [{ name: 'ChatGPT', category: 'Generative AI', status: 'Not reviewed' as const, lastUsed: '4h ago' }] : []),
  ]
}

/** Sensitive files the agent found on the device's own disk (endpoint discovery). */
export function deviceSensitiveFiles(d: InventoryDevice) {
  if (tabOf(d) !== 'macos' || !d.agentVersion) return null // needs the desktop agent
  const f = seed(d.id)
  return [
    { classifier: 'Customer PII', files: 12 + f(1) * 30 },
    { classifier: 'Financial records', files: 4 + f(2) * 9 },
    { classifier: 'Source code', files: f(5) ? 210 : 0 },
  ].filter((r) => r.files > 0)
}
