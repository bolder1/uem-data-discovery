// UEM revamp → Incidents (roadmap phase 2, journey J4). One inbox for what the
// old products each kept to themselves: device compliance, endpoint DLP, email,
// cloud apps and data scans. Devices are real seed-inventory devices, so a row
// links to the same device page the rest of the prototype uses.
import { INVENTORY_NOW, inventory } from './deviceInventory'

export const incidentSources = ['Device compliance', 'Endpoint DLP', 'Email', 'Cloud apps', 'Data scan'] as const
export type IncidentSource = (typeof incidentSources)[number]
export type Severity = 'Critical' | 'High' | 'Medium' | 'Low'
export const incidentStatuses = ['New', 'Investigating', 'Resolved'] as const
export type IncidentStatus = (typeof incidentStatuses)[number]

export interface Incident {
  id: string
  title: string
  source: IncidentSource
  severity: Severity
  status: IncidentStatus
  /** What the product did when it happened. */
  outcome: 'Blocked' | 'Quarantined' | 'Allowed with warning' | 'Logged'
  user?: string
  deviceId?: string
  /** Where it happened when it isn't a device: an app, a mailbox, a storage location. */
  location?: string
  policy: string
  classifier?: string
  /** Redacted, by design: the matched values never show. */
  evidence: string
  at: string
}

const hoursAgo = (h: number) => new Date(INVENTORY_NOW.getTime() - h * 3_600_000).toISOString()
const mac = inventory.filter((d) => d.platform === 'macOS')
const phone = inventory.filter((d) => d.platform !== 'macOS')
/** Endpoint DLP needs the agent, so those incidents only come from Macs that have it. */
const agentMac = mac.filter((d) => d.agentVersion)
const who = (i: number, list = mac) => list[i % list.length]

export const seedIncidents: Incident[] = [
  { id: 'INC-1042', title: 'Customer list uploaded to a personal Google Drive', source: 'Cloud apps', severity: 'Critical', status: 'New', outcome: 'Blocked', user: who(0).owner?.name, deviceId: who(0).id, location: 'Google Drive (personal)', policy: 'Unsanctioned cloud uploads', classifier: 'Customer PII', evidence: '1 file · 1,204 rows with name + email + phone', at: hoursAgo(1) },
  { id: 'INC-1041', title: 'Payroll file copied to a USB drive', source: 'Endpoint DLP', severity: 'High', status: 'New', outcome: 'Blocked', user: who(1, agentMac).owner?.name, deviceId: who(1, agentMac).id, policy: 'Finance USB storage', classifier: 'Financial records', evidence: 'payroll-q4.xlsx · salary column detected', at: hoursAgo(2) },
  { id: 'INC-1040', title: 'Public S3 bucket holds employee records', source: 'Data scan', severity: 'Critical', status: 'Investigating', outcome: 'Logged', location: 'AWS S3 · finance-exports', policy: 'Weekly PII scan', classifier: 'National ID', evidence: '2 files publicly readable · 312 national IDs', at: hoursAgo(6) },
  { id: 'INC-1039', title: 'External email with customer PII quarantined', source: 'Email', severity: 'High', status: 'New', outcome: 'Quarantined', user: who(2).owner?.name, location: 'Outbound mail', policy: 'Outbound mail with customer PII', classifier: 'Customer PII', evidence: '1 attachment · 48 customer records', at: hoursAgo(9) },
  { id: 'INC-1038', title: 'Encryption turned off on a company Mac', source: 'Device compliance', severity: 'High', status: 'Investigating', outcome: 'Logged', user: who(3).owner?.name, deviceId: who(3).id, policy: 'macOS Baseline', evidence: 'FileVault off since the last check-in', at: hoursAgo(14) },
  { id: 'INC-1037', title: 'Source code pasted into a web form', source: 'Endpoint DLP', severity: 'Medium', status: 'New', outcome: 'Allowed with warning', user: who(4, agentMac).owner?.name, deviceId: who(4, agentMac).id, policy: 'Clipboard to browser', classifier: 'Source code', evidence: '86 lines · repository header matched', at: hoursAgo(20) },
  { id: 'INC-1036', title: 'Phone has no passcode', source: 'Device compliance', severity: 'Medium', status: 'New', outcome: 'Logged', user: who(0, phone).owner?.name, deviceId: who(0, phone).id, policy: 'Default-iOS', evidence: 'Passcode not set', at: hoursAgo(26) },
  { id: 'INC-1035', title: 'Microsoft 365 opened from an unmanaged laptop', source: 'Cloud apps', severity: 'Low', status: 'Resolved', outcome: 'Allowed with warning', user: who(5).owner?.name, location: 'Microsoft 365', policy: 'Microsoft 365 from unmanaged devices', evidence: 'Read-only session granted', at: hoursAgo(40) },
  { id: 'INC-1034', title: 'Contract with national IDs sent to print', source: 'Endpoint DLP', severity: 'Medium', status: 'Resolved', outcome: 'Logged', user: who(6, agentMac).owner?.name, deviceId: who(6, agentMac).id, policy: 'Sensitive print control', classifier: 'National ID', evidence: '3 pages · 2 IDs matched', at: hoursAgo(96) },
  { id: 'INC-1033', title: 'SharePoint site shared with "Anyone with the link"', source: 'Data scan', severity: 'High', status: 'Resolved', outcome: 'Logged', location: 'SharePoint · Sales', policy: 'Monthly sharing review', classifier: 'Customer PII', evidence: '14 files exposed', at: hoursAgo(120) },
]

export const deviceName = (id?: string) => inventory.find((d) => d.id === id)?.name
