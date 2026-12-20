// UEM revamp → Reports. The built-in report catalogue, plus the reports an admin
// has scheduled for delivery. Report pages compute their numbers from the same
// seeds the rest of the prototype uses (devices, incidents, cloud apps, findings),
// so a report never disagrees with the screen it summarises.
import { useSyncExternalStore } from 'react'

export const reportAreas = ['Devices', 'Data', 'Incidents', 'Cloud apps', 'Compliance benchmarks'] as const
export type ReportArea = (typeof reportAreas)[number]

export interface ReportDef {
  id: string
  name: string
  area: ReportArea
  description: string
  /** Last time the report was generated (on demand or on a schedule). */
  lastRun: string
}

export const reports: ReportDef[] = [
  { id: 'inventory', name: 'Device inventory', area: 'Devices', description: 'Every enrolled device with its platform, owner, OS version and last check-in.', lastRun: '2026-12-15T09:00:00Z' },
  { id: 'compliance', name: 'Device compliance', area: 'Devices', description: 'Which devices meet policy, which are at risk, and why.', lastRun: '2026-12-16T06:00:00Z' },
  { id: 'encryption', name: 'Encryption status', area: 'Devices', description: 'Devices with disk encryption off, by platform.', lastRun: '2026-12-14T06:00:00Z' },
  { id: 'inactive-devices', name: 'Inactive devices', area: 'Devices', description: 'Devices that have not checked in for more than 7 days.', lastRun: '2026-12-09T06:00:00Z' },
  { id: 'sensitive-files', name: 'Sensitive files by classifier', area: 'Data', description: 'Files found by data scans, grouped by what they contain.', lastRun: '2026-12-12T11:20:00Z' },
  { id: 'public-exposure', name: 'Public exposure', area: 'Data', description: 'Sensitive files that anyone with a link, or anyone at all, can read.', lastRun: '2026-12-12T11:20:00Z' },
  { id: 'incidents-by-source', name: 'Incidents by source and severity', area: 'Incidents', description: 'Where incidents come from and how serious they are.', lastRun: '2026-12-16T07:00:00Z' },
  { id: 'top-users', name: 'Top users by incidents', area: 'Incidents', description: 'People involved in the most incidents, with their worst severity.', lastRun: '2026-12-15T07:00:00Z' },
  { id: 'shadow-it', name: 'Shadow IT', area: 'Cloud apps', description: 'Cloud apps in use that nobody has sanctioned, riskiest first.', lastRun: '2026-12-16T05:30:00Z' },
  { id: 'uploads-by-app', name: 'Uploads by app', area: 'Cloud apps', description: 'How much data went to each cloud app in the last 30 days.', lastRun: '2026-12-13T05:30:00Z' },
  { id: 'cis-windows', name: 'CIS Level 1 · Windows', area: 'Compliance benchmarks', description: 'Windows devices checked against the CIS Level 1 benchmark.', lastRun: '2026-12-11T02:00:00Z' },
  { id: 'cis-macos', name: 'CIS Level 1 · macOS', area: 'Compliance benchmarks', description: 'Macs checked against the CIS Level 1 benchmark.', lastRun: '2026-12-11T02:00:00Z' },
]

export const reportById = (id?: string | null) => reports.find((r) => r.id === id)

/* ── Benchmark controls (seeded; there is no live benchmark engine yet) ── */

export interface BenchmarkControl { id: string; title: string; passing: number; failing: number }

export const benchmarkControls: Record<'cis-windows' | 'cis-macos', BenchmarkControl[]> = {
  'cis-windows': [
    { id: '1.1.1', title: 'Enforce password history is 24 or more', passing: 61, failing: 3 },
    { id: '1.1.4', title: 'Minimum password length is 14 or more', passing: 52, failing: 12 },
    { id: '2.3.1.1', title: 'Guest account is disabled', passing: 64, failing: 0 },
    { id: '9.1.1', title: 'Domain firewall is on', passing: 63, failing: 1 },
    { id: '18.9.11', title: 'BitLocker protects the OS drive', passing: 58, failing: 6 },
    { id: '18.9.47', title: 'Microsoft Defender real-time protection is on', passing: 64, failing: 0 },
    { id: '18.9.102', title: 'Automatic updates are installed on a schedule', passing: 49, failing: 15 },
    { id: '19.1.3.1', title: 'Screen saver locks after 15 minutes', passing: 55, failing: 9 },
  ],
  'cis-macos': [
    { id: '1.1', title: 'All available software updates are installed', passing: 118, failing: 41 },
    { id: '2.3.1', title: 'Screen saver starts after 20 minutes or less', passing: 150, failing: 9 },
    { id: '2.5.1', title: 'FileVault is on', passing: 146, failing: 13 },
    { id: '2.5.2.1', title: 'Gatekeeper is on', passing: 159, failing: 0 },
    { id: '2.5.2.2', title: 'Firewall is on', passing: 137, failing: 22 },
    { id: '2.11.1', title: 'Password is required after sleep', passing: 155, failing: 4 },
    { id: '3.3', title: 'Install logs are kept for 365 days', passing: 101, failing: 58 },
    { id: '5.1.1', title: 'System Integrity Protection is on', passing: 159, failing: 0 },
  ],
}

/* ── Scheduled reports (prototype memory; gone on reload) ── */

export const frequencies = ['Daily', 'Weekly', 'Monthly'] as const
export type Frequency = (typeof frequencies)[number]
export type RunStatus = 'Delivered' | 'Failed' | 'Not run yet'
// IDP: Delivered is brand; Failed stays red (a failure).
export const RUN_STATUS_DOT: Record<RunStatus, string> = { Delivered: 'bg-success-500 idp:bg-brand', Failed: 'bg-danger-500', 'Not run yet': 'bg-gray-400' }
export type ReportFormat = 'PDF' | 'CSV'

export interface ScheduledReport {
  id: string
  reportId: string
  frequency: Frequency
  /** Weekly: a weekday. Monthly: "1", "15" or "Last day". Daily: unused. */
  day?: string
  /** 24h "HH:MM", tenant time. */
  time: string
  format: ReportFormat
  recipients: string[]
  nextRun: string
  lastStatus: RunStatus
  lastRunAt?: string
  paused: boolean
  createdBy: string
  createdAt: string
  /** Set when changed in this session, so the page can show the audit stamp. */
  changed?: { at: string; by: string; what: string }
  /** True for schedules created in this session (kept in new-tenant mode). */
  local?: boolean
}

export const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const

const seedSchedules: ScheduledReport[] = [
  { id: 'sch-1', reportId: 'compliance', frequency: 'Weekly', day: 'Monday', time: '09:00', format: 'PDF', recipients: ['security-team@acme.com', 'gautam@acme.com'], nextRun: '2026-12-21T09:00:00Z', lastStatus: 'Delivered', lastRunAt: '2026-12-14T09:00:00Z', paused: false, createdBy: 'gautam', createdAt: '2026-09-02T10:00:00Z' },
  { id: 'sch-2', reportId: 'incidents-by-source', frequency: 'Daily', time: '07:00', format: 'PDF', recipients: ['soc@acme.com'], nextRun: '2026-12-17T07:00:00Z', lastStatus: 'Delivered', lastRunAt: '2026-12-16T07:00:00Z', paused: false, createdBy: 'meera', createdAt: '2026-10-11T08:30:00Z' },
  { id: 'sch-3', reportId: 'shadow-it', frequency: 'Weekly', day: 'Friday', time: '16:00', format: 'CSV', recipients: ['meera@acme.com', 'it-leads@acme.com', 'ravi@acme.com'], nextRun: '2026-12-18T16:00:00Z', lastStatus: 'Failed', lastRunAt: '2026-12-11T16:00:00Z', paused: false, createdBy: 'meera', createdAt: '2026-11-03T12:00:00Z' },
  { id: 'sch-4', reportId: 'cis-macos', frequency: 'Monthly', day: '1', time: '06:00', format: 'PDF', recipients: ['audit@acme.com'], nextRun: '2027-01-01T06:00:00Z', lastStatus: 'Delivered', lastRunAt: '2026-12-01T06:00:00Z', paused: false, createdBy: 'arjun', createdAt: '2026-06-20T09:00:00Z' },
  { id: 'sch-5', reportId: 'inactive-devices', frequency: 'Weekly', day: 'Wednesday', time: '09:00', format: 'CSV', recipients: ['helpdesk@acme.com'], nextRun: '2026-12-23T09:00:00Z', lastStatus: 'Delivered', lastRunAt: '2026-12-09T09:00:00Z', paused: true, createdBy: 'ravi', createdAt: '2026-08-14T15:00:00Z' },
  { id: 'sch-6', reportId: 'public-exposure', frequency: 'Daily', time: '08:00', format: 'PDF', recipients: ['security-team@acme.com'], nextRun: '2026-12-17T08:00:00Z', lastStatus: 'Not run yet', paused: false, createdBy: 'gautam', createdAt: '2026-12-15T17:40:00Z' },
]

/** Next time a schedule fires after `from`, in the admin's own time (shown the same way). */
export function nextRunFrom(s: Pick<ScheduledReport, 'frequency' | 'day' | 'time'>, from = new Date()): string {
  const [h, m] = s.time.split(':').map(Number)
  const at = new Date(from.getFullYear(), from.getMonth(), from.getDate(), h, m)
  if (s.frequency === 'Daily') {
    if (at <= from) at.setDate(at.getDate() + 1)
  } else if (s.frequency === 'Weekly') {
    const want = (weekdays.indexOf((s.day ?? 'Monday') as (typeof weekdays)[number]) + 1) % 7 // JS: Sunday = 0
    while (at.getDay() !== want || at <= from) at.setDate(at.getDate() + 1)
  } else {
    const dayOf = (y: number, mo: number) => (s.day === 'Last day' ? new Date(y, mo + 1, 0).getDate() : Number(s.day ?? '1'))
    at.setDate(dayOf(at.getFullYear(), at.getMonth()))
    if (at <= from) {
      at.setDate(1)
      at.setMonth(at.getMonth() + 1)
      at.setDate(dayOf(at.getFullYear(), at.getMonth()))
    }
  }
  return at.toISOString()
}

export function cadenceLabel(s: Pick<ScheduledReport, 'frequency' | 'day' | 'time'>) {
  if (s.frequency === 'Daily') return `Daily · ${s.time}`
  if (s.frequency === 'Weekly') return `Weekly · ${s.day?.slice(0, 3)} ${s.time}`
  return `Monthly · ${s.day === 'Last day' ? 'last day' : `day ${s.day}`} ${s.time}`
}

let schedules = seedSchedules
const listeners = new Set<() => void>()
const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb) } }
const emit = () => listeners.forEach((l) => l())

export function useScheduledReports() {
  return useSyncExternalStore(subscribe, () => schedules)
}

export function addSchedule(s: ScheduledReport) {
  schedules = [s, ...schedules]
  emit()
}

export function updateSchedule(id: string, patch: Partial<ScheduledReport>) {
  schedules = schedules.map((s) => (s.id === id ? { ...s, ...patch } : s))
  emit()
}
