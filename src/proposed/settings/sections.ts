// Organisation settings for the Proposed console: the sections and every field, as data.
// The fields are invented for the prototype but follow what a UEM console carries.
import { deviceGroups } from '@/data/profiles'

export type SectionId =
  | 'general'
  | 'enrollment'
  | 'device-defaults'
  | 'compliance'
  | 'notifications'
  | 'portal'
  | 'admins'
  | 'integrations'

export type SettingValue = string | number | boolean | string[]

export interface Option {
  value: string
  label: string
}

export interface SettingField {
  key: string
  section: SectionId
  label: string
  kind: 'text' | 'number' | 'toggle' | 'select' | 'multiselect' | 'readonly'
  options?: Option[]
  min?: number
  max?: number
  /** Shown after a number, e.g. "days". */
  unit?: string
  help?: string
}

export interface SectionDef {
  id: SectionId
  label: string
  description: string
}

export const SECTIONS: SectionDef[] = [
  { id: 'general', label: 'General', description: 'Your organisation, support contact and how long data is kept.' },
  { id: 'enrollment', label: 'Enrollment', description: 'Which devices can enroll and where they land.' },
  { id: 'device-defaults', label: 'Device defaults', description: 'How often devices check in and when a quiet device counts as stale.' },
  { id: 'compliance', label: 'Compliance', description: 'What happens when a device falls out of compliance.' },
  { id: 'notifications', label: 'Notifications', description: 'Who gets alerts, and for which events.' },
  { id: 'portal', label: 'Self-service portal', description: 'Whether people can request apps, and who approves them.' },
  { id: 'admins', label: 'Admins & roles', description: 'Who can sign in to this console.' },
  { id: 'integrations', label: 'Integrations', description: 'Directory sync, SIEM and webhooks.' },
]

const o = (...pairs: [string, string][]): Option[] => pairs.map(([value, label]) => ({ value, label }))

export const FIELDS: SettingField[] = [
  // General
  { key: 'orgName', section: 'general', label: 'Organisation name', kind: 'text', help: 'Shown on enrollment screens and in the self-service portal.' },
  { key: 'supportEmail', section: 'general', label: 'Support contact', kind: 'text', help: 'Where people are sent when they need help with a device.' },
  { key: 'timeZone', section: 'general', label: 'Time zone', kind: 'select', options: o(['Asia/Kolkata', 'India (IST)'], ['UTC', 'UTC'], ['Europe/London', 'London'], ['America/New_York', 'New York']) },
  { key: 'retentionDays', section: 'general', label: 'Data retention', kind: 'number', unit: 'days', min: 30, max: 730, help: 'Activity and audit records older than this are deleted.' },
  // Enrollment
  { key: 'allowedPlatforms', section: 'enrollment', label: 'Allowed platforms', kind: 'multiselect', options: o(['windows', 'Windows'], ['macos', 'macOS'], ['ios', 'iOS / iPadOS']) },
  { key: 'byod', section: 'enrollment', label: 'Personal devices (BYOD)', kind: 'toggle', help: 'Let people enroll devices they own. Only work data is managed.' },
  { key: 'enrollmentTerms', section: 'enrollment', label: 'Show terms during enrollment', kind: 'toggle' },
  { key: 'defaultGroup', section: 'enrollment', label: 'Default device group', kind: 'select', options: deviceGroups.map((g) => ({ value: g, label: g })) },
  // Device defaults
  { key: 'checkInMinutes', section: 'device-defaults', label: 'Check-in interval', kind: 'number', unit: 'minutes', min: 15, max: 1440 },
  { key: 'staleDays', section: 'device-defaults', label: 'Stale device after', kind: 'number', unit: 'days', min: 1, max: 180, help: 'A device that has not checked in for this long counts as stale on the dashboard.' },
  { key: 'autoRetireDays', section: 'device-defaults', label: 'Retire stale devices after', kind: 'number', unit: 'days', min: 30, max: 365 },
  // Compliance
  { key: 'graceHours', section: 'compliance', label: 'Grace period', kind: 'number', unit: 'hours', min: 0, max: 168, help: 'Time to fix a problem before the actions below start.' },
  { key: 'nonCompliantActions', section: 'compliance', label: 'When a device is not compliant', kind: 'multiselect', options: o(['notify', 'Notify the user'], ['block', 'Block company apps'], ['lock', 'Lock the device'], ['ticket', 'Open a helpdesk ticket']) },
  // Notifications
  { key: 'alertRecipients', section: 'notifications', label: 'Send alerts to', kind: 'select', options: o(['admins', 'All admins'], ['owners', 'Device owners and admins'], ['helpdesk', 'Helpdesk only']) },
  { key: 'alertEvents', section: 'notifications', label: 'Alert on', kind: 'multiselect', options: o(['noncompliant', 'Device not compliant'], ['stale', 'Device goes stale'], ['finding', 'New sensitive data finding'], ['request', 'New app request']) },
  // Self-service portal
  { key: 'enablePortal', section: 'portal', label: 'Self-service portal', kind: 'toggle', help: 'When off, the portal pages leave the console and devices stop showing the portal.' },
  { key: 'whoCanRequest', section: 'portal', label: 'Who can request apps', kind: 'select', options: o(['everyone', 'Everyone'], ['teachers', 'Teachers only'], ['none', 'No one']) },
  { key: 'approvalRequired', section: 'portal', label: 'Approval required', kind: 'toggle', help: 'When off, app requests are approved as soon as they are sent.' },
]

export const DEFAULT_SETTINGS: Record<string, SettingValue> = {
  orgName: 'miniOrange',
  supportEmail: 'it-support@example.com',
  timeZone: 'Asia/Kolkata',
  retentionDays: 365,
  allowedPlatforms: ['windows', 'macos', 'ios'],
  byod: true,
  enrollmentTerms: true,
  defaultGroup: 'default',
  checkInMinutes: 60,
  staleDays: 30,
  autoRetireDays: 90,
  graceHours: 24,
  nonCompliantActions: ['notify'],
  alertRecipients: 'admins',
  alertEvents: ['noncompliant', 'finding'],
  enablePortal: true,
  whoCanRequest: 'everyone',
  approvalRequired: true,
}

/** Read-only: the admins who can sign in. */
export const ADMINS = [
  { name: 'Gautam B.', email: 'gautam.b@example.com', role: 'Super admin', lastSignIn: '2026-12-19T08:10:00Z' },
  { name: 'Vedika S.', email: 'vedika.s@example.com', role: 'Device admin', lastSignIn: '2026-12-18T15:42:00Z' },
  { name: 'Rohan M.', email: 'rohan.m@example.com', role: 'Helpdesk', lastSignIn: '2026-12-17T11:05:00Z' },
  { name: 'Ananya I.', email: 'ananya.i@example.com', role: 'Read only', lastSignIn: '2026-12-02T09:30:00Z' },
]

/** Status only in the prototype. */
export const INTEGRATIONS = [
  { name: 'Directory sync', detail: 'Microsoft Entra ID', status: 'Connected' as const },
  { name: 'SIEM', detail: 'Splunk HTTP Event Collector', status: 'Not set up' as const },
  { name: 'Webhooks', detail: 'Send device events to your own endpoint', status: 'Not set up' as const },
]

export const sectionById = (id: string) => SECTIONS.find((s) => s.id === id)
