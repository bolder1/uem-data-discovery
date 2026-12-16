// UEM revamp → Reports → Audit log. Every admin action across the console, with
// the values before and after. Read-only by design: nothing here can be edited or
// deleted. Sensitive values (secrets, matched content) are stored redacted.
// Names and policies match the rest of the prototype (gautam, meera, ravi, arjun;
// "Finance USB storage", "Unsanctioned cloud uploads", …).

export const auditSources = ['Policies', 'Devices', 'Cloud apps', 'Incidents', 'Quarantine', 'Reports', 'Settings'] as const
export type AuditSource = (typeof auditSources)[number]

export const auditAdmins = ['gautam', 'meera', 'ravi', 'arjun'] as const

export interface AuditChange {
  field: string
  before?: string
  after?: string
  /** Value is never shown, only that it changed. */
  sensitive?: boolean
}

export interface AuditEntry {
  id: string
  at: string
  who: string
  action: string
  target: string
  source: AuditSource
  ip: string
  changes?: AuditChange[]
}

/** Prototype "now" for the log, so date ranges don't drift between sessions. */
export const AUDIT_NOW = new Date('2026-12-16T10:00:00Z')

const IP: Record<string, string> = { gautam: '103.21.58.14', meera: '49.36.112.7', ravi: '122.161.40.92', arjun: '157.32.8.201' }

type Seed = [at: string, who: string, action: string, target: string, source: AuditSource, changes?: AuditChange[]]

const seeds: Seed[] = [
  ['2026-12-16T09:42:00Z', 'meera', 'Released quarantined email', 'Q3 renewal pricing for Northwind', 'Quarantine', [{ field: 'State', before: 'Held', after: 'Released' }, { field: 'Matched values', sensitive: true }]],
  ['2026-12-16T09:10:00Z', 'gautam', 'Changed incident status', 'INC-1040', 'Incidents', [{ field: 'Status', before: 'New', after: 'Investigating' }]],
  ['2026-12-16T08:55:00Z', 'arjun', 'Sent device command', 'Lock · MacBook Pro 14" (Rohit Mehta)', 'Devices', [{ field: 'Command', after: 'Lock device' }, { field: 'Unlock PIN', sensitive: true }]],
  ['2026-12-16T08:20:00Z', 'meera', 'Blocked cloud app', 'WeTransfer', 'Cloud apps', [{ field: 'Decision', before: 'Not reviewed', after: 'Blocked' }]],
  ['2026-12-15T17:40:00Z', 'gautam', 'Scheduled report', 'Public exposure · daily', 'Reports', [{ field: 'Recipients', after: 'security-team@acme.com' }, { field: 'Frequency', after: 'Daily · 08:00' }]],
  ['2026-12-15T16:05:00Z', 'ravi', 'Paused scheduled report', 'Inactive devices · weekly', 'Reports', [{ field: 'State', before: 'Active', after: 'Paused' }]],
  ['2026-12-15T14:30:00Z', 'meera', 'Edited policy', 'Outbound mail with customer PII', 'Policies', [{ field: 'Action', before: 'Warn sender', after: 'Quarantine' }, { field: 'Hold for', before: '14 days', after: '30 days' }]],
  ['2026-12-15T11:12:00Z', 'arjun', 'Rotated API key', 'Microsoft 365 connector', 'Settings', [{ field: 'Client secret', sensitive: true }, { field: 'Expires', before: 'Jan 10, 2027', after: 'Dec 15, 2027' }]],
  ['2026-12-15T10:02:00Z', 'gautam', 'Deleted quarantined file', 'cardholder-batch-04.csv', 'Quarantine', [{ field: 'State', before: 'Held', after: 'Deleted permanently' }]],
  ['2026-12-14T18:45:00Z', 'ravi', 'Retired device', 'iPad (10th gen) · Kiosk 3', 'Devices', [{ field: 'Enrollment', before: 'Enrolled', after: 'Retired' }]],
  ['2026-12-14T15:20:00Z', 'meera', 'Sanctioned cloud app', 'Figma', 'Cloud apps', [{ field: 'Decision', before: 'Not reviewed', after: 'Sanctioned' }]],
  ['2026-12-14T09:00:00Z', 'gautam', 'Resolved incident', 'INC-1033', 'Incidents', [{ field: 'Status', before: 'Investigating', after: 'Resolved' }, { field: 'Note', after: 'Sharing link removed by site owner' }]],
  ['2026-12-13T13:15:00Z', 'arjun', 'Invited admin', 'ravi@acme.com', 'Settings', [{ field: 'Role', after: 'Device admin' }]],
  ['2026-12-12T16:40:00Z', 'ravi', 'Wiped device', 'iPhone 14 (Sneha Iyer)', 'Devices', [{ field: 'Command', after: 'Erase all content' }, { field: 'Reason', after: 'Reported lost' }]],
  ['2026-12-12T11:20:00Z', 'gautam', 'Ran data scan', 'Weekly PII scan', 'Policies', [{ field: 'Result', after: '42 files found · 2 public' }]],
  ['2026-12-11T10:05:00Z', 'meera', 'Edited classifier', 'Customer PII', 'Policies', [{ field: 'Minimum matches', before: '5', after: '10' }, { field: 'Sample patterns', sensitive: true }]],
  ['2026-12-10T10:30:00Z', 'gautam', 'Edited policy', 'Finance USB storage', 'Policies', [{ field: 'Assigned to', before: 'Finance laptops', after: 'Finance laptops, Engineering Macs' }, { field: 'Exception', before: 'None', after: 'Company-encrypted drives allowed' }]],
  ['2026-12-10T09:58:00Z', 'gautam', 'Changed incident status', 'INC-1041', 'Incidents', [{ field: 'Status', before: 'New', after: 'Investigating' }]],
  ['2026-12-09T17:22:00Z', 'arjun', 'Changed setting', 'Session timeout', 'Settings', [{ field: 'Admin session timeout', before: '8 hours', after: '1 hour' }]],
  ['2026-12-09T14:00:00Z', 'ravi', 'Sent device command', 'Restart · 12 devices in Shared kiosks', 'Devices', [{ field: 'Command', after: 'Restart' }]],
  ['2026-12-08T15:20:00Z', 'meera', 'Edited policy', 'Unsanctioned cloud uploads', 'Policies', [{ field: 'Apps', before: 'Google Drive (personal)', after: 'Google Drive (personal), Dropbox (personal)' }, { field: 'Mode', before: 'Monitor', after: 'Block' }]],
  ['2026-12-08T09:40:00Z', 'meera', 'Released quarantined file', 'board-deck-draft.pptx', 'Quarantine', [{ field: 'State', before: 'Held', after: 'Released' }]],
  ['2026-12-07T12:10:00Z', 'gautam', 'Created policy', 'Clipboard to browser', 'Policies', [{ field: 'Mode', after: 'Warn' }, { field: 'Assigned to', after: 'Engineering Macs' }]],
  ['2026-12-06T10:00:00Z', 'arjun', 'Connected app', 'Microsoft 365', 'Settings', [{ field: 'Scopes', after: 'OneDrive, SharePoint, Exchange, Teams' }, { field: 'Client secret', sensitive: true }]],
  ['2026-12-05T16:30:00Z', 'ravi', 'Moved devices', '8 devices to Remote workers', 'Devices', [{ field: 'Group', before: 'Default-macOS', after: 'Remote workers' }]],
  ['2026-12-04T11:45:00Z', 'meera', 'Blocked cloud app', 'Dropbox (personal)', 'Cloud apps', [{ field: 'Decision', before: 'Not reviewed', after: 'Blocked' }]],
  ['2026-12-03T09:40:00Z', 'meera', 'Created policy', 'Outbound mail with customer PII', 'Policies', [{ field: 'Action', after: 'Warn sender' }, { field: 'Assigned to', after: 'All users' }]],
  ['2026-12-02T14:12:00Z', 'gautam', 'Exported report', 'Device compliance', 'Reports', [{ field: 'Format', after: 'PDF' }]],
  ['2026-12-01T16:45:00Z', 'meera', 'Edited policy', 'Clipboard to browser', 'Policies', [{ field: 'Mode', before: 'Monitor', after: 'Warn' }]],
  ['2026-11-30T10:20:00Z', 'arjun', 'Changed setting', 'Admin sign-in', 'Settings', [{ field: 'Multi-factor', before: 'Optional', after: 'Required' }]],
  ['2026-11-28T08:10:00Z', 'gautam', 'Edited policy', 'Bluetooth file transfer', 'Policies', [{ field: 'Mode', before: 'Warn', after: 'Block' }]],
  ['2026-11-27T13:00:00Z', 'ravi', 'Enrolled devices', '24 devices via Apple Business Manager', 'Devices', [{ field: 'Assigned profile', after: 'Engineering baseline' }]],
  ['2026-11-25T15:35:00Z', 'meera', 'Sanctioned cloud app', 'GitHub', 'Cloud apps', [{ field: 'Decision', before: 'Not reviewed', after: 'Sanctioned' }]],
  ['2026-11-24T09:15:00Z', 'gautam', 'Changed incident status', 'INC-1035', 'Incidents', [{ field: 'Status', before: 'New', after: 'Resolved' }]],
  ['2026-11-22T12:00:00Z', 'meera', 'Created policy', 'Sensitive print control', 'Policies', [{ field: 'Mode', after: 'Monitor' }, { field: 'Assigned to', after: 'All devices' }]],
  ['2026-11-21T10:40:00Z', 'arjun', 'Removed admin', 'contractor-ops@acme.com', 'Settings', [{ field: 'Role', before: 'Read-only', after: 'None' }]],
  ['2026-11-20T09:00:00Z', 'gautam', 'Edited policy', 'BYOD', 'Policies', [{ field: 'Sign-in restriction', before: 'Off', after: 'On' }]],
  ['2026-11-19T11:05:00Z', 'meera', 'Created policy', 'Microsoft 365 from unmanaged devices', 'Policies', [{ field: 'Access', after: 'Read-only in browser' }]],
  ['2026-11-18T14:25:00Z', 'ravi', 'Sent device command', 'Update OS · 31 Macs', 'Devices', [{ field: 'Target version', after: 'macOS 26.6.2' }]],
  ['2026-11-17T08:30:00Z', 'arjun', 'Changed setting', 'Data retention', 'Settings', [{ field: 'Keep incidents for', before: '180 days', after: '365 days' }]],
]

export const auditLog: AuditEntry[] = seeds.map(([at, who, action, target, source, changes], i) => ({
  id: `AUD-${String(5400 - i)}`,
  at, who, action, target, source, changes,
  ip: IP[who] ?? '—',
}))
