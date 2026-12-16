// UEM revamp → Home. One place that answers "are we covered, and what needs me now?"
// across devices, data and cloud apps. Device numbers come from the real seed
// inventory; incidents and cloud apps are seeded here until those modules exist.
import { deviceHealth, inventory } from './deviceInventory'
import { seedFindings } from './findings'
import { seedIncidents } from './incidents'
import { cloudApps } from './cloudApps'

export type Severity = 'critical' | 'high' | 'medium' | 'low'
export type AttentionSource = 'Devices' | 'Data' | 'Cloud apps' | 'Policies' | 'Enrollment'

export interface AttentionItem {
  id: string
  title: string
  detail: string
  source: AttentionSource
  severity: Severity
  /** How many things this item covers (devices, files, apps…). */
  count: number
  /** Hours since it first appeared. */
  ageHours: number
  /** Blocks people from working until someone acts (approval, lost device…). */
  blocking?: boolean
  to?: string
  cta: string
}

const health = inventory.map(deviceHealth)
const countHealth = (h: string) => health.filter((x) => x === h).length

export const posture = {
  devicesTotal: inventory.length,
  devicesCompliant: countHealth('Compliant'),
  devicesNotCompliant: countHealth('Not compliant'),
  devicesAtRisk: countHealth('At risk'),
  devicesSilent: countHealth('Not checked in'),
  openIncidents: seedIncidents.filter((i) => i.status !== 'Resolved').length,
  criticalIncidents: seedIncidents.filter((i) => i.status !== 'Resolved' && i.severity === 'Critical').length,
  sensitiveFiles: seedFindings.length,
  publicSensitiveFiles: seedFindings.filter((f) => f.publicAccess).length,
  cloudAppsDiscovered: cloudApps.length,
  cloudAppsUnreviewed: cloudApps.filter((a) => a.decision === 'Not reviewed').length,
}

export const attentionItems: AttentionItem[] = [
  {
    id: 'not-compliant',
    title: `${posture.devicesNotCompliant} devices are not compliant`,
    detail: 'Encryption or passcode is off, or the device is in Lost Mode',
    source: 'Devices',
    severity: 'high',
    count: posture.devicesNotCompliant,
    ageHours: 30,
    to: '/devices',
    cta: 'Review devices',
  },
  {
    id: 'public-files',
    title: `${posture.publicSensitiveFiles} files with sensitive data are public`,
    detail: 'Found in the last scan of connected storage',
    source: 'Data',
    severity: 'critical',
    count: posture.publicSensitiveFiles,
    ageHours: 6,
    to: '/data-discovery/results',
    cta: 'Review findings',
  },
  {
    id: 'approval',
    title: '1 device is waiting for approval',
    detail: 'Policies apply only after you approve it',
    source: 'Enrollment',
    severity: 'medium',
    count: 1,
    ageHours: 52,
    blocking: true,
    cta: 'Review request',
  },
  {
    id: 'usb-incidents',
    title: '3 USB copy attempts blocked on Finance laptops',
    detail: 'Matched the "Financial records" classifier',
    source: 'Policies',
    severity: 'high',
    count: 3,
    ageHours: 2,
    to: '/incidents?source=Endpoint+DLP',
    cta: 'Open incidents',
  },
  {
    id: 'silent',
    title: `${posture.devicesSilent} devices have not checked in for a week`,
    detail: 'Their status is the last one we know',
    source: 'Devices',
    severity: 'low',
    count: posture.devicesSilent,
    ageHours: 170,
    to: '/devices',
    cta: 'Review devices',
  },
  {
    id: 'cloud-unreviewed',
    title: `${posture.cloudAppsUnreviewed} new cloud apps are in use`,
    detail: 'Discovered from device traffic; not yet sanctioned or blocked',
    source: 'Cloud apps',
    severity: 'medium',
    count: posture.cloudAppsUnreviewed,
    ageHours: 20,
    to: '/cloud-apps?decision=Not+reviewed',
    cta: 'Review apps',
  },
]

/**
 * Orders the "Needs attention" list on Home. The top three are what an admin
 * sees without scrolling, so this decides what the product says matters most.
 */
const SEVERITY_RANK: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 }
/** Someone blocked for longer than this gets bumped one severity level. */
const BLOCKED_BUMP_HOURS = 24

export function rankAttention(items: AttentionItem[]): AttentionItem[] {
  // Mixed rule: severity first, but people kept waiting move up one level,
  // so a day-old approval sits with "high" instead of behind every "medium".
  const rank = (i: AttentionItem) =>
    Math.max(0, SEVERITY_RANK[i.severity] - (i.blocking && i.ageHours > BLOCKED_BUMP_HOURS ? 1 : 0))
  // Within a level: blocking first, then the oldest, so nothing waits forever.
  return [...items].sort(
    (a, b) => rank(a) - rank(b) || Number(!!b.blocking) - Number(!!a.blocking) || b.ageHours - a.ageHours,
  )
}

export interface SetupStep {
  id: string
  label: string
  /** What it shows once done (e.g. "Azure AD synced · 205 users"). */
  detail: string
  /** What to do, shown while it isn't done. */
  todo: string
  done: boolean
  to?: string
}

export const setupSteps: SetupStep[] = [
  { id: 'directory', label: 'Connect your directory', detail: 'Azure AD synced · 205 users', done: true , todo: 'Sync users and groups from Azure AD, Google or Okta' },
  { id: 'enroll-apple', label: 'Enroll Apple devices', detail: 'Apple Business Manager connected', done: true, to: '/devices' , todo: 'Connect Apple Business Manager to enroll iPhones, iPads and Macs' },
  { id: 'enroll-android', label: 'Enroll Android devices', detail: 'Zero-touch connected', done: true, to: '/devices' , todo: 'Set up zero-touch or a QR code for Android devices' },
  { id: 'enroll-windows', label: 'Enroll Windows devices', detail: 'Agent deployed to 50 devices', done: true, to: '/devices' , todo: 'Deploy the miniOrange agent to Windows laptops' },
  { id: 'policy', label: 'Apply your first policy', detail: 'Windows and Apple policies are live', done: true, to: '/policies/new' , todo: 'Start with a passcode rule or USB control' },
  { id: 'data-source', label: 'Connect a data source', detail: 'AWS S3 and SharePoint connected', done: true, to: '/data-discovery/sources' , todo: 'Scan storage like AWS S3 or SharePoint for sensitive files' },
  { id: 'cloud', label: 'Connect a cloud app', detail: 'See and control SaaS use, like Microsoft 365 or Google Workspace', done: false, to: '/cloud-apps' , todo: 'See and control SaaS use, like Microsoft 365 or Google Workspace' },
  { id: 'admins', label: 'Invite admins and set roles', detail: 'Give your security team their own access', done: false , todo: 'Give your security team their own access' },
]

export interface HomeEvent {
  id: string
  text: string
  who: string
  when: string
  source: AttentionSource
}

export const recentActivity: HomeEvent[] = [
  { id: 'e1', text: 'Blocked USB copy of payroll-q4.xlsx on FIN-LT-0142', who: 'Policy · Finance USB', when: '2h ago', source: 'Policies' },
  { id: 'e2', text: 'Scan finished on AWS S3 · 36 resources flagged', who: 'Scan job', when: '6h ago', source: 'Data' },
  { id: 'e3', text: 'Pushed "Company_Owned_2026" to 12 Android devices', who: 'gautam', when: '9h ago', source: 'Policies' },
  { id: 'e4', text: 'Enrolled MacBook Pro · ENG-MBP-0031', who: 'Apple Business Manager', when: '1d ago', source: 'Enrollment' },
  { id: 'e5', text: 'Discovered 9 new cloud apps from device traffic', who: 'Cloud discovery', when: '1d ago', source: 'Cloud apps' },
]
