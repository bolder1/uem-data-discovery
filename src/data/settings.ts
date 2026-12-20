// UEM revamp → Settings. Tenant-wide setup: the organization, who administers it,
// what it connects to, and how the agent gets onto devices. Seeded, prototype only.
import { INVENTORY_NOW, inventory } from './deviceInventory'

/** The signed-in admin in this prototype. */
export const ME = 'gautam'

const hoursAgo = (h: number) => new Date(INVENTORY_NOW.getTime() - h * 3_600_000).toISOString()

/* Organization */

export const regions = ['India (Mumbai)', 'Europe (Frankfurt)', 'United States (Virginia)', 'Singapore'] as const

export const orgProfile = { name: 'Acme Corp', domain: 'acme.com', region: 'India (Mumbai)' as (typeof regions)[number] }

export const residency = {
  region: 'India (Mumbai)',
  stored: ['Device inventory and check-ins', 'Incidents and evidence', 'Audit log', 'Scan results'],
  note: 'Set when the tenant was created. To move it, contact miniOrange support.',
}

export const sessionTimeouts = ['15 minutes', '30 minutes', '1 hour', '4 hours', '8 hours'] as const
export const sessionDefaults = { timeout: '1 hour' as (typeof sessionTimeouts)[number], adminMfa: true }

/* Admins and roles */

export const roles = ['Super admin', 'IT admin', 'Security analyst', 'Help desk', 'Auditor (read-only)'] as const
export type Role = (typeof roles)[number]

export const roleDetails: Record<Role, { summary: string; can: string[]; cannot?: string[] }> = {
  'Super admin': {
    summary: 'Everything, including admins, billing and tenant settings.',
    can: ['Manage admins and roles', 'Change organization settings', 'Approve wipes, deletes and block rules', 'Everything other roles can do'],
  },
  'IT admin': {
    summary: 'Runs devices, apps and device policies.',
    can: ['Enroll, lock and wipe devices', 'Create and assign device policies', 'Deploy apps and the agent'],
    cannot: ['Manage admins', 'Change data protection rules'],
  },
  'Security analyst': {
    summary: 'Owns data protection and works incidents.',
    can: ['Triage and resolve incidents', 'Create DLP, cloud app and email rules', 'Run data scans'],
    cannot: ['Wipe devices', 'Manage admins'],
  },
  'Help desk': {
    summary: 'Day-to-day device support for users.',
    can: ['View devices and users', 'Lock a device, clear a passcode, locate', 'Resend enrollment invites'],
    cannot: ['Wipe devices', 'Change policies'],
  },
  'Auditor (read-only)': {
    summary: 'Sees everything, changes nothing.',
    can: ['View every page and the audit log', 'Export reports'],
    cannot: ['Make any change'],
  },
}

export type MfaState = 'On' | 'Not set up'

export interface Admin {
  id: string
  name: string
  email: string
  role: Role
  title: string
  lastActive: string
  mfa: MfaState
}

export const admins: Admin[] = [
  { id: 'a-gautam', name: 'gautam', email: 'gautam@acme.com', role: 'Super admin', title: 'Signed in', lastActive: hoursAgo(0), mfa: 'On' },
  { id: 'a-arjun', name: 'Arjun Mehta', email: 'arjun.mehta@acme.com', role: 'IT admin', title: 'IT lead', lastActive: hoursAgo(3), mfa: 'On' },
  { id: 'a-ravi', name: 'Ravi Kulkarni', email: 'ravi.kulkarni@acme.com', role: 'IT admin', title: 'IT admin', lastActive: hoursAgo(1), mfa: 'On' },
  { id: 'a-meera', name: 'Meera Iyer', email: 'meera.iyer@acme.com', role: 'Security analyst', title: 'Security analyst', lastActive: hoursAgo(5), mfa: 'On' },
  { id: 'a-kabir', name: 'Kabir Nair', email: 'kabir.nair@acme.com', role: 'Help desk', title: 'Help desk', lastActive: hoursAgo(26), mfa: 'Not set up' },
  { id: 'a-tara', name: 'Tara Bose', email: 'tara.bose@acme.com', role: 'Auditor (read-only)', title: 'External auditor', lastActive: hoursAgo(24 * 9), mfa: 'On' },
]

export interface Approval {
  id: string
  action: string
  target: string
  requestedBy: string
  at: string
  reason: string
}

export const pendingApprovals: Approval[] = [
  { id: 'ap-1', action: 'Wipe device', target: inventory.find((d) => d.platform === 'macOS' && d.owner)?.name ?? 'A company Mac', requestedBy: 'Ravi Kulkarni', at: hoursAgo(0.8), reason: 'Reported stolen at Pune HQ' },
  { id: 'ap-2', action: 'Delete policy', target: 'Screenshots of managed apps', requestedBy: 'Meera Iyer', at: hoursAgo(4), reason: 'Replaced by the new screenshot rule' },
]

/* Integrations */

export type IntegrationStatus = 'Connected' | 'Needs attention' | 'Not connected'
export const INTEGRATION_DOT: Record<IntegrationStatus, string> = {
  Connected: 'bg-success-500 idp:bg-brand',
  'Needs attention': 'bg-warning-500 idp:bg-gray-500',
  'Not connected': 'bg-gray-400',
}

export interface Integration {
  id: string
  name: string
  group: string
  summary: string
  status: IntegrationStatus
  detail?: string
  /** Opens a page in this prototype instead of a connect flow. */
  manageTo?: string
}

export const integrationGroups = ['Identity', 'SIEM & logging', 'Ticketing', 'Messaging', 'Webhooks'] as const

export const integrations: Integration[] = [
  { id: 'entra', name: 'Microsoft Entra ID', group: 'Identity', summary: 'Sync users and groups', status: 'Connected', detail: 'Synced 36 minutes ago', manageTo: '/people/directory' },
  { id: 'google', name: 'Google Workspace', group: 'Identity', summary: 'Sync users and organizational units', status: 'Not connected', manageTo: '/people/directory' },
  { id: 'okta', name: 'Okta', group: 'Identity', summary: 'Sync users and groups through SCIM', status: 'Not connected', manageTo: '/people/directory' },
  { id: 'splunk', name: 'Splunk', group: 'SIEM & logging', summary: 'Send incidents and the audit log', status: 'Connected', detail: 'HTTP Event Collector · last event 2m ago' },
  { id: 'sentinel', name: 'Microsoft Sentinel', group: 'SIEM & logging', summary: 'Send incidents to a Log Analytics workspace', status: 'Not connected' },
  { id: 'syslog', name: 'Syslog', group: 'SIEM & logging', summary: 'Stream events to any syslog server', status: 'Needs attention', detail: 'logs.acme.com:6514 refused the last 3 attempts' },
  { id: 'servicenow', name: 'ServiceNow', group: 'Ticketing', summary: 'Open a ticket for new high-severity incidents', status: 'Not connected' },
  { id: 'jira', name: 'Jira', group: 'Ticketing', summary: 'Open an issue for new incidents', status: 'Not connected' },
  { id: 'slack', name: 'Slack', group: 'Messaging', summary: 'Post critical incidents to a channel', status: 'Connected', detail: 'Posting to #sec-alerts' },
  { id: 'teams', name: 'Microsoft Teams', group: 'Messaging', summary: 'Post critical incidents to a channel', status: 'Not connected' },
  { id: 'webhook', name: 'Webhooks', group: 'Webhooks', summary: 'Send events to your own endpoint as JSON', status: 'Not connected' },
]

/* Agent deployment */

const versionKey = (v: string) => v.split('.').map((n) => n.padStart(3, '0')).join('.')
export const compareVersions = (a: string, b: string) => versionKey(a).localeCompare(versionKey(b))

/** Fleet versions, newest first. The newest one seen is the current release. */
export const fleetVersions = Object.entries(
  inventory.reduce<Record<string, number>>((m, d) => {
    if (d.agentVersion) m[d.agentVersion] = (m[d.agentVersion] ?? 0) + 1
    return m
  }, {}),
)
  .map(([version, devices]) => ({ version, devices }))
  .sort((a, b) => compareVersions(b.version, a.version))

export const CURRENT_AGENT = fleetVersions[0]?.version ?? '4.8.8'
export const agentReleasedAt = hoursAgo(24 * 12)
export const devicesWithAgent = inventory.filter((d) => d.agentVersion).length
export const fleetSize = inventory.length

export interface AgentPackage {
  os: 'Windows' | 'macOS' | 'Linux'
  formats: string
  size: string
  command: string
  note: string
}

export const agentPackages: AgentPackage[] = [
  {
    os: 'Windows', formats: 'MSI · 64-bit', size: '48 MB', note: 'Deploy with Intune, Group Policy or SCCM.',
    command: `msiexec /i miniorange-agent-${CURRENT_AGENT}-x64.msi /qn TENANT=acme ENROLL_TOKEN=<token>`,
  },
  {
    os: 'macOS', formats: 'PKG · Apple silicon and Intel', size: '36 MB', note: 'Push from Apps, or install by hand.',
    command: `sudo installer -pkg miniorange-agent-${CURRENT_AGENT}.pkg -target / && sudo miniorange-agent enroll --tenant acme --token <token>`,
  },
  {
    os: 'Linux', formats: 'deb · rpm', size: '31 MB', note: 'Ubuntu 20.04+, Debian 11+, RHEL 8+.',
    command: `curl -fsSL https://agent.miniorange.com/install.sh | sudo bash -s -- --tenant acme --token <token>`,
  },
]
