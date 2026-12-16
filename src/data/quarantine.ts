// UEM revamp → Incidents → Quarantine. Outbound emails and files a policy held
// back instead of letting through. An admin releases (delivers) or deletes each.
// Matched values are never stored here, only the classifier and a count.
// People and devices are the same seed-inventory ones incidents use.
import { INVENTORY_NOW, inventory } from './deviceInventory'

export type QuarantineKind = 'Email' | 'File'
export type QuarantineChannel = 'Outbound mail' | 'Endpoint DLP' | 'Cloud apps'

export interface QuarantineItem {
  id: string
  kind: QuarantineKind
  channel: QuarantineChannel
  /** Email subject or file name. */
  item: string
  /** Recipients for an email; where the file was going for a file. */
  destination: string
  user: string
  policy: string
  classifier: string
  matches: number
  heldAt: string
  /** Held items are deleted automatically after this. */
  expiresAt: string
  incidentId?: string
}

const HOLD_DAYS = 30
const hoursAgo = (h: number) => new Date(INVENTORY_NOW.getTime() - h * 3_600_000)
const held = (h: number) => {
  const at = hoursAgo(h)
  return { heldAt: at.toISOString(), expiresAt: new Date(at.getTime() + HOLD_DAYS * 86_400_000).toISOString() }
}
const mac = inventory.filter((d) => d.platform === 'macOS')
const agentMac = mac.filter((d) => d.agentVersion)
const person = (i: number, list = mac) => list[i % list.length].owner?.name ?? 'Unassigned'

export const seedQuarantine: QuarantineItem[] = [
  { id: 'q-01', kind: 'Email', channel: 'Outbound mail', item: 'Customer list for the Q4 campaign', destination: 'partner@brightlane.io', user: person(2), policy: 'Outbound mail with customer PII', classifier: 'Customer PII', matches: 48, ...held(9), incidentId: 'INC-1039' },
  { id: 'q-02', kind: 'File', channel: 'Cloud apps', item: 'customers-2026.xlsx', destination: 'Google Drive (personal)', user: person(0), policy: 'Unsanctioned cloud uploads', classifier: 'Customer PII', matches: 1204, ...held(1), incidentId: 'INC-1042' },
  { id: 'q-03', kind: 'File', channel: 'Endpoint DLP', item: 'payroll-q4.xlsx', destination: 'USB drive · SanDisk 64 GB', user: person(1, agentMac), policy: 'Finance USB storage', classifier: 'Financial records', matches: 212, ...held(2), incidentId: 'INC-1041' },
  { id: 'q-04', kind: 'Email', channel: 'Outbound mail', item: 'Re: claim documents for policy holder', destination: 'claims@outlook.com', user: person(7), policy: 'Outbound mail with customer PII', classifier: 'National ID', matches: 3, ...held(30) },
  { id: 'q-05', kind: 'Email', channel: 'Outbound mail', item: 'Invoice batch with card details', destination: 'accounts@vendorhub.net', user: person(9), policy: 'Outbound mail with customer PII', classifier: 'Payment card', matches: 17, ...held(52) },
  { id: 'q-06', kind: 'File', channel: 'Cloud apps', item: 'roadmap-2027-internal.pdf', destination: 'WeTransfer', user: person(4), policy: 'Unsanctioned cloud uploads', classifier: 'Confidential', matches: 1, ...held(75) },
  { id: 'q-07', kind: 'File', channel: 'Endpoint DLP', item: 'bank-reconciliation-nov.csv', destination: 'USB drive · Kingston 32 GB', user: person(3, agentMac), policy: 'Finance USB storage', classifier: 'Financial records', matches: 96, ...held(120) },
  { id: 'q-08', kind: 'File', channel: 'Cloud apps', item: 'employee-records-2026.xlsx', destination: 'Dropbox (personal)', user: person(11), policy: 'Unsanctioned cloud uploads', classifier: 'National ID', matches: 312, ...held(190) },
  { id: 'q-09', kind: 'Email', channel: 'Outbound mail', item: 'Patient summary for referral', destination: 'dr.kapoor@gmail.com', user: person(13), policy: 'Outbound mail with customer PII', classifier: 'Health records', matches: 6, ...held(260) },
  { id: 'q-10', kind: 'File', channel: 'Endpoint DLP', item: 'deploy-keys.txt', destination: 'USB drive · Unknown vendor', user: person(5, agentMac), policy: 'Finance USB storage', classifier: 'Credentials', matches: 4, ...held(410) },
  { id: 'q-11', kind: 'Email', channel: 'Outbound mail', item: 'Updated salary bands', destination: 'recruiter@talentbridge.co', user: person(15), policy: 'Outbound mail with customer PII', classifier: 'Financial records', matches: 22, ...held(600) },
  { id: 'q-12', kind: 'File', channel: 'Cloud apps', item: 'source-snapshot.zip', destination: 'Smallpdf', user: person(6), policy: 'Unsanctioned cloud uploads', classifier: 'Source code', matches: 1, ...held(680) },
]

export const QUARANTINE_NOW = INVENTORY_NOW
export const QUARANTINE_HOLD_DAYS = HOLD_DAYS
